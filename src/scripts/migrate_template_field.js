const { db } = require('../config/database');

console.log('Migrating: Adding template column to invitations table...');

try {
  const check = db.prepare("PRAGMA table_info(invitations)").all();
  const hasTemplate = check.some(col => col.name === 'template');

  if (!hasTemplate) {
    db.prepare("ALTER TABLE invitations ADD COLUMN template TEXT DEFAULT 'simple-1'").run();
    console.log('Successfully added template column.');
  } else {
    console.log('Column template already exists. Skipping.');
  }
} catch (error) {
  console.error('Migration failed:', error);
}
