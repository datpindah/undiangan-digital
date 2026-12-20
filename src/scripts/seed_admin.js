const bcrypt = require('bcrypt');
const { pool } = require('../config/database');

const seedAdmin = async () => {
  try {
    const { rows } = await pool.query('SELECT COUNT(*) as count FROM users');
    const count = parseInt(rows[0].count, 10);

    if (count === 0) {
      console.log('No users found. Creating default admin user...');

      const defaultName    = 'Admin';
      const defaultEmail   = 'admin@example.com';
      const defaultPassword = 'Admin123!';

      const hashedPassword = await bcrypt.hash(defaultPassword, 10);

      await pool.query(
        'INSERT INTO users (name, email, password) VALUES ($1, $2, $3)',
        [defaultName, defaultEmail, hashedPassword]
      );

      console.log('Default admin user created successfully.');
      console.log('Email: ' + defaultEmail);
      console.log('Password: ' + defaultPassword);
      console.log('PLEASE CHANGE THIS PASSWORD IMMEDIATELY AFTER LOGGING IN.');
    } else {
      console.log('Admin user already exists. Skipping seed.');
    }
  } catch (error) {
    console.error('Error seeding admin user:', error);
  }
};

module.exports = seedAdmin;
