require('dotenv').config();
const mysql = require('mysql2/promise');
const path = require('path');
const fs = require('fs');

let activeAdapter = 'none';
let mysqlPool = null;
let sqliteDb = null;

// MySQL configuration from environment variables
const mysqlConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '3306', 10),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'itahar_library',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  timezone: '+00:00',
  dateStrings: true
};

// Enable SSL for cloud MySQL providers (PlanetScale, Railway, etc.)
if (process.env.DB_SSL === 'true') {
  mysqlConfig.ssl = { rejectUnauthorized: true };
}

async function initDatabase() {
  const forceAdapter = (process.env.DB_ADAPTER || '').toLowerCase();

  // Try MySQL unless explicitly forced to sqlite
  if (forceAdapter !== 'sqlite') {
    try {
      console.log(`[Database] Attempting MySQL connection on ${mysqlConfig.host}:${mysqlConfig.port}...`);
      
      // First connect without database name to ensure database exists
      const initConnection = await mysql.createConnection({
        host: mysqlConfig.host,
        port: mysqlConfig.port,
        user: mysqlConfig.user,
        password: mysqlConfig.password
      });

      await initConnection.query(`CREATE DATABASE IF NOT EXISTS \`${mysqlConfig.database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`);
      await initConnection.end();

      // Now create pool with database
      mysqlPool = mysql.createPool(mysqlConfig);
      const [testRows] = await mysqlPool.query('SELECT 1 AS connection_test');
      
      activeAdapter = 'mysql';
      console.log(`[Database] Successfully connected to MySQL (${mysqlConfig.database} @ ${mysqlConfig.host}:${mysqlConfig.port})`);
      return;
    } catch (mysqlErr) {
      console.warn(`[Database] MySQL connection failed (${mysqlErr.message}). Falling back to embedded SQLite database...`);
    }
  }

  // Fallback to SQLite (Embedded zero-setup mode for sandbox testing or offline deployments)
  initSqliteFallback();
}

function initSqliteFallback() {
  const { DatabaseSync } = require('node:sqlite');
  const dbPath = path.join(__dirname, '..', 'library.db');
  
  sqliteDb = new DatabaseSync(dbPath);
  sqliteDb.exec('PRAGMA foreign_keys = ON;');
  activeAdapter = 'sqlite';
  console.log(`[Database] Active Adapter: SQLite (${dbPath})`);

  // Initialize SQLite tables if not present
  setupSqliteTables(sqliteDb);
}

