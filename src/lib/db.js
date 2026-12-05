const { Pool } = require("pg");

// Railway otomatis inject DATABASE_URL begitu plugin PostgreSQL ditambahkan.
// Koneksi internal Railway (host *.railway.internal) TIDAK butuh SSL — kalau dipaksa SSL,
// koneksi gagal total tanpa pesan error yang jelas di frontend. Hanya nyalakan SSL kalau
// connection string eksplisit minta (sslmode=require), misal saat pakai proxy publik.
const rawUrl = process.env.DATABASE_URL || "";
const needsSSL = rawUrl.includes("sslmode=require");
// Mode ketat (disarankan di production): sertifikat server database DIVERIFIKASI, jadi koneksi tidak
// bisa disadap/dibelokkan (MITM). Aktifkan dengan DATABASE_SSL_STRICT=true (cocok untuk Neon/Supabase
// yang memakai CA publik), atau isi DATABASE_SSL_CA dengan sertifikat CA penyedia (PEM).
// Tanpa keduanya, perilaku lama dipertahankan (SSL tanpa verifikasi) supaya deploy yang ada tidak putus.
const sslCa = process.env.DATABASE_SSL_CA ? process.env.DATABASE_SSL_CA.replace(/\\n/g, "\n") : undefined;
const sslStrict = process.env.DATABASE_SSL_STRICT === "true" || !!sslCa;
if (needsSSL && !sslStrict && process.env.NODE_ENV === "production") {
  console.warn("[db] SSL aktif tanpa verifikasi sertifikat. Set DATABASE_SSL_STRICT=true untuk mengamankan koneksi.");
}
// Buang sslmode dari URL supaya opsi ssl di bawah yang menentukan (pg membaca sslmode dari URL dan menimpa opsi).
const connectionString = needsSSL
  ? rawUrl.replace(/([?&])sslmode=[^&]*&?/, "$1").replace(/[?&]$/, "")
  : rawUrl;
const pool = new Pool({
  connectionString,
  ssl: needsSSL ? (sslStrict ? { rejectUnauthorized: true, ca: sslCa } : { rejectUnauthorized: false }) : false,
  // Tuning penting buat serverless (Vercel): tiap function bisa jalan sebagai instance
  // terpisah-pisah, masing-masing bikin Pool sendiri. Tanpa batas di bawah ini, pas
  // lagi rame instance bisa berebut koneksi ke database sampai habis, dan request baru
  // NUNGGU TANPA BATAS WAKTU (kerasa kayak "deadlock"/nge-hang, bukan error yang jelas).
  max: 3,                      // koneksi per instance dikit aja -- banyak instance jalan bersamaan
  idleTimeoutMillis: 10000,    // lepas koneksi nganggur cepat, jangan ditahan-tahan
  connectionTimeoutMillis: 5000, // GAGAL CEPAT (error jelas) kalau 5 detik gak dapet slot koneksi
});

pool.on("error", (err) => {
  console.error("Postgres pool error:", err);
});

let schemaReady = false;

