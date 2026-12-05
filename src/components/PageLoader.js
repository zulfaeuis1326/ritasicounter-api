// Animasi loading pengganti tulisan "Memuat...". Murni CSS + SVG inline (lihat src/styles/loader.css):
// tidak ada gambar, tidak ada JS animasi, tidak menambah request. Semua gerakan memakai
// transform/opacity saja, jadi berjalan di GPU dan tidak mengganggu pemuatan halaman.
//
// Adegannya: dump truck melaju di jalan hauling, bak naik dan menumpahkan batubara,
// lalu terisi lagi -- satu putaran = satu rit.
export default function PageLoader() {
  return (
    <div className="pl-screen" role="status" aria-live="polite">
      <div className="pl-scene" aria-hidden="true">
        <svg className="pl-truck" viewBox="0 0 110 58" focusable="false">
          <circle className="pl-dust" cx="16" cy="51" r="3" />
          <circle className="pl-dust pl-dust-2" cx="16" cy="51" r="2.4" />

          <rect className="pl-frame" x="6" y="36" width="96" height="6" rx="2" />

          <g className="pl-bed-g">
            <path className="pl-bed" d="M8 36 L4 16 L64 12 L74 36 Z" />
            <path className="pl-coal pl-pile" d="M7 17 Q18 4 34 9 Q48 3 62 12 L63 14 L6 18 Z" />
          </g>
          <circle className="pl-chunk" cx="5" cy="33" r="2" />
          <circle className="pl-chunk pl-chunk-2" cx="8" cy="35" r="1.6" />
          <circle className="pl-chunk pl-chunk-3" cx="3" cy="36" r="1.4" />

          <path className="pl-cab" d="M78 36 L78 20 L94 20 L104 29 L104 36 Z" />
          <path className="pl-win" d="M82 23 L92 23 L98 29 L82 29 Z" />

          <g className="pl-wheel" style={{ transformOrigin: "28px 44px" }}>
            <circle className="pl-tire" cx="28" cy="44" r="10" />
            <path className="pl-spoke" d="M28 36 V52 M20 44 H36" />
            <circle className="pl-hub" cx="28" cy="44" r="3.5" />
          </g>
          <g className="pl-wheel" style={{ transformOrigin: "86px 44px" }}>
            <circle className="pl-tire" cx="86" cy="44" r="10" />
            <path className="pl-spoke" d="M86 36 V52 M78 44 H94" />
            <circle className="pl-hub" cx="86" cy="44" r="3.5" />
          </g>
        </svg>
        <div className="pl-road"><span /></div>
      </div>
      <p className="pl-text" aria-hidden="true">Mengangkut data</p>
      <span className="pl-sr">Memuat</span>
    </div>
  );
}

// Versi kecil untuk tempat sempit seperti banner atau daftar: tiga blok material
// (OB, COAL, SOIL) yang melompat bergantian seperti antrean muatan.
export function InlineLoader() {
  return (
    <span className="pl-inline" role="status" aria-live="polite">
      <span className="pl-dots pl-dots-sm" aria-hidden="true"><i /><i /><i /></span>
      <span className="pl-sr">Memuat</span>
    </span>
  );
}
