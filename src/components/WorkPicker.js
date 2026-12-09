import { useMemo, useRef, useState } from "react";
import { Search, X, Check } from "lucide-react";
import { InlineLoader } from "@/components/PageLoader";

// Samakan penulisan supaya "pc 1250", "PC-1250", dan "pc1250" dianggap sama saat mencari.
function norm(s) {
  return String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "");
}

// Pemilih bergaya kartu (pengganti <select>): kolom cari selalu tampil, pilihan berupa kartu besar
// yang dikelompokkan, dan penyimpanan hanya terjadi saat tombol Simpan ditekan.
//
// options    : [{ id, name, sub?, group? }]  (group = judul kelompok, mis. nama PIT)
// noneOption : { label, sub? }  pilihan "kosong" (mis. Semua PIT / Lepas excavator), id-nya ""
// choice     : id terpilih (string, "" = noneOption)   savedId : id yang sedang tersimpan
export default function WorkPicker({
  title,
  lead,
  searchPlaceholder = "Cari...",
  options,
  noneOption,
  choice,
  savedId,
  onChoice,
  onSave,
  saving,
  actionLabel = "Simpan",
  allowUnchanged = false,
}) {
  const [query, setQuery] = useState("");
  const searchRef = useRef(null);
  const q = norm(query);

  const filtered = useMemo(function () {
    if (!q) return options;
    return options.filter(function (o) {
      return norm(o.name).indexOf(q) !== -1 || norm(o.sub).indexOf(q) !== -1 || norm(o.group).indexOf(q) !== -1;
    });
  }, [options, q]);

  // kelompokkan sambil menjaga urutan kemunculan
  const groups = useMemo(function () {
    const order = [];
    const map = {};
    filtered.forEach(function (o) {
      const k = o.group || "";
      if (!map[k]) { map[k] = []; order.push(k); }
      map[k].push(o);
    });
    return order.map(function (k) { return { key: k, items: map[k] }; });
  }, [filtered]);

  const saved = String(savedId || "");
  const current = String(choice || "");
  const dirty = current !== saved;
  const chosen = options.find(function (o) { return String(o.id) === current; }) || null;
  const savedItem = options.find(function (o) { return String(o.id) === saved; }) || null;
  const chosenLabel = chosen ? chosen.name : noneOption.label;
  const noneOn = current === "";
  const showNone = !q || norm(noneOption.label).indexOf(q) !== -1;

  function clear() {
    setQuery("");
    if (searchRef.current) searchRef.current.focus();
  }
  function onKey(e) {
    if (e.key === "Enter") {
      e.preventDefault();
      if (filtered.length === 1) onChoice(String(filtered[0].id));
      e.target.blur();
    }
  }

  const canSave = !saving && (dirty || allowUnchanged);

  return (
    <div className="fp-card">
      <h2 className="fp-title">{title}</h2>
      {lead && <p className="fp-lead">{lead}</p>}

      <div className="fp-now">
        <span>Saat ini</span>
        <b>{savedItem ? savedItem.name : noneOption.label}</b>
      </div>

      <label className="us-search">
        <Search size={18} strokeWidth={2.2} className="us-search-icon" />
        <input
          ref={searchRef}
          className="us-search-input"
          type="search"
          inputMode="search"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="search"
          value={query}
          onChange={function (e) { setQuery(e.target.value); }}
          onKeyDown={onKey}
          placeholder={searchPlaceholder}
          aria-label="Cari"
        />
        {query && (
          <button type="button" className="us-search-clear" onClick={clear} aria-label="Hapus pencarian">
            <X size={16} strokeWidth={2.4} />
          </button>
        )}
      </label>

      <div className="fp-scroll" role="radiogroup" aria-label={title}>
        {showNone && (
          <button
            type="button"
            role="radio"
            aria-checked={noneOn}
            className={"fp-none" + (noneOn ? " is-on" : "")}
            onClick={function () { onChoice(""); }}
            disabled={saving}
          >
            <span className="fp-none-text">
              <span className="fp-none-label">{noneOption.label}</span>
              {noneOption.sub && <span className="us-unit-sub">{noneOption.sub}</span>}
            </span>
            {noneOn && <span className="us-check fp-none-check"><Check size={13} strokeWidth={3.2} /></span>}
          </button>
        )}

        {groups.map(function (g) {
          return (
            <div className="fp-group" key={g.key || "_"}>
              {g.key && <div className="fp-group-h"><span>{g.key}</span><em>{g.items.length}</em></div>}
              <div className="us-grid">
                {g.items.map(function (o) {
                  const on = String(o.id) === current;
                  return (
                    <button
                      key={o.id}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      className={"us-tile-btn" + (on ? " is-on" : "")}
                      onClick={function () { onChoice(String(o.id)); }}
                      disabled={saving}
                    >
                      <span className="us-unit-name">{o.name}</span>
                      {o.sub && <span className="us-unit-sub">{o.sub}</span>}
                      {on && <span className="us-check"><Check size={13} strokeWidth={3.2} /></span>}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}

        {groups.length === 0 && !showNone && (
          <div className="us-empty">
            <div className="us-empty-title">&ldquo;{query.trim()}&rdquo; tidak ditemukan</div>
            <div className="us-empty-text">Cek lagi penulisannya.</div>
          </div>
        )}
      </div>

      <div className="fp-foot">
        <div className="fp-pick">
          {dirty ? <>Dipilih: <b>{chosenLabel}</b></> : <>Belum ada perubahan</>}
        </div>
        <button type="button" className="us-go" disabled={!canSave} onClick={onSave}>
          {saving ? (
            <><InlineLoader /><span>Menyimpan...</span></>
          ) : dirty || allowUnchanged ? (
            <span>{actionLabel}: {chosenLabel}</span>
          ) : (
            <span>Tidak ada perubahan</span>
          )}
        </button>
      </div>
    </div>
  );
}
