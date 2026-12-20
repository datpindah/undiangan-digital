const { pool } = require('../config/database');
const xlsx = require('xlsx');

const bulkAddGuests = async (req, res) => {
  const { invitation_id } = req.body;
  const user_id = req.user.id;
  const file = req.file;

  if (!invitation_id || !file) {
    return res.status(400).json({ message: 'Invitation ID dan file Excel wajib diisi' });
  }

  try {
    const { rows } = await pool.query(
      'SELECT id, user_id FROM invitations WHERE id = $1',
      [invitation_id]
    );

    if (rows.length === 0) return res.status(404).json({ message: 'Undangan tidak ditemukan' });
    if (rows[0].user_id !== user_id) return res.status(403).json({ message: 'Tidak berhak' });

    // file.buffer tersedia karena pakai memoryStorage
    const workbook = xlsx.read(file.buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    const data = xlsx.utils.sheet_to_json(sheet, { header: 1 });

    let addedCount = 0;
    const errors = [];

    for (const row of data) {
      const guestName = row[0];
      if (guestName && typeof guestName === 'string' && guestName.trim()) {
        const slug = `${guestName}`.toLowerCase()
          .replace(/\s+/g, '-')
          .replace(/[^a-z0-9\-]/g, '') + '-' + Date.now() + '-' + Math.floor(Math.random() * 1000);
        try {
          await pool.query(
            'INSERT INTO guests (invitation_id, guest_name, slug) VALUES ($1, $2, $3)',
            [invitation_id, guestName.trim(), slug]
          );
          addedCount++;
        } catch (e) {
          errors.push(guestName);
        }
      }
    }

    res.status(201).json({
      message: `Berhasil menambahkan ${addedCount} tamu`,
      skipped: errors.length
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Server error saat memproses file' });
  }
};

const exportGuests = async (req, res) => {
  const { invitation_id } = req.params;
  const user_id = req.user.id;

  try {
    const { rows: invRows } = await pool.query(
      'SELECT id, user_id, slug FROM invitations WHERE id = $1',
      [invitation_id]
    );

    if (invRows.length === 0) return res.status(404).json({ message: 'Undangan tidak ditemukan' });
    if (invRows[0].user_id !== user_id) return res.status(403).json({ message: 'Tidak berhak' });

    const inv = invRows[0];

    const { rows: guests } = await pool.query(
      'SELECT guest_name FROM guests WHERE invitation_id = $1 ORDER BY created_at DESC',
      [invitation_id]
    );

    if (guests.length === 0) {
      return res.status(400).json({ message: 'Belum ada tamu untuk di-export' });
    }

    const protocol = req.headers['x-forwarded-proto'] || req.protocol;
    const host = req.get('host');
    const baseUrl = `${protocol}://${host}/${inv.slug}`;

    const data = guests.map((g, index) => ({
      No: index + 1,
      'Nama Tamu': g.guest_name,
      'Link Undangan': `${baseUrl}?to=${encodeURIComponent(g.guest_name)}`
    }));

    const workbook = xlsx.utils.book_new();
    const worksheet = xlsx.utils.json_to_sheet(data);
    worksheet['!cols'] = [{ wch: 5 }, { wch: 30 }, { wch: 60 }];
    xlsx.utils.book_append_sheet(workbook, worksheet, 'Daftar Tamu');

    const buffer = xlsx.write(workbook, { type: 'buffer', bookType: 'xlsx' });

    res.setHeader('Content-Disposition', `attachment; filename="Daftar_Tamu_${inv.slug}.xlsx"`);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.send(buffer);
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Server error saat export tamu' });
  }
};

const addGuest = async (req, res) => {
  const { invitation_id, guest_name, slug } = req.body;
  const user_id = req.user.id;

  if (!invitation_id || !guest_name) {
    return res.status(400).json({ message: 'Invitation ID dan nama tamu wajib diisi' });
  }

  try {
    const { rows } = await pool.query(
      'SELECT id, user_id FROM invitations WHERE id = $1',
      [invitation_id]
    );

    if (rows.length === 0) return res.status(404).json({ message: 'Undangan tidak ditemukan' });
    if (rows[0].user_id !== user_id) return res.status(403).json({ message: 'Tidak berhak' });

    const finalSlug = slug ||
      `${guest_name}`.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9\-]/g, '') + '-' + Date.now();

    const result = await pool.query(
      'INSERT INTO guests (invitation_id, guest_name, slug) VALUES ($1, $2, $3) RETURNING id, slug',
      [invitation_id, guest_name, finalSlug]
    );

    res.status(201).json(result.rows[0]);
  } catch (e) {
    if (e.code === '23505') {
      return res.status(400).json({ message: 'Slug tamu sudah dipakai' });
    }
    console.error(e);
    res.status(500).json({ message: 'Server error' });
  }
};

const listGuests = async (req, res) => {
  const { invitation_id } = req.params;
  const user_id = req.user.id;

  try {
    const { rows: invRows } = await pool.query(
      'SELECT id, user_id, slug FROM invitations WHERE id = $1',
      [invitation_id]
    );

    if (invRows.length === 0) return res.status(404).json({ message: 'Undangan tidak ditemukan' });
    if (invRows[0].user_id !== user_id) return res.status(403).json({ message: 'Tidak berhak' });

    const { rows } = await pool.query(
      'SELECT id, guest_name, slug, created_at FROM guests WHERE invitation_id = $1 ORDER BY created_at DESC',
      [invitation_id]
    );

    res.json({ invitation_slug: invRows[0].slug, guests: rows });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Server error' });
  }
};

const deleteGuest = async (req, res) => {
  const { id } = req.params;
  const user_id = req.user.id;

  try {
    const { rows: guestRows } = await pool.query(
      'SELECT id, invitation_id FROM guests WHERE id = $1',
      [id]
    );

    if (guestRows.length === 0) return res.status(404).json({ message: 'Tamu tidak ditemukan' });

    const { rows: invRows } = await pool.query(
      'SELECT user_id FROM invitations WHERE id = $1',
      [guestRows[0].invitation_id]
    );

    if (!invRows.length || invRows[0].user_id !== user_id) {
      return res.status(403).json({ message: 'Tidak berhak' });
    }

    await pool.query('DELETE FROM guests WHERE id = $1', [id]);

    res.json({ message: 'Tamu dihapus' });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { addGuest, listGuests, deleteGuest, bulkAddGuests, exportGuests };
