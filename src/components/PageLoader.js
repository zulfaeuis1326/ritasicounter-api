// Animasi loading: dump truck SANY SRT 100 tampak samping (gambar 2D datar) yang melaju di jalan
// hauling, lengkap dengan muatan batubara, nomor unit, tulisan SANY, dan logo AMM.
// Murni CSS + SVG inline (lihat src/styles/loader.css): roda berputar, bodi bergoyang halus,
// marka jalan bergeser. Semua gerakan hanya transform/opacity. Satu-satunya aset luar adalah
// /logo.png (10 KB, sudah dipakai di Topbar dan halaman login, jadi biasanya sudah ada di cache).
export default function PageLoader() {
  return (
    <div className="pl-screen" role="status" aria-live="polite">
      <div className="pl-scene" aria-hidden="true">
        <svg className="pl-truck" viewBox="100 60 1010 612" focusable="false">
          <defs><clipPath id="pl-logo-clip"><circle cx="808" cy="296" r="32"/></clipPath></defs>
          <circle className="pl-dust" cx="300" cy="640" r="15"/>
          <circle className="pl-dust pl-dust-2" cx="300" cy="640" r="12"/>
          <g className="pl-body">
          <rect className="pl-under" x="318" y="380" width="690" height="42" rx="6"/>
          <path className="pl-under2" d="M690 362 L1000 366 L1010 500 L690 522 Z"/>
          <rect className="pl-tank" x="580" y="425" width="92" height="135" rx="8"/>
          <rect className="pl-bumper" x="950" y="490" width="146" height="24" rx="4"/>
          
          <path className="pl-y" d="M190 256 L765 222 L748 300 L700 356 L652 398 L282 372 L120 342 Z"/>
          <path className="pl-ys" d="M300 346 L690 352 L652 398 L282 372 Z"/>
          <path className="pl-yl" d="M120 342 L190 256 L300 262 L282 372 Z"/>
          <path className="pl-rib" d="M284 270 L260 372"/>
          <path className="pl-yt" d="M190 256 L765 222 L763 244 L206 278 Z"/>
          <path className="pl-beam-s" d="M487 252 L600 246 L748 326 L724 354 L640 314 L487 304 Z"/>
          <path className="pl-beam" d="M487 252 L600 246 L748 326 L736 340 L596 266 L487 272 Z"/>
          <rect className="pl-black" x="487" y="288" width="38" height="24" rx="2"/>
          <path className="pl-sticker" d="M550 300 L634 306 L632 326 L548 320 Z"/>
          <rect className="pl-plate" x="335" y="265" width="86" height="40" rx="3"/>
          <text className="pl-no" x="378" y="296" textAnchor="middle">3015</text>
          <text className="pl-brand" x="385" y="347" textAnchor="middle">SANY</text>
          <path className="pl-coal" d="M214 260 Q300 172 410 214 Q520 138 650 196 Q712 206 752 226 L764 224 L196 258 Z"/>
          
          <path className="pl-y" d="M655 152 L775 110 L1000 86 L1007 152 L988 182 L700 216 Z"/>
          <path className="pl-yl" d="M775 112 L1000 90 L1003 140 L772 170 Z"/>
          <path className="pl-ys" d="M700 216 L988 182 L988 198 L712 234 Z"/>
          
          <path className="pl-glass" d="M850 205 L990 200 L995 268 L852 272 Z"/>
          <path className="pl-y" d="M765 222 L850 226 L852 366 L768 368 Z"/>
          <path className="pl-ys" d="M834 226 L852 226 L852 366 L834 367 Z"/>
          <image href="/logo.png" x="776" y="264" width="64" height="64" clipPath="url(#pl-logo-clip)"/>
          <path className="pl-y2" d="M852 272 L1000 268 L1003 352 L855 365 Z"/>
          <path className="pl-cabrail" d="M880 340 V288 H990 M935 288 V340"/>
          <g className="pl-beacon">
          <rect className="pl-red" x="1006" y="232" width="58" height="60" rx="6"/>
          <path className="pl-redline" d="M1021 232 V292 M1035 232 V292 M1050 232 V292 M1006 262 H1064"/>
          </g>
          <path className="pl-pole" d="M1048 172 V232 M1062 176 V236"/>
          <rect className="pl-sign" x="825" y="330" width="56" height="34" rx="3"/>
          <text className="pl-sign-t" x="853" y="356" textAnchor="middle">113</text>
          <path className="pl-y" d="M1000 268 L1078 268 L1092 340 L1094 482 L1040 492 L1004 430 Z"/>
          <path className="pl-ys" d="M1078 268 L1092 340 L1094 482 L1080 484 L1066 340 Z"/>
          <path className="pl-pole" d="M1068 300 L1074 470"/>
          <ellipse className="pl-rung" cx="1022" cy="385" rx="10" ry="7"/>
          <ellipse className="pl-rung" cx="1034" cy="412" rx="10" ry="7"/>
          <ellipse className="pl-rung" cx="1044" cy="437" rx="10" ry="7"/>
          <ellipse className="pl-rung" cx="1052" cy="462" rx="10" ry="7"/>
          </g>
          <g className="pl-wheel" style={{ transformOrigin: "408px 530px" }}>
          <circle className="pl-tire" cx="408" cy="530" r="124"/>
          <circle className="pl-tread" cx="408" cy="530" r="113" pathLength="120" strokeDasharray="4 2"/>
          <circle className="pl-wall" cx="408" cy="530" r="82"/>
          <circle className="pl-rim" cx="408" cy="530" r="68"/>
          <circle className="pl-rim-ring" cx="408" cy="530" r="46"/>
          <circle className="pl-bolts" cx="408" cy="530" r="29" pathLength="60" strokeDasharray="3 3"/>
          <circle className="pl-hub" cx="408" cy="530" r="17"/>
          </g>
          <g className="pl-wheel" style={{ transformOrigin: "823px 530px" }}>
          <circle className="pl-tire" cx="823" cy="530" r="124"/>
          <circle className="pl-tread" cx="823" cy="530" r="113" pathLength="120" strokeDasharray="4 2"/>
          <circle className="pl-wall" cx="823" cy="530" r="82"/>
          <circle className="pl-rim" cx="823" cy="530" r="68"/>
          <circle className="pl-rim-ring" cx="823" cy="530" r="46"/>
          <circle className="pl-bolts" cx="823" cy="530" r="29" pathLength="60" strokeDasharray="3 3"/>
          <circle className="pl-hub" cx="823" cy="530" r="17"/>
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
