// Animasi loading: dump truck SANY SRT 100 melaju di jalan hauling. Bak naik menumpahkan
// batubara lalu terisi lagi (satu putaran = satu rit). Nomor unit dan tulisan SANY mengikuti
// foto aslinya; logo AMM ada di sisi bak. Murni CSS + SVG inline (lihat src/styles/loader.css),
// semua gerakan memakai transform/opacity saja. Satu-satunya aset luar: /logo.png (10 KB, sudah
// dipakai di Topbar dan halaman login, jadi biasanya sudah ada di cache browser).
const UNIT_NO = "3002";

function Wheel({ cx }) {
  return (
    <g className="pl-wheel" style={{ transformOrigin: cx + "px 81px" }}>
      <circle className="pl-tire" cx={cx} cy="81" r="19" />
      <circle className="pl-tread" cx={cx} cy="81" r="16.5" pathLength="120" strokeDasharray="6 4" />
      <circle className="pl-rim" cx={cx} cy="81" r="9.5" />
      <circle className="pl-bolts" cx={cx} cy="81" r="6.2" pathLength="48" strokeDasharray="2 4" />
      <circle className="pl-cap" cx={cx} cy="81" r="2.6" />
    </g>
  );
}

export default function PageLoader() {
  return (
    <div className="pl-screen" role="status" aria-live="polite">
      <div className="pl-scene" aria-hidden="true">
        <svg className="pl-truck" viewBox="0 -26 200 136" focusable="false">
          <defs>
            <clipPath id="pl-logo-clip"><circle cx="95" cy="43" r="8" /></clipPath>
          </defs>
          <circle className="pl-dust" cx="30" cy="97" r="3.4" />
          <circle className="pl-dust pl-dust-2" cx="30" cy="97" r="2.8" />

          <rect className="pl-frame" x="30" y="62" width="150" height="8" rx="2" />
          <rect className="pl-tank" x="86" y="70" width="24" height="14" rx="2" />

          <g className="pl-bed-g">
            <path className="pl-y" d="M26 62 L18 32 L98 28 L112 62 Z" />
            <path className="pl-ys" d="M26 62 L112 62 L110 56 L24 56 Z" />
            <path className="pl-ys" d="M18 32 L98 28 L99 31 L19 35 Z" />
            <path className="pl-rib" d="M44 56 L41 34 M64 56 L62 32 M84 56 L83 30" />
            <path className="pl-y" d="M92 28 L170 22 L178 30 L100 36 Z" />
            <path className="pl-ys" d="M100 36 L178 30 L178 33 L103 39 Z" />
            <path className="pl-coal pl-pile" d="M20 33 Q36 14 56 24 Q74 12 96 27 L97 29 L19 34 Z" />
            <rect x="23" y="40" width="24" height="10" rx="1.2" fill="#fff" />
            <text className="pl-no" x="35" y="47.9" textAnchor="middle">{UNIT_NO}</text>
            <text className="pl-brand" x="66" y="52" textAnchor="middle">SANY</text>
            <image href="/logo.png" x="87" y="35" width="16" height="16" clipPath="url(#pl-logo-clip)" />
          </g>
          <circle className="pl-chunk" cx="19" cy="52" r="2.4" />
          <circle className="pl-chunk pl-chunk-2" cx="23" cy="57" r="1.9" />
          <circle className="pl-chunk pl-chunk-3" cx="16" cy="58" r="1.6" />

          <path className="pl-y" d="M130 62 L130 42 L140 36 L166 36 L172 44 L172 62 Z" />
          <path className="pl-win" d="M135 43 L142 39 L161 39 L166 46 L135 47 Z" />
          <path className="pl-rail" d="M172 58 V46 H187 V58 M179.5 46 V58 M172 52 H187" />
          <rect className="pl-deck" x="172" y="58" width="16" height="3" />
          <path className="pl-ladder" d="M180 61 V82 M186 61 V82 M180 68 H186 M180 75 H186" />
          <circle className="pl-lamp" cx="170" cy="53" r="2.3" />

          <Wheel cx={52} />
          <Wheel cx={152} />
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
    
