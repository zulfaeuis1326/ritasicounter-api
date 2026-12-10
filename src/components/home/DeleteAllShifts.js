import { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";

const RANGES = [
  { key: "all", label: "Semua riwayat" },
  { key: "7", label: "Lebih dari 7 hari" },
  { key: "30", label: "Lebih dari 30 hari" },
  { key: "90", label: "Lebih dari 90 hari" },
];

// Tombol + popup "Hapus Semua Riwayat" (khusus admin). Alurnya sengaja berlapis:
// pilih rentang -> lihat pratinjau jumlah yang akan terhapus -> ketik HAPUS -> baru bisa menekan tombol hapus.
// Shift yang masih berjalan tidak pernah ikut terhapus; shift yang belum di-approve dilindungi
// kecuali dicentang.
export default function DeleteAllShifts({ onDone, notify }) {
  const [open, setOpen] = useState(false);
  const [range, setRange] = useState("30");
  const [includePending, setIncludePending] = useState(false);
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(function () {
    if (!open) return;
    let cancelled = false;
    setLoading(true);
    setPreview(null);
    setErr("");
    fetch("/api/shift/delete-all?days=" + range + "&includePending=" + (includePending ? "1" : "0"))
      .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
      .then(function (x) {
        if (cancelled) return;
        if (!x.ok) setErr(x.d.error || "Gagal memuat pratinjau");
        else setPreview(x.d);
      })
      .catch(function () { if (!cancelled) setErr("Gagal memuat pratinjau (koneksi bermasalah)"); })
      .finally(function () { if (!cancelled) setLoading(false); });
    return function () { cancelled = true; };
  }, [open, range, includePending]);

  function close() {
    if (busy) return;
    setOpen(false);
    setTyped("");
    setErr("");
  }

  async function run() {
    setBusy(true);
    setErr("");
    try {
      const res = await fetch("/api/shift/delete-all", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ days: range, includePending: includePending, confirm: "HAPUS" }),
      });
      const d = await res.json();
      if (!res.ok) { setErr(d.error || "Gagal menghapus"); setBusy(false); return; }
      setBusy(false);
      setOpen(false);
      setTyped("");
      if (notify) notify(d.deleted + " shift dihapus.");
      if (onDone) onDone();
    } catch (e) {
      setBusy(false);
      setErr("Gagal menghapus (koneksi/server bermasalah)");
    }
  }

  const count = preview ? preview.shifts : 0;
  const canRun = !busy && !loading && count > 0 && typed.trim() === "HAPUS";

  return (
    <>
      <button type="button" className="btn btn-danger da-trigger" onClick={function () { setOpen(true); }}>
        <Trash2 size={16} strokeWidth={2.2} /> Hapus Semua Riwayat
      </button>

      {open && (
        <div className="fl-modal-overlay" onMouseDown={function (e) { if (e.target === e.currentTarget) close(); }}>
          <div className="fl-modal" role="dialog" aria-modal="true" aria-labelledby="da-title">
            <h3 id="da-title" className="fl-modal-title">Hapus riwayat shift</h3>
            <div className="fl-modal-sub">Pilih shift mana yang mau dihapus sekaligus.</div>

            <div className="da-chips">
              {RANGES.map(function (r) {
                return (
                  <button
                    type="button"
                    key={r.key}
                    className={"chip" + (range === r.key ? " active" : "")}
                    onClick={function () { setRange(r.key); setTyped(""); }}
                    disabled={busy}
                  >
                    {r.label}
                  </button>
                );
              })}
            </div>

            <label className="da-check">
              <input
                type="checkbox"
                checked={includePending}
                onChange={function (e) { setIncludePending(e.target.checked); setTyped(""); }}
                disabled={busy}
              />
              <span>Termasuk shift yang <b>belum di-approve</b></span>
            </label>

            <div className="da-sum">
              {loading && <span>Menghitung...</span>}
              {!loading && preview && count > 0 && (
                <span><b>{preview.shifts} shift</b> dan <b>{preview.clicks} entri ritasi</b> akan dihapus permanen.</span>
              )}
              {!loading && preview && count === 0 && <span>Tidak ada shift yang cocok dengan pilihan ini.</span>}
              {!loading && preview && preview.protectedPending > 0 && (
                <span className="da-protect">{preview.protectedPending} shift belum di-approve tidak ikut dihapus.</span>
              )}
            </div>

            <div className="fl-modal-err da-warn">
              Tidak bisa dibalikin. Shift yang masih berjalan tidak ikut dihapus. Download Excel dulu kalau datanya masih diperlukan.
            </div>

            <div className="fl-modal-field" style={{ marginTop: 14 }}>
              <div className="field-label mb-6">Ketik <b>HAPUS</b> untuk konfirmasi</div>
              <input
                className="field-input"
                value={typed}
                onChange={function (e) { setTyped(e.target.value); }}
                placeholder="HAPUS"
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                disabled={busy}
              />
            </div>

            {err && <div className="fl-modal-err">{err}</div>}

            <div className="fl-modal-actions">
              <button type="button" className="btn btn-secondary" onClick={close} disabled={busy}>Batal</button>
              <button type="button" className="btn btn-danger da-run" onClick={run} disabled={!canRun}>
                {busy ? "Menghapus..." : count > 0 ? "Hapus " + count + " shift" : "Hapus"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
