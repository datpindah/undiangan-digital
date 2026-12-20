const { initDb, db } = require('../config/database');
const path = require('path');

initDb();

const stmt = db.prepare('SELECT id, slug, template, groom_name, bride_name FROM invitations');
const invitations = stmt.all();

console.log('Invitations:');
console.table(invitations);
