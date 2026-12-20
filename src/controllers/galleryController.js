const { pool } = require('../config/database');
const { cloudinary } = require('../middleware/uploadMiddleware');

const uploadImage = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: 'No file uploaded' });
  }

  const { invitation_id } = req.body;
  if (!invitation_id) {
    return res.status(400).json({ message: 'Invitation ID is required' });
  }

  try {
    const { rows } = await pool.query(
      'SELECT id, user_id FROM invitations WHERE id = $1',
      [invitation_id]
    );

    if (rows.length === 0) {
      await cloudinary.uploader.destroy(req.file.filename);
      return res.status(404).json({ message: 'Invitation not found' });
    }

    if (rows[0].user_id !== req.user.id) {
      await cloudinary.uploader.destroy(req.file.filename);
      return res.status(403).json({ message: 'Not authorized' });
    }

    // req.file.path adalah Cloudinary URL
    const image_path = req.file.path;

    const result = await pool.query(
      'INSERT INTO gallery (invitation_id, image_path) VALUES ($1, $2) RETURNING id',
      [invitation_id, image_path]
    );

    res.status(201).json({
      message: 'Image uploaded successfully',
      id: result.rows[0].id,
      image_path
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

const getGallery = async (req, res) => {
  const { invitation_id } = req.params;
  try {
    const { rows } = await pool.query(
      'SELECT * FROM gallery WHERE invitation_id = $1 ORDER BY created_at ASC',
      [invitation_id]
    );
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

const deleteImage = async (req, res) => {
  const { id } = req.params;
  const user_id = req.user.id;

  try {
    const imgRes = await pool.query('SELECT * FROM gallery WHERE id = $1', [id]);
    if (imgRes.rows.length === 0) {
      return res.status(404).json({ message: 'Image not found' });
    }

    const image = imgRes.rows[0];

    const invRes = await pool.query(
      'SELECT user_id FROM invitations WHERE id = $1',
      [image.invitation_id]
    );

    if (!invRes.rows.length || invRes.rows[0].user_id !== user_id) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    // Hapus dari Cloudinary
    if (image.image_path && image.image_path.includes('cloudinary.com')) {
      const parts = image.image_path.split('/upload/');
      if (parts.length === 2) {
        const publicId = parts[1].replace(/^v\d+\//, '').replace(/\.[^/.]+$/, '');
        await cloudinary.uploader.destroy(publicId);
      }
    }

    await pool.query('DELETE FROM gallery WHERE id = $1', [id]);

    res.json({ message: 'Image deleted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { uploadImage, getGallery, deleteImage };
