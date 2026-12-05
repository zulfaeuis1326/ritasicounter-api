const MATERIALS = ["OB", "COAL", "SOIL", "SOLU", "MUD"];
const TONS_PER_RIT = 108;
const TONS_PER_BCM = 1.8;
const BCM_PER_RIT = TONS_PER_RIT / TONS_PER_BCM;

// COAL yang belum punya seam (fleet-nya belum diset, atau data sebelum fitur seam) masuk ke sini.
const NO_SEAM = "Tanpa seam";

// Rincian COAL per seam jadi teks pendek, mis. "TJ 7, TIWA 5".
// Kosong kalau belum ada seam bernama, supaya tampilan tidak ramai.
function seamText(coalSeams) {
  const cs = coalSeams || {};
  const keys = Object.keys(cs).filter((k) => cs[k] > 0);
  if (keys.length === 0 || (keys.length === 1 && keys[0] === NO_SEAM)) return "";
  return keys.sort((a, b) => cs[b] - cs[a]).map((k) => k + " " + cs[k]).join(", ");
}

module.exports = { MATERIALS, TONS_PER_RIT, TONS_PER_BCM, BCM_PER_RIT, NO_SEAM, seamText };
