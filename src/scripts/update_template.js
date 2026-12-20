const { initDb, db } = require('../config/database');

initDb();

const slug = 'romeo-juliet';
const template = 'luxury-1';

const stmt = db.prepare('UPDATE invitations SET template = ? WHERE slug = ?');
const info = stmt.run(template, slug);

if (info.changes > 0) {
  console.log(`Successfully updated invitation '${slug}' to use template '${template}'`);
} else {
  console.log(`Invitation '${slug}' not found`);
}
