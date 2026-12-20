const { pool } = require('../config/database');

const createRsvp = async (req, res) => {
  const { invitation_id, guest_name, attendance, total_guest, message } = req.body;

  if (!invitation_id || !guest_name || !attendance) {
    return res.status(400).json({ message: 'Invitation ID, guest name, and attendance are required' });
  }

  try {
    const { rows } = await pool.query(
      'SELECT id FROM invitations WHERE id = $1',
      [invitation_id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Invitation not found' });
    }

    const result = await pool.query(
      `INSERT INTO rsvps (invitation_id, guest_name, attendance, total_guest, message)
       VALUES ($1, $2, $3, $4, $5) RETURNING id`,
      [invitation_id, guest_name, attendance, total_guest || 1, message || '']
    );

    res.status(201).json({ message: 'RSVP sent successfully', id: result.rows[0].id });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

const getRsvps = async (req, res) => {
  const { invitation_id } = req.params;
  const user_id = req.user.id;

  try {
    const { rows: invRows } = await pool.query(
      'SELECT user_id FROM invitations WHERE id = $1',
      [invitation_id]
    );

    if (invRows.length === 0) {
      return res.status(404).json({ message: 'Invitation not found' });
    }

    if (invRows[0].user_id !== user_id) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    const { rows } = await pool.query(
      'SELECT * FROM rsvps WHERE invitation_id = $1 ORDER BY created_at DESC',
      [invitation_id]
    );

    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { createRsvp, getRsvps };
