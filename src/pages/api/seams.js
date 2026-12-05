const { pool, ensureSchema } = require("@/lib/db");
const { getUserFromReq } = require("@/lib/auth");
const { atLeast } = require("@/lib/roles");
const { logActivity } = require("@/lib/activity");
const { clearCache } = require("@/lib/cache");

// Master seam batubara (mis. TJ, TIWA). Seam diset per fleet lewat /api/fleets (action set_seam).
export default async function handler(req, res) {
  try {
    await ensureSchema();

    if (req.method === "GET") {
      const result = await pool.query(`SELECT id, name FROM seams WHERE active = true ORDER BY name`);
      return res.status(200).json(result.rows);
    }

    const user = await getUserFromReq(req);
    if (!user) return res.status(401).json({ error: "Belum login" });

    // Sama seperti PIT dan fleet: pengawas ke atas yang mengatur daftar seam.
    if (!atLeast(user.role, "pengawas")) {
      return res.status(403).json({ error: "Hanya pengawas ke atas yang bisa mengubah daftar seam" });
    }

    if (req.method === "POST") {
      const { name } = req.body || {};
      const clean = name ? String(name).trim().toUpperCase() : "";
      if (!clean) return res.status(400).json({ error: "Nama seam wajib diisi" });
      if (clean.length > 40) return res.status(400).json({ error: "Nama seam maksimal 40 karakter" });
      try {
        const result = await pool.query(`INSERT INTO seams (name) VALUES ($1) RETURNING id, name`, [clean]);
        await logActivity(user.id, "create_seam", { seamId: result.rows[0].id, name: clean });
        return res.status(201).json(result.rows[0]);
      } catch (err) {
        if (err.code === "23505") return res.status(409).json({ error: "Seam dengan nama itu sudah ada" });
        throw err;
      }
    }

    if (req.method === "DELETE") {
      const { id } = req.body || {};
      if (!id) return res.status(400).json({ error: "ID seam wajib diisi" });
      // Lepas dari semua PC yang memakainya. Klik lama tetap menyimpan seam-nya (riwayat tidak hilang).
      await pool.query(`UPDATE fleets SET seam_id = NULL WHERE seam_id = $1`, [id]);
      const result = await pool.query(`UPDATE seams SET active = false WHERE id = $1 AND active = true RETURNING id`, [id]);
      if (result.rowCount === 0) return res.status(404).json({ error: "Seam tidak ditemukan" });
      await logActivity(user.id, "delete_seam", { seamId: id });
      clearCache("recap:");
      clearCache("display:");
      return res.status(200).json({ ok: true });
    }

    res.setHeader("Allow", ["GET", "POST", "DELETE"]);
    return res.status(405).end();
  } catch (err) {
    console.error("Error di /api/seams:", err);
    return res.status(500).json({ error: err.message });
  }
}
