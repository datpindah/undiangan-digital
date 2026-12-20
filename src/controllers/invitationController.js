const { pool } = require('../config/database');
const { cloudinary } = require('../middleware/uploadMiddleware');

const createInvitation = async (req, res) => {
  const {
    groom_name, bride_name, wedding_date, akad_time, resepsi_time,
    venue_name, venue_address, primary_color, slug, template
  } = req.body;

  // Validasi field wajib
  if (!groom_name || !bride_name || !wedding_date) {
    return res.status(400).json({ 
      message: 'Nama pria, nama wanita, dan tanggal wajib diisi.' 
    });
  }

  const user_id = req.user.id;

  // Normalize slug — hapus karakter selain huruf, angka, dan strip
  const rawSlug = slug || `${groom_name}-${bride_name}-${Date.now()}`;
  const finalSlug = rawSlug.toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9\-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');

  // Normalize tanggal — terima DD/MM/YYYY atau YYYY-MM-DD
  let normalizedDate = wedding_date;
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(wedding_date)) {
    const [d, m, y] = wedding_date.split('/');
    normalizedDate = `${y}-${m}-${d}`;
  } else if (/^\d{2}-\d{2}-\d{4}$/.test(wedding_date)) {
    const [d, m, y] = wedding_date.split('-');
    normalizedDate = `${y}-${m}-${d}`;
  }

  try {
    const safeAkadTime    = akad_time    || '08:00 WIB';
    const safeResepsiTime = resepsi_time || '11:00 - 13:00 WIB';
    const safeVenueName   = venue_name   || 'Venue';
    const safeVenueAddress = venue_address || 'Alamat menyusul';
    const safePrimaryColor = primary_color || '#4A6FA5';
    const safeTemplate    = template     || 'simple-1';

    const { rows } = await pool.query(
      `INSERT INTO invitations
        (user_id, slug, groom_name, bride_name, wedding_date, akad_time,
         resepsi_time, venue_name, venue_address, primary_color, template)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
       RETURNING id, slug`,
      [user_id, finalSlug, groom_name, bride_name, normalizedDate, safeAkadTime,
       safeResepsiTime, safeVenueName, safeVenueAddress, safePrimaryColor, safeTemplate]
    );

    res.status(201).json({
      message: 'Invitation created successfully',
      invitationId: rows[0].id,
      slug: rows[0].slug
    });
  } catch (error) {
    console.error(error);
    if (error.code === '23505') {
      return res.status(400).json({ message: 'Slug already exists' });
    }
    res.status(500).json({ message: 'Server error' });
  }
};

