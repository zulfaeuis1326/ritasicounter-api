const { pool, ensureSchema } = require("@/lib/db");
const { getUserFromReq } = require("@/lib/auth");
const { atLeast } = require("@/lib/roles");
const { logActivity } = require("@/lib/activity");
const { clearCache } = require("@/lib/cache");

// Hapus riwayat shift sekaligus (khusus admin ke atas).
//  - GET  ?days=all|7|30|90&includePending=0|1  -> pratinjau: berapa shift & entri ritasi yang akan terhapus
//  - POST { days, includePending, confirm: "HAPUS" } -> eksekusi
// Yang tidak pernah ikut terhapus: shift yang masih berjalan (status open).
// Secara bawaan shift yang belum di-approve juga dilindungi; harus dicentang eksplisit.
const ALLOWED_DAYS = [7, 30, 90];

function parseScope(src) {
  const rawDays = src.days;
  let days = null;
  if (rawDays !== undefined && rawDays !== null && rawDays !== "" && rawDays !== "all") {
    days = Number(rawDays);
    if (!ALLOWED_DAYS.includes(days)) return null;
  }
  const ip = src.includePending;
  const includePending = ip === true || ip === "1" || ip === 1 || ip === "true";
  return { days, includePending };
}

// $1 = jumlah hari (NULL = semua), $2 = sertakan yang belum di-approve
const WHERE = `status <> 'open'
  AND ($1::int IS NULL OR COALESCE(closed_at, opened_at) < now() - ($1::int * interval '1 day'))
  AND ($2::boolean OR review_status = 'approved')`;

export default async function handler(req, res) {
  try {
    await ensureSchema();
    const user = await getUserFromReq(req);
    if (!user) return res.status(401).json({ error: "Belum login" });
    if (!atLeast(user.role, "admin")) {
      return res.status(403).json({ error: "Hanya admin ke atas yang bisa menghapus riwayat shift" });
    }

    if (req.method === "GET") {
      const scope = parseScope(req.query || {});
      if (!scope) return res.status(400).json({ error: "Rentang hari tidak valid" });
      const params = [scope.days, scope.includePending];
      const s = await pool.query(`SELECT COUNT(*)::int AS shifts FROM shifts WHERE ${WHERE}`, params);
      const c = await pool.query(
        `SELECT COUNT(*)::int AS clicks FROM ritasi_clicks WHERE shift_id IN (SELECT id FROM shifts WHERE ${WHERE})`,
        params
      );
      // Berapa shift yang tidak ikut dihapus karena belum di-approve (info untuk admin)
      const p = await pool.query(
        `SELECT COUNT(*)::int AS protected FROM shifts
         WHERE status <> 'open' AND review_status <> 'approved'
           AND ($1::int IS NULL OR COALESCE(closed_at, opened_at) < now() - ($1::int * interval '1 day'))
           AND NOT $2::boolean`,
        params
      );
      return res.status(200).json({ shifts: s.rows[0].shifts, clicks: c.rows[0].clicks, protectedPending: p.rows[0].protected });
    }

    if (req.method === "POST") {
      const body = req.body || {};
      if (body.confirm !== "HAPUS") return res.status(400).json({ error: "Ketik HAPUS untuk konfirmasi" });
      const scope = parseScope(body);
      if (!scope) return res.status(400).json({ error: "Rentang hari tidak valid" });

      const client = await pool.connect();
      let deleted = 0;
      try {
        await client.query("BEGIN");
        const ids = await client.query(`SELECT id FROM shifts WHERE ${WHERE} FOR UPDATE`, [scope.days, scope.includePending]);
        const list = ids.rows.map((r) => r.id);
        if (list.length > 0) {
          await client.query(`DELETE FROM ritasi_clicks WHERE shift_id = ANY($1::int[])`, [list]);
          const del = await client.query(`DELETE FROM shifts WHERE id = ANY($1::int[]) AND status <> 'open'`, [list]);
          deleted = del.rowCount;
        }
        await client.query("COMMIT");
      } catch (txErr) {
        await client.query("ROLLBACK");
        throw txErr;
      } finally {
        client.release();
      }

      clearCache("recap:");
      clearCache("display:");
      await logActivity(user.id, "delete_all_shifts", {
        count: deleted,
        days: scope.days,
        includePending: scope.includePending,
      });
      return res.status(200).json({ ok: true, deleted });
    }

    res.setHeader("Allow", ["GET", "POST"]);
    return res.status(405).end();
  } catch (err) {
    console.error("Error di /api/shift/delete-all:", err);
    return res.status(500).json({ error: err.message });
  }
}