function setupSqliteTables(db) {
  const tableCheck = db.prepare("SELECT count(*) as count FROM sqlite_master WHERE type='table' AND name='users'").get();
  if (tableCheck && tableCheck.count > 0) {
    return; // Already initialized with full normalized schema
  }

  console.log('[Database] Initializing SQLite tables with normalized schema and seed data...');

  const schemaScript = `
    CREATE TABLE IF NOT EXISTS roles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      description TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      role_id INTEGER NOT NULL REFERENCES roles(id),
      student_id TEXT UNIQUE,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      phone TEXT,
      department TEXT,
      semester TEXT,
      status TEXT NOT NULL DEFAULT 'pending',
      avatar_url TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS authors (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      biography TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      code TEXT UNIQUE,
      description TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS publishers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      address TEXT,
      contact_email TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS books (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      book_number TEXT UNIQUE,
      title TEXT NOT NULL,
      isbn TEXT UNIQUE,
      category_id INTEGER NOT NULL REFERENCES categories(id),
      author_id INTEGER NOT NULL REFERENCES authors(id),
      publisher_id INTEGER REFERENCES publishers(id),
      department TEXT,
      semester TEXT,
      subject TEXT,
      book_category TEXT,
      shelf_number TEXT,
      stock_status TEXT NOT NULL DEFAULT 'catalogue_only',
      edition TEXT,
      publication_year INTEGER,
      call_number TEXT,
      total_copies INTEGER NOT NULL DEFAULT 0,
      available_copies INTEGER NOT NULL DEFAULT 0,
      description TEXT,
      cover_url TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS book_copies (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      book_id INTEGER NOT NULL REFERENCES books(id) ON DELETE CASCADE,
      barcode TEXT NOT NULL UNIQUE,
      copy_number INTEGER NOT NULL DEFAULT 1,
      status TEXT NOT NULL DEFAULT 'available',
      shelf_location TEXT DEFAULT 'Stack 1A',
      condition_status TEXT DEFAULT 'Good',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS loans (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      book_id INTEGER NOT NULL REFERENCES books(id),
      copy_id INTEGER NOT NULL REFERENCES book_copies(id),
      user_id INTEGER NOT NULL REFERENCES users(id),
      issued_by INTEGER NOT NULL REFERENCES users(id),
      issue_date TEXT NOT NULL,
      due_date TEXT NOT NULL,
      return_date TEXT,
      returned_to INTEGER REFERENCES users(id),
      status TEXT NOT NULL DEFAULT 'active',
      renewal_count INTEGER NOT NULL DEFAULT 0,
      notes TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS reservations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      book_id INTEGER NOT NULL REFERENCES books(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      reservation_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      expiry_date TEXT,
      status TEXT NOT NULL DEFAULT 'pending',
      notified_at TIMESTAMP,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS book_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      author TEXT NOT NULL,
      publisher TEXT,
      isbn TEXT,
      reason TEXT,
      status TEXT NOT NULL DEFAULT 'pending',
      admin_remarks TEXT,
      reviewed_by INTEGER REFERENCES users(id),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS fines (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      loan_id INTEGER NOT NULL REFERENCES loans(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      amount REAL NOT NULL DEFAULT 0.00,
      overdue_days INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'unpaid',
      reason TEXT NOT NULL DEFAULT 'Overdue book return fine',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      fine_id INTEGER NOT NULL REFERENCES fines(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      amount REAL NOT NULL,
      payment_method TEXT NOT NULL DEFAULT 'cash',
      transaction_ref TEXT,
      received_by INTEGER REFERENCES users(id),
      paid_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS e_resources (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      resource_type TEXT NOT NULL DEFAULT 'ebooks',
      category_id INTEGER NOT NULL REFERENCES categories(id),
      department TEXT DEFAULT 'ALL',
      semester TEXT DEFAULT 'All',
      subject TEXT,
      author TEXT,
      external_url TEXT,
      file_path TEXT,
      file_name TEXT,
      file_size INTEGER,
      description TEXT,
      uploaded_by INTEGER REFERENCES users(id),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS manual_issue_forms (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      book_id INTEGER REFERENCES books(id) ON DELETE SET NULL,
      student_name TEXT NOT NULL,
      roll_number TEXT NOT NULL,
      department TEXT NOT NULL,
      semester TEXT NOT NULL,
      book_number TEXT NOT NULL,
      book_title TEXT NOT NULL,
      issue_date TEXT NOT NULL,
      return_date TEXT,
      status TEXT NOT NULL DEFAULT 'submitted',
      librarian_remarks TEXT,
      processed_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS notices (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'general',
      is_pinned INTEGER NOT NULL DEFAULT 0,
      target_role TEXT NOT NULL DEFAULT 'all',
      created_by INTEGER NOT NULL REFERENCES users(id),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'info',
      is_read INTEGER NOT NULL DEFAULT 0,
      action_url TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS activity_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER REFERENCES users(id),
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id INTEGER,
      details TEXT,
      ip_address TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS system_settings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      setting_key TEXT NOT NULL UNIQUE,
      setting_value TEXT NOT NULL,
      description TEXT,
      updated_by INTEGER REFERENCES users(id),
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `;

  db.exec(schemaScript);

  // Seed clean presentation dataset (NO demo users, NO hardcoded passwords,
  // NO invented ISBNs/publishers/stock, NO removed external database cards)
  const seedScript = `
    INSERT OR IGNORE INTO roles (id, name, description) VALUES
    (1, 'admin', 'System Administrator / Principal with full institutional authority'),
    (2, 'librarian', 'Librarian & Manual Circulation Officer'),
    (3, 'student', 'Enrolled Polytechnic Student');

    INSERT OR IGNORE INTO categories (id, name, code, description) VALUES
    (1, 'Computer Science & Technology', 'CST', 'Diploma in Computer Science & Technology (Semesters 1–6)'),
    (2, 'Electrical Engineering', 'EE', 'Diploma in Electrical Engineering (Semesters 1–6)'),
    (3, 'Electronics & Telecommunication', 'ETCE', 'Diploma in Electronics & Telecommunication Engineering (Semesters 1–6)'),
    (4, 'Common Engineering', 'COMMON', 'Common Engineering & Applied Science subjects for Diploma programmes (Semesters 1–6)');

    INSERT OR IGNORE INTO system_settings (id, setting_key, setting_value, description) VALUES
    (1, 'max_loan_days', '14', 'Maximum standard borrowing duration in days'),
    (2, 'max_books_per_student', '3', 'Maximum simultaneous books a student can borrow'),
    (3, 'max_renewals', '1', 'Maximum times a book loan can be renewed'),
    (4, 'college_name', 'ITAHAR GOVERNMENT POLYTECHNIC', 'Official College Institution Name'),
    (5, 'academic_session', '2026-2027', 'Current active academic session');
  `;

  db.exec(seedScript);

  // Insert Diploma Engineering Catalogue idempotently
  const { DIPLOMA_CATALOGUE } = require('../database/diploma_catalogue');
  const findCat = db.prepare('SELECT id FROM categories WHERE code = ?');
  const findAuthor = db.prepare('SELECT id FROM authors WHERE LOWER(name) = ?');
  const insAuthor = db.prepare('INSERT INTO authors (name) VALUES (?)');
  const insBook = db.prepare(`
    INSERT OR IGNORE INTO books (
      book_number, title, isbn, category_id, author_id, publisher_id,
      department, semester, subject, book_category, shelf_number, stock_status,
      call_number, total_copies, available_copies, description
    ) VALUES (?, ?, NULL, ?, ?, NULL, ?, ?, ?, ?, 'TBD', 'catalogue_only', ?, 0, 0, ?)
  `);

  for (const item of DIPLOMA_CATALOGUE) {
    const cat = findCat.get(item.department);
    const catId = cat ? cat.id : 4;
    let auth = findAuthor.get(item.author.toLowerCase());
    let authId = auth ? auth.id : Number(insAuthor.run(item.author).lastInsertRowid);
    insBook.run(
      item.book_number,
      item.title,
      catId,
      authId,
      item.department,
      item.semester,
      item.subject,
      item.book_category,
      item.book_number,
      item.description
    );
  }
  console.log('[Database] SQLite clean Diploma catalogue loaded successfully.');
}

// Unified query wrapper supporting parameterized queries for both MySQL and SQLite
async function query(sql, params = []) {
  if (activeAdapter === 'none') {
    await initDatabase();
  }

  if (activeAdapter === 'mysql' && mysqlPool) {
    return await mysqlPool.query(sql, params);
  }

  if (activeAdapter === 'sqlite' && sqliteDb) {
    const trimmed = sql.trim();
    const isSelect = /^(SELECT|PRAGMA|EXPLAIN)/i.test(trimmed);

    // Normalize params for undefined values
    const safeParams = params.map(p => (p === undefined ? null : p));

    try {
      const stmt = sqliteDb.prepare(sql);

      if (isSelect) {
        const rows = stmt.all(...safeParams);
        return [rows, []];
      } else {
        const info = stmt.run(...safeParams);
        const result = {
          insertId: Number(info.lastInsertRowid),
          affectedRows: info.changes
        };
        return [result, []];
      }
    } catch (err) {
      console.error(`[Database Error] SQL: ${sql}`, err);
      throw err;
    }
  }

  throw new Error('No active database adapter initialized');
}

module.exports = {
  initDatabase,
  query,
  getAdapter: () => activeAdapter,
  getPool: () => mysqlPool,
  getSqlite: () => sqliteDb
};
