import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/router";
import { atLeast } from "@/lib/roles";
import Topbar from "@/components/home/Topbar";
import PageLoader from "@/components/PageLoader";
import WorkPicker from "@/components/WorkPicker";

async function api(method, url, body) {
  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Error " + res.status);
  return data;
}

// Operator  : pilih excavator (PC/Loader) tempat memuat.
// Pengawas  : pilih lokasi PIT kerja (wajib setiap login).
export default function Pengaturan() {
  const router = useRouter();
  const [authUser, setAuthUser] = useState(undefined);
  const [info, setInfo] = useState(null);
  const [choice, setChoice] = useState("");
  const [saving, setSaving] = useState(false);
  const [banner, setBanner] = useState(null);

  const loadAuth = useCallback(async () => {
    const d = await api("GET", "/api/auth/me");
    if (!d.user) { router.push("/login"); return null; }
    setAuthUser(d.user);
    return d.user;
  }, [router]);
  const loadInfo = useCallback(async () => {
    const d = await api("GET", "/api/auth/work-setting");
    setInfo(d);
    return d;
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const u = await loadAuth();
        if (!u) return;
        const d = await loadInfo();
        setChoice(String((u.role === "operator" ? d.fleetId : d.workPitId) || ""));
      } catch (e) { setBanner({ type: "error", text: "Gagal memuat: " + e.message }); }
    })();
  }, [loadAuth, loadInfo]);

  if (!authUser || !info) {
    return banner ? <div className="container"><div className="card"><div className="hint">{banner.text}</div></div></div> : <PageLoader />;
  }
  const isOperator = authUser.role === "operator";
  const wajib = !isOperator && router.query.wajib;

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/login";
  }

  async function save() {
    setSaving(true);
    setBanner(null);
    try {
      const id = choice === "" ? null : Number(choice);
      await api("POST", "/api/auth/work-setting", isOperator ? { fleetId: id } : { pitId: id });
      const d = await loadInfo(); // baca ulang dari database untuk membuktikan tersimpan
      await loadAuth();
      const tersimpan = isOperator ? (d.fleetId || null) === id : ((d.workPitId || null) === id && d.workSet);
      if (!tersimpan) { setBanner({ type: "warn", text: "Server menjawab sukses, tapi data belum sesuai. Muat ulang halaman dan cek lagi." }); return; }
      // Operator selesai memilih excavator -> langsung kembali ke Input Ritasi (tidak terjebak di halaman ini)
      if (isOperator || router.query.wajib) { router.push("/"); return; }
      setBanner({ type: "ok", text: "Tersimpan di database dan sudah dicek ulang." });
    } catch (e) {
      setBanner({ type: "error", text: "Gagal menyimpan: " + e.message });
    } finally { setSaving(false); }
  }

  // Pilihan excavator (dikelompokkan per PIT) dan lokasi PIT, dalam bentuk kartu
  const fleetOptions = (info.fleets || []).map((f) => ({
    id: f.id,
    name: f.name,
    group: f.pit_name || "Tanpa lokasi",
    sub: f.seam_name ? "Seam " + f.seam_name : "Seam belum diatur",
  }));
  const pitOptions = (info.pits || []).map((p) => ({ id: p.id, name: p.name }));

  return (
    <div className="v4-page">
      <Topbar authUser={authUser} canMonitorAll={atLeast(authUser.role, "pengawas")} isAdmin={atLeast(authUser.role, "admin")} isOperator={isOperator} onLogout={handleLogout} currentPage="pengaturan" />
      <main className="container">
        {banner && <div className={"fl-banner fl-banner-" + banner.type} role="status">{banner.type === "ok" ? "✓ " : ""}{banner.text}</div>}

        {isOperator ? (
          <WorkPicker
            title={"Excavator unit " + (info.unitName || "kamu")}
            lead="Pilih PC / Loader tempat unit ini memuat. Pilihan melekat ke unit, bukan ke akunmu, jadi siapa pun yang login di unit ini memakai excavator yang sama sampai diganti. Ritasi sebelumnya tidak berubah."
            searchPlaceholder="Cari excavator atau PIT"
            options={fleetOptions}
            noneOption={{ label: "Belum dipilih", sub: "Lepaskan excavator dari unit ini" }}
            choice={choice}
            savedId={info.fleetId || ""}
            onChoice={setChoice}
            onSave={save}
            saving={saving}
            actionLabel="Simpan"
          />
        ) : (
          <WorkPicker
            title="Lokasi PIT kerja"
            lead={wajib ? "Pilih lokasi PIT tempat kamu bertugas sebelum lanjut. Halaman Catat Ritasi akan langsung menampilkan PIT ini." : "Ganti lokasi kalau kamu pindah tugas. Pilihan dilepas otomatis saat logout."}
            searchPlaceholder="Cari PIT"
            options={pitOptions}
            noneOption={{ label: "Semua PIT", sub: "Tampilkan data dari semua lokasi" }}
            choice={choice}
            savedId={info.workSet ? (info.workPitId || "") : "__belum__"}
            onChoice={setChoice}
            onSave={save}
            saving={saving}
            actionLabel={wajib ? "Simpan dan lanjut" : "Simpan"}
            allowUnchanged={!!wajib}
          />
        )}
        <div className="app-footer">designed by Najib.dev</div>
      </main>
    </div>
  );
}
