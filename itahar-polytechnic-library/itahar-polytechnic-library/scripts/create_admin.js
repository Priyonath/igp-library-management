#!/usr/bin/env node
/**
 * create_admin.js — Securely provision a real Admin or Librarian account.
 * No default passwords or demo profiles are ever hardcoded in this project.
 *
 * Usage:
 *   node scripts/create_admin.js --role admin --name "Your Name" --email "real@domain.edu.in" --password "YourStrongPassword"
 *   (or run interactively with no flags)
 */

require('dotenv').config();
const readline = require('readline');
const bcrypt = require('bcryptjs');
const db = require('../config/db');

function parseArgs() {
  const args = {};
  const argv = process.argv.slice(2);
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith('--')) {
      args[argv[i].slice(2)] = argv[i + 1];
      i++;
    }
  }
  return args;
}

function ask(rl, q) {
  return new Promise(resolve => rl.question(q, ans => resolve(ans.trim())));
}

async function main() {
  await db.initDatabase();
  const args = parseArgs();

  let role = (args.role || '').toLowerCase();
  let name = args.name || '';
  let email = (args.email || '').toLowerCase();
  let password = args.password || '';
  let phone = args.phone || '';
  let department = args.department || '';

  if (!name || !email || !password || !role) {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    role = role || (await ask(rl, 'Role (admin/librarian): ')).toLowerCase();
    name = name || await ask(rl, 'Full Name: ');
    email = email || (await ask(rl, 'Official Email: ')).toLowerCase();
    password = password || await ask(rl, 'Strong Password (min 8 chars): ');
    phone = phone || await ask(rl, 'Phone (optional): ');
    department = department || await ask(rl, 'Department (optional): ');
    rl.close();
  }

  if (!['admin', 'librarian'].includes(role)) {
    throw new Error('Role must be "admin" or "librarian".');
  }
  if (!name || !email || password.length < 8) {
    throw new Error('Name, valid email, and a password of at least 8 characters are required.');
  }

  const [existing] = await db.query('SELECT id FROM users WHERE email = ?', [email]);
  if (existing.length > 0) {
    throw new Error(`Account with email "${email}" already exists.`);
  }

  const [roleRows] = await db.query('SELECT id FROM roles WHERE name = ?', [role]);
  if (roleRows.length === 0) {
    await db.query('INSERT INTO roles (name, description) VALUES (?, ?)', [role, `${role} role`]);
  }
  const [finalRole] = await db.query('SELECT id FROM roles WHERE name = ?', [role]);

  const salt = await bcrypt.genSalt(10);
  const hash = await bcrypt.hash(password, salt);

  await db.query(
    `INSERT INTO users (role_id, name, email, password_hash, phone, department, status)
     VALUES (?, ?, ?, ?, ?, ?, 'active')`,
    [finalRole[0].id, name, email, hash, phone || null, department || (role === 'admin' ? 'Administration' : 'Library')]
  );

  console.log(`SUCCESS: Created active ${role} account for ${name} (${email}).`);
  process.exit(0);
}

main().catch(err => {
  console.error('[create_admin Error]', err.message);
  process.exit(1);
});
