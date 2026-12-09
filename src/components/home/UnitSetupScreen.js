import { useMemo, useRef, useState } from "react";
import { Truck, Search, X, Check, LogOut, Lock, Plus, ChevronDown } from "lucide-react";
import { InlineLoader } from "@/components/PageLoader";

// Samakan penulisan supaya "h-57230", "H 57230", dan "h57230" dianggap sama saat mencari.
function norm(s) {
  return String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "");
}

// Halaman wajib untuk operator yang belum punya unit. Alurnya sengaja dua langkah:
// pilih unit (hanya menandai), lalu tekan "Lanjut". Tidak ada yang tersimpan sebelum tombol ditekan.
export default function UnitSetupScreen({
  authUser,
  setupUnits,
  settingUnit,
  onSetUnit,
  onRegisterOwnUnit,
  onLogout,
}) {
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [addName, setAddName] = useState("");
  const [addNote, setAddNote] = useState("");
  const searchRef = useRef(null);

  const units = useMemo(function () {
    return (setupUnits || []).slice().sort(function (a, b) {
      return String(a.name).localeCompare(String(b.name), "id", { numeric: true, sensitivity: "base" });
    });
  }, [setupUnits]);

  const q = norm(query);
  const filtered = q
    ? units.filter(function (u) { return norm(u.name).indexOf(q) !== -1 || norm(u.fleet_name).indexOf(q) !== -1; })
    : units;

  const selected = units.find(function (u) { return String(u.id) === String(selectedId); }) || null;
  const noUnitsAtAll = units.length === 0;
  const showAdd = addOpen || noUnitsAtAll;

  function pick(u) {
    if (settingUnit) return;
    setSelectedId(String(u.id));
  }

  function onSearchKey(e) {
    if (e.key === "Enter") {
      e.preventDefault();
      if (filtered.length === 1) pick(filtered[0]);
      e.target.blur();
    }
  }

  function clearSearch() {
    setQuery("");
    if (searchRef.current) searchRef.current.focus();
  }

  function goNext() {
    if (selected && !settingUnit) onSetUnit(String(selected.id));
  }

  // Daftarkan unit baru. Kalau nomornya ternyata sudah ada di daftar (huruf besar/kecil atau tanda hubung
  // berbeda), jangan buat duplikat: cukup pilihkan unit yang sudah ada.
  function submitAdd(name) {
    const clean = String(name || "").trim();
    if (!clean || settingUnit) return;
    const exist = units.find(function (u) { return norm(u.name) === norm(clean); });
    if (exist) {
      setSelectedId(String(exist.id));
      setQuery(exist.name);
      setAddName("");
      setAddNote("Unit " + exist.name + " sudah ada di daftar, jadi sudah dipilihkan. Tekan Lanjut.");
      return;
    }
    setAddNote("");
    onRegisterOwnUnit(null, clean);
  }

  const initial = String((authUser && authUser.username) || "?").charAt(0).toUpperCase();

  return (
    <div className="us-page">
      <header className="us-bar">
        <div className="us-bar-title">
          <span className="us-tile"><Truck size={20} strokeWidth={2.1} /></span>
          <div className="us-bar-text">
            <h1 className="us-h1">Pilih Unit</h1>
            <div className="us-sub">Halo, {authUser.username}</div>
          </div>
        </div>
        <button type="button" className="us-logout" onClick={onLogout} aria-label="Logout">
          <LogOut size={15} strokeWidth={2.2} />
          <span>Logout</span>
        </button>
      </header>

      <main className="us-main">
        <div className="us-lock">
          <Lock size={16} strokeWidth={2.2} />
          <div>Pilih unit yang kamu operasikan, lalu tekan <b>Lanjut</b>. Setelah lanjut, unit terkunci sampai kamu logout.</div>
        </div>

        {!noUnitsAtAll && (
          <>
            <label className="us-search">
              <Search size={18} strokeWidth={2.2} className="us-search-icon" />
              <input
                ref={searchRef}
                className="us-search-input"
                type="search"
                inputMode="search"
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="characters"
                spellCheck={false}
                enterKeyHint="search"
                value={query}
                onChange={function (e) { setQuery(e.target.value); }}
                onKeyDown={onSearchKey}
                placeholder="Cari nomor unit, contoh: H57230"
                aria-label="Cari unit"
              />
              {query && (
                <button type="button" className="us-search-clear" onClick={clearSearch} aria-label="Hapus pencarian">
                  <X size={16} strokeWidth={2.4} />
                </button>
              )}
            </label>

            <div className="us-count">
              {q ? filtered.length + " dari " + units.length + " unit" : units.length + " unit tersedia"}
            </div>

            {filtered.length > 0 && (
              <div className="us-grid" role="radiogroup" aria-label="Daftar unit">
                {filtered.map(function (u) {
                  const on = String(u.id) === String(selectedId);
                  return (
                    <button
                      key={u.id}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      className={"us-tile-btn" + (on ? " is-on" : "")}
                      onClick={function () { pick(u); }}
                      disabled={settingUnit}
                    >
                      <span className="us-unit-name">{u.name}</span>
                      <span className="us-unit-sub">{u.fleet_name ? u.fleet_name : "Excavator belum diatur"}</span>
                      {on && <span className="us-check"><Check size={13} strokeWidth={3.2} /></span>}
                    </button>
                  );
                })}
              </div>
            )}

            {filtered.length === 0 && (
              <div className="us-empty">
                <div className="us-empty-title">Unit &ldquo;{query.trim()}&rdquo; tidak ada di daftar</div>
                <div className="us-empty-text">Cek lagi penulisannya, atau daftarkan sebagai unit baru.</div>
                <button type="button" className="us-ghost-btn" onClick={function () { submitAdd(query); }} disabled={settingUnit}>
                  <Plus size={16} strokeWidth={2.4} />
                  <span>Daftarkan &ldquo;{query.trim()}&rdquo; dan lanjut</span>
                </button>
              </div>
            )}
          </>
        )}

        {noUnitsAtAll && (
          <div className="us-empty">
            <div className="us-empty-title">Belum ada unit terdaftar</div>
            <div className="us-empty-text">Daftarkan nomor unit kamu di bawah ini.</div>
          </div>
        )}

        <section className="us-add">
          {!noUnitsAtAll && (
            <button type="button" className="us-add-toggle" onClick={function () { setAddOpen(!addOpen); }} aria-expanded={addOpen}>
              <span>Nomor unit kamu tidak ada di daftar?</span>
              <ChevronDown size={18} strokeWidth={2.2} className={addOpen ? "us-chev is-open" : "us-chev"} />
            </button>
          )}
          {showAdd && (
            <form
              className="us-add-form"
              onSubmit={function (e) { e.preventDefault(); submitAdd(addName); }}
            >
              <input
                className="us-input"
                value={addName}
                onChange={function (e) { setAddName(e.target.value); setAddNote(""); }}
                placeholder="Ketik nomor unit, contoh: HD-07"
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                disabled={settingUnit}
                aria-label="Nomor unit baru"
              />
              <button type="submit" className="us-ghost-btn" disabled={settingUnit || !addName.trim()}>
                <Plus size={16} strokeWidth={2.4} />
                <span>Daftarkan dan lanjut</span>
              </button>
              {addNote && <div className="us-note">{addNote}</div>}
            </form>
          )}
        </section>
      </main>

      {!noUnitsAtAll && (
        <footer className="us-cta">
          <div className="us-cta-inner">
            <div className="us-cta-pick">
              {selected ? (
                <>Unit dipilih: <b>{selected.name}</b>{selected.fleet_name ? " · " + selected.fleet_name : ""}</>
              ) : (
                <>Belum ada unit dipilih</>
              )}
            </div>
            <button type="button" className="us-go" onClick={goNext} disabled={!selected || settingUnit}>
              {settingUnit ? (
                <><InlineLoader /><span>Menyimpan...</span></>
              ) : selected ? (
                <span>Lanjut dengan {selected.name}</span>
              ) : (
                <span>Pilih unit dulu</span>
              )}
            </button>
          </div>
        </footer>
      )}
    </div>
  );
}