const getInvitationBySlug = async (req, res) => {
  const { slug } = req.params;

  try {
    const { rows } = await pool.query(
      'SELECT * FROM invitations WHERE slug = $1',
      [slug]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Invitation not found' });
    }

    const invitation = rows[0];
    const gallery = await pool.query(
      'SELECT * FROM gallery WHERE invitation_id = $1',
      [invitation.id]
    );

    res.json({ ...invitation, gallery: gallery.rows });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

const updateInvitation = async (req, res) => {
  const { id } = req.params;
  const updates = req.body;
  const user_id = req.user.id;

  try {
    const { rows } = await pool.query('SELECT * FROM invitations WHERE id = $1', [id]);
    if (rows.length === 0) return res.status(404).json({ message: 'Invitation not found' });
    if (rows[0].user_id !== user_id) return res.status(403).json({ message: 'Not authorized' });

    const allowedUpdates = [
      'slug', 'groom_name', 'bride_name', 'wedding_date', 'akad_time',
      'resepsi_time', 'venue_name', 'venue_address', 'primary_color',
      'gift_bank', 'gift_account_name', 'gift_account_number',
      'groom_parents_text', 'bride_parents_text', 'maps_url', 'template'
    ];

    const filteredUpdates = {};
    Object.keys(updates).forEach(key => {
      if (allowedUpdates.includes(key)) filteredUpdates[key] = updates[key];
    });

    if (Object.keys(filteredUpdates).length === 0) {
      return res.status(400).json({ message: 'No valid fields to update' });
    }

    const fields = Object.keys(filteredUpdates)
      .map((key, i) => `${key} = $${i + 1}`)
      .join(', ');
    const values = [...Object.values(filteredUpdates), id];

    await pool.query(
      `UPDATE invitations SET ${fields} WHERE id = $${values.length}`,
      values
    );

    res.json({ message: 'Invitation updated successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

const getMyInvitations = async (req, res) => {
  const user_id = req.user.id;
  try {
    const { rows } = await pool.query(
      'SELECT * FROM invitations WHERE user_id = $1 ORDER BY created_at DESC',
      [user_id]
    );
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

const updateCouplePhoto = async (req, res) => {
  const { id } = req.params;
  const { role } = req.body;
  const user_id = req.user.id;
  const file = req.file;

  if (!file || (role !== 'groom' && role !== 'bride')) {
    return res.status(400).json({ message: 'File dan role (groom/bride) wajib diisi' });
  }

  try {
    const { rows } = await pool.query('SELECT id, user_id, groom_image, bride_image FROM invitations WHERE id = $1', [id]);
    if (rows.length === 0) return res.status(404).json({ message: 'Undangan tidak ditemukan' });
    if (rows[0].user_id !== user_id) return res.status(403).json({ message: 'Tidak berhak' });

    const inv = rows[0];
    const column = role === 'groom' ? 'groom_image' : 'bride_image';

    // Hapus foto lama di Cloudinary jika ada
    const oldUrl = inv[column];
    if (oldUrl) {
      const publicId = extractCloudinaryPublicId(oldUrl);
      if (publicId) await cloudinary.uploader.destroy(publicId);
    }

    // file.path adalah Cloudinary URL (dari multer-storage-cloudinary)
    const fileUrl = file.path;

    await pool.query(`UPDATE invitations SET ${column} = $1 WHERE id = $2`, [fileUrl, id]);

    res.json({ message: 'Foto berhasil diupdate', path: fileUrl });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Server error' });
  }
};

const updateMusic = async (req, res) => {
  const { id } = req.params;
  const user_id = req.user.id;
  const file = req.file;

  if (!file) {
    return res.status(400).json({ message: 'File music wajib diisi' });
  }

  try {
    const { rows } = await pool.query('SELECT id, user_id, music_url FROM invitations WHERE id = $1', [id]);
    if (rows.length === 0) return res.status(404).json({ message: 'Undangan tidak ditemukan' });
    if (rows[0].user_id !== user_id) return res.status(403).json({ message: 'Tidak berhak' });

    // Hapus musik lama di Cloudinary jika ada
    const oldUrl = rows[0].music_url;
    if (oldUrl) {
      const publicId = extractCloudinaryPublicId(oldUrl);
      if (publicId) await cloudinary.uploader.destroy(publicId, { resource_type: 'video' });
    }

    const fileUrl = file.path;
    await pool.query('UPDATE invitations SET music_url = $1 WHERE id = $2', [fileUrl, id]);

    res.json({ message: 'Musik berhasil diupdate', path: fileUrl });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Server error' });
  }
};

const deleteInvitation = async (req, res) => {
  const { id } = req.params;
  const user_id = req.user.id;

  try {
    const { rows } = await pool.query('SELECT * FROM invitations WHERE id = $1', [id]);
    if (rows.length === 0) return res.status(404).json({ message: 'Invitation not found' });
    if (rows[0].user_id !== user_id) return res.status(403).json({ message: 'Not authorized' });

    const inv = rows[0];

    // Kumpulkan semua URL file untuk dihapus dari Cloudinary
    const galleryRes = await pool.query('SELECT image_path FROM gallery WHERE invitation_id = $1', [id]);
    const filesToDelete = [];

    if (inv.groom_image) filesToDelete.push({ url: inv.groom_image, type: 'image' });
    if (inv.bride_image) filesToDelete.push({ url: inv.bride_image, type: 'image' });
    if (inv.music_url)   filesToDelete.push({ url: inv.music_url,   type: 'video' });
    for (const g of galleryRes.rows) {
      filesToDelete.push({ url: g.image_path, type: 'image' });
    }

    // Hapus semua file dari Cloudinary
    for (const f of filesToDelete) {
      const publicId = extractCloudinaryPublicId(f.url);
      if (publicId) {
        try {
          await cloudinary.uploader.destroy(publicId, { resource_type: f.type });
        } catch (e) {
          console.error('Failed to delete Cloudinary file:', publicId, e.message);
        }
      }
    }

    // Hapus semua data terkait dari DB
    await pool.query('DELETE FROM gallery WHERE invitation_id = $1', [id]);
    await pool.query('DELETE FROM guests  WHERE invitation_id = $1', [id]);
    await pool.query('DELETE FROM rsvps   WHERE invitation_id = $1', [id]);
    await pool.query('DELETE FROM invitations WHERE id = $1', [id]);

    res.json({ message: 'Invitation deleted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Helper: ekstrak public_id dari Cloudinary URL
// Contoh URL: https://res.cloudinary.com/demo/image/upload/v123/undiangan/images/abc.jpg
// Public ID: undiangan/images/abc
function extractCloudinaryPublicId(url) {
  if (!url || !url.includes('cloudinary.com')) return null;
  try {
    const parts = url.split('/upload/');
    if (parts.length < 2) return null;
    // Hapus versi (v123/) jika ada, lalu hapus ekstensi
    const withoutVersion = parts[1].replace(/^v\d+\//, '');
    return withoutVersion.replace(/\.[^/.]+$/, '');
  } catch {
    return null;
  }
}

module.exports = {
  createInvitation,
  getInvitationBySlug,
  updateInvitation,
  getMyInvitations,
  updateCouplePhoto,
  updateMusic,
  deleteInvitation
};