// Isi migrasi (idempotent). Jangan dipanggil langsung -- lewat ensureSchema().
async function runMigrations() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS units (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      active BOOLEAN NOT NULL DEFAULT true,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );

    CREATE TABLE IF NOT EXISTS shifts (
      id SERIAL PRIMARY KEY,
      shift_type SMALLINT NOT NULL,       -- 1 = siang (07-19), 2 = malam (19-07)
      label TEXT NOT NULL,
      opened_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      closed_at TIMESTAMPTZ,
      status TEXT NOT NULL DEFAULT 'open' -- 'open' | 'closed'
    );

    CREATE TABLE IF NOT EXISTS ritasi_clicks (
      id SERIAL PRIMARY KEY,
      unit_id INTEGER NOT NULL REFERENCES units(id),
      shift_id INTEGER NOT NULL REFERENCES shifts(id),
      material TEXT NOT NULL,
      jam SMALLINT NOT NULL,
      clicked_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );

    CREATE INDEX IF NOT EXISTS idx_clicks_shift ON ritasi_clicks(shift_id);
    CREATE INDEX IF NOT EXISTS idx_clicks_unit_shift ON ritasi_clicks(unit_id, shift_id);

    -- Migrasi: kalau tabel units dibuat versi lama (UNIQUE mentah di kolom name),
    -- hapus constraint itu — soalnya bikin nama unit yang sudah dihapus (nonaktif)
    -- tidak bisa dipakai ulang.
    ALTER TABLE units DROP CONSTRAINT IF EXISTS units_name_key;

    -- Nama unit hanya perlu unik di antara unit yang MASIH AKTIF.
    -- Unit yang sudah dihapus (nonaktif) tidak lagi menahan nama itu.
    CREATE UNIQUE INDEX IF NOT EXISTS units_name_active_key ON units(name) WHERE active = true;

    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      username TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'operator', -- 'admin' | 'operator'
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );

    -- Catat siapa yang input tiap klik ritasi. Nullable supaya data lama (sebelum ada
    -- sistem login) tidak error — cukup tampil sebagai "tanpa nama" di riwayat lama.
    ALTER TABLE ritasi_clicks ADD COLUMN IF NOT EXISTS operator_id INTEGER REFERENCES users(id);

    -- Operator dikunci ke 1 unit (dipilih sekali di awal, cuma admin yang bisa reset).
    -- NULL berarti belum pilih unit (operator baru) atau memang admin (tidak terkunci unit).
    ALTER TABLE users ADD COLUMN IF NOT EXISTS unit_id INTEGER REFERENCES units(id);

    -- Fleet: PC/Loader sebagai "induk", beberapa unit HD di-assign ke 1 fleet.
    -- Pengelolaan assignment adalah wewenang pengawas.
    CREATE TABLE IF NOT EXISTS fleets (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,          -- nama/nomor PC-Loader, misal "Ex2025"
      active BOOLEAN NOT NULL DEFAULT true,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE UNIQUE INDEX IF NOT EXISTS fleets_name_active_key ON fleets(name) WHERE active = true;

    -- Tiap unit HD boleh di-assign ke 1 fleet (PC/Loader). NULL = belum di-assign.
    ALTER TABLE units ADD COLUMN IF NOT EXISTS fleet_id INTEGER REFERENCES fleets(id);

    -- Approval pengawas per shift: "stempel resmi", bukan gerbang wajib —
    -- data ritasi tetap masuk rekap terlepas dari status review ini.
    ALTER TABLE shifts ADD COLUMN IF NOT EXISTS review_status TEXT NOT NULL DEFAULT 'pending';
    ALTER TABLE shifts ADD COLUMN IF NOT EXISTS reviewed_by INTEGER REFERENCES users(id);
    ALTER TABLE shifts ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ;

    -- Supaya akun bisa dihapus (fitur hapus user) tanpa kebentur riwayat ritasi/approval-nya:
    -- kalau user dihapus, kolom penunjuknya dikosongkan (SET NULL), datanya sendiri tetap ada.
    ALTER TABLE ritasi_clicks DROP CONSTRAINT IF EXISTS ritasi_clicks_operator_id_fkey;
    ALTER TABLE ritasi_clicks ADD CONSTRAINT ritasi_clicks_operator_id_fkey
      FOREIGN KEY (operator_id) REFERENCES users(id) ON DELETE SET NULL;

    ALTER TABLE shifts DROP CONSTRAINT IF EXISTS shifts_reviewed_by_fkey;
    ALTER TABLE shifts ADD CONSTRAINT shifts_reviewed_by_fkey
      FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL;

    -- Master lokasi PIT (dropdown, bukan teks bebas) — bisa nambah lokasi baru lewat UI nanti.
    CREATE TABLE IF NOT EXISTS pits (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      active BOOLEAN NOT NULL DEFAULT true,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE UNIQUE INDEX IF NOT EXISTS pits_name_active_key ON pits(name) WHERE active = true;

    -- Ganti pendekatan lokasi bebas teks (kolom lama, belum pernah dipakai) jadi referensi
    -- ke master pits di atas — dicatat per unit HD maupun per fleet (PC/Loader) masing-masing,
    -- karena di lapangan unit bisa dipindah-pindah PIT independen dari fleet-nya.
    ALTER TABLE units DROP COLUMN IF EXISTS lokasi;
    ALTER TABLE fleets DROP COLUMN IF EXISTS lokasi;
    ALTER TABLE units ADD COLUMN IF NOT EXISTS pit_id INTEGER REFERENCES pits(id);
    ALTER TABLE fleets ADD COLUMN IF NOT EXISTS pit_id INTEGER REFERENCES pits(id);

    -- Supaya shift bisa dihapus (fitur hapus riwayat shift) tanpa kebentur ritasi
    -- di dalamnya — klik-klik ritasi ikut terhapus otomatis kalau shift-nya dihapus.
    ALTER TABLE ritasi_clicks DROP CONSTRAINT IF EXISTS ritasi_clicks_shift_id_fkey;
    ALTER TABLE ritasi_clicks ADD CONSTRAINT ritasi_clicks_shift_id_fkey
      FOREIGN KEY (shift_id) REFERENCES shifts(id) ON DELETE CASCADE;

    -- Approval gate: akun yang daftar sendiri (operator/pengawas) statusnya 'pending'
    -- sampai di-approve admin, tidak bisa login sebelum itu. Akun lama & akun pertama
    -- (superadmin) otomatis 'active' lewat DEFAULT, tidak ada yang ke-lock mendadak.
    ALTER TABLE users ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'active';

    -- Buat fitur "paksa logout" per akun (misal HP operator hilang) tanpa harus
    -- ganti JWT_SECRET (yang bakal nge-logout SEMUA orang sekaligus). Naikkan angka
    -- ini = semua token lama punya akun itu otomatis tertolak lain kali dipakai.
    ALTER TABLE users ADD COLUMN IF NOT EXISTS token_version INTEGER NOT NULL DEFAULT 1;

    -- Audit trail: siapa ngapain kapan, buat aksi-aksi sensitif (hapus akun, ubah role,
    -- approve akun baru, dst). detail disimpan sebagai JSON bebas per jenis aksi.
    CREATE TABLE IF NOT EXISTS activity_log (
      id SERIAL PRIMARY KEY,
      actor_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      action TEXT NOT NULL,
      detail JSONB,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS idx_activity_log_created ON activity_log(created_at DESC);

    -- Snapshot fleet & PIT saat klik dicatat, supaya rekap lama tidak ikut bergeser
    -- kalau unit dipindah fleet/PIT belakangan.
    ALTER TABLE ritasi_clicks ADD COLUMN IF NOT EXISTS fleet_id INTEGER REFERENCES fleets(id) ON DELETE SET NULL;
    ALTER TABLE ritasi_clicks ADD COLUMN IF NOT EXISTS pit_id INTEGER REFERENCES pits(id) ON DELETE SET NULL;

    -- Kunci idempotensi dari klien: retry/ketuk ganda dengan kunci sama tidak bikin rit dobel.
    ALTER TABLE ritasi_clicks ADD COLUMN IF NOT EXISTS client_request_id TEXT;
    -- Siapa yang menginput: 'operator' (unitnya sendiri) atau 'pengawas' (mencatat dari laporan radio dll)
    ALTER TABLE ritasi_clicks ADD COLUMN IF NOT EXISTS entry_mode TEXT NOT NULL DEFAULT 'operator';

    -- Operator: excavator (PC/Loader) yang dipilih di Pengaturan; ritasinya dicatat atas excavator ini.
    ALTER TABLE users ADD COLUMN IF NOT EXISTS fleet_id INTEGER REFERENCES fleets(id) ON DELETE SET NULL;
    -- Pengawas: lokasi PIT kerja yang dipilih saat login (NULL + work_set = "Semua PIT").
    ALTER TABLE users ADD COLUMN IF NOT EXISTS work_pit_id INTEGER REFERENCES pits(id) ON DELETE SET NULL;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS work_set BOOLEAN NOT NULL DEFAULT false;

    -- Seam batubara (mis. TJ, TIWA): master daftar, diset per fleet (PC/excavator) oleh pengawas.
    -- Klik COAL mencatat snapshot seam fleet-nya saat itu, jadi rekap lama tidak bergeser
    -- kalau seam fleet diganti belakangan.
    CREATE TABLE IF NOT EXISTS seams (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      active BOOLEAN NOT NULL DEFAULT true,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE UNIQUE INDEX IF NOT EXISTS seams_name_active_key ON seams(name) WHERE active = true;
    ALTER TABLE fleets ADD COLUMN IF NOT EXISTS seam_id INTEGER REFERENCES seams(id) ON DELETE SET NULL;
    ALTER TABLE ritasi_clicks ADD COLUMN IF NOT EXISTS seam_id INTEGER REFERENCES seams(id) ON DELETE SET NULL;

    -- Daftar approval shift: filter status + urut terbaru tetap cepat walau riwayat bertahun-tahun.
    CREATE INDEX IF NOT EXISTS shifts_review_idx ON shifts(review_status, status, id DESC);

    -- Keterangan per unit per shift (mis. kendala: ban bocor, antre loading). Satu catatan per unit per shift.
    CREATE TABLE IF NOT EXISTS unit_notes (
      shift_id   INTEGER NOT NULL REFERENCES shifts(id) ON DELETE CASCADE,
      unit_id    INTEGER NOT NULL REFERENCES units(id)  ON DELETE CASCADE,
      note       TEXT NOT NULL,
      updated_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      PRIMARY KEY (shift_id, unit_id)
    );
    CREATE UNIQUE INDEX IF NOT EXISTS ritasi_clicks_request_key
      ON ritasi_clicks(client_request_id) WHERE client_request_id IS NOT NULL;

    -- Pengaturan aplikasi (dipakai /api/settings untuk jam laporan). Sebelumnya tabel ini
    -- tidak pernah dibuat sehingga endpoint settings error.
    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    -- Pembatas percobaan login/daftar yang dipakai bersama semua instance server.
    CREATE TABLE IF NOT EXISTS rate_limits (
      key TEXT PRIMARY KEY,
      count INTEGER NOT NULL,
      window_start TIMESTAMPTZ NOT NULL DEFAULT now()
    );

    -- Jaga-jaga: kalau sebelumnya (sebelum fix race condition di lib/shift.js) sempat
    -- kebentuk lebih dari 1 shift 'open' bersamaan, rapikan dulu sebelum bikin unique
    -- index di bawah -- kalau tidak, CREATE UNIQUE INDEX bakal gagal karena datanya
    -- sudah kadung dobel.
    UPDATE shifts SET status = 'closed', closed_at = now()
    WHERE status = 'open'
      AND id NOT IN (SELECT id FROM shifts WHERE status = 'open' ORDER BY id DESC LIMIT 1);

    -- Cegah race condition: database sendiri yang menjamin maksimal 1 shift 'open'
    -- di satu waktu, jadi 2 request nyaris bersamaan gak bisa lolos berdua-duanya.
    CREATE UNIQUE INDEX IF NOT EXISTS shifts_single_open_key ON shifts(status) WHERE status = 'open';
  `);

  // Seed daftar PIT awal — idempotent, aman dipanggil berkali-kali (ON CONFLICT DO NOTHING).
  await pool.query(`
    INSERT INTO pits (name) VALUES
      ('TIWA SELATAN'), ('PIT FSP'), ('KM 92'),
      ('TIWA ABADI'), ('BARA TABANG'), ('RDC')
    ON CONFLICT DO NOTHING;
  `);

  // Seed seam awal SEKALI SAJA (dijaga flag), supaya seam yang sudah dihapus pengawas
  // tidak muncul lagi setiap server start.
  const seamFlag = await pool.query(
    `INSERT INTO app_settings (key, value) VALUES ('seams_seeded', '1')
     ON CONFLICT (key) DO NOTHING RETURNING key`
  );
  if (seamFlag.rows.length > 0) {
    await pool.query(`INSERT INTO seams (name) VALUES ('TJ'), ('TIWA') ON CONFLICT DO NOTHING`);
  }

  // Migrasi role 4-tingkat: akun admin PALING AWAL (created_at/id terkecil) otomatis
  // dipromosikan jadi superadmin — sekali saja, hanya kalau belum ada superadmin sama sekali.
  // Idempotent: aman dipanggil berkali-kali, tidak akan menimpa superadmin yang sudah ada.
  await pool.query(`
    UPDATE users SET role = 'superadmin'
    WHERE role = 'admin'
      AND NOT EXISTS (SELECT 1 FROM users WHERE role = 'superadmin')
      AND id = (SELECT MIN(id) FROM users WHERE role = 'admin');
  `);

  // Backfill SEKALI SAJA: klik lama diisi fleet/PIT sesuai assignment unit saat ini
  // (itu satu-satunya info yang ada). Dijaga flag di app_settings supaya tidak jalan lagi,
  // karena kalau diulang klik yang dulu belum punya fleet bakal ikut "tertulis ulang".
  const flag = await pool.query(
    `INSERT INTO app_settings (key, value) VALUES ('ritasi_snapshot_backfilled', '1')
     ON CONFLICT (key) DO NOTHING RETURNING key`
  );
  if (flag.rows.length > 0) {
    await pool.query(
      `UPDATE ritasi_clicks rc
       SET fleet_id = u.fleet_id, pit_id = u.pit_id
       FROM units u
       WHERE rc.unit_id = u.id AND rc.fleet_id IS NULL AND rc.pit_id IS NULL`
    );
  }

}

// Naikkan angka ini SETIAP KALI isi runMigrations() berubah. Selama versi di database sama,
// migrasi dilewati sepenuhnya, jadi cold start tidak lagi menjalankan DDL (yang mengunci
// tabel) dan dua instance tidak berebut mengubah struktur bersamaan.
const SCHEMA_VERSION = "2026-11-02-approval-1";

async function currentVersion() {
  const r = await pool.query(`SELECT value FROM app_settings WHERE key = 'schema_version'`);
  return r.rows[0] ? r.rows[0].value : null;
}

// Dipanggil di awal setiap API route. Idempotent — aman dipanggil berkali-kali.
async function ensureSchema() {
  if (schemaReady) return;

  await pool.query(`CREATE TABLE IF NOT EXISTS app_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)`);
  if ((await currentVersion()) === SCHEMA_VERSION) {
    schemaReady = true;
    return;
  }

  // Kunci advisory: hanya satu instance yang menjalankan migrasi, yang lain menunggu.
  const lockConn = await pool.connect();
  try {
    await lockConn.query("SELECT pg_advisory_lock(727001)");
    if ((await currentVersion()) !== SCHEMA_VERSION) {
      await runMigrations();
      await pool.query(
        `INSERT INTO app_settings (key, value) VALUES ('schema_version', $1)
         ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
        [SCHEMA_VERSION]
      );
    }
    schemaReady = true;
  } finally {
    try { await lockConn.query("SELECT pg_advisory_unlock(727001)"); } finally { lockConn.release(); }
  }
}

module.exports = { pool, ensureSchema };
