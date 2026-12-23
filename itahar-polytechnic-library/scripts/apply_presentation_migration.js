#!/usr/bin/env node
/**
 * apply_presentation_migration.js
 *
 * Non-destructive, idempotent migration for ITAHAR GOVERNMENT POLYTECHNIC Library Portal:
 *  1. Extends `books` table with Diploma Engineering metadata columns (book_number,
 *     department, semester, subject, book_category, shelf_number, stock_status)
 *     and makes `isbn` nullable (no invented ISBNs).
 *  2. Extends `e_resources` table with department, semester, subject, file_name,
 *     file_size, nullable external_url, and VARCHAR resource_type.
 *  3. Creates `manual_issue_forms` table for the real manual Book Issue Form workflow.
 *  4. Ensures CST, EE, ETCE, and Common Engineering categories exist.
 *  5. Inserts the 82 Diploma Engineering catalogue books idempotently (zero duplicates,
 *     zero invented ISBNs, publishers, or physical stock).
 *  6. Removes ONLY the 5 replaced external database cards (WBSCVT/WBSCTE, NPTEL,
 *     ACM Digital Library, SpringerLink, IEEE Xplore) from e_resources.
 *  7. Preserves all legitimate existing user accounts and records!
 */

require('dotenv').config();
const db = require('../config/db');
const { DIPLOMA_CATEGORIES, DIPLOMA_CATALOGUE } = require('../database/diploma_catalogue');

async function getExistingColumns(tableName) {
  if (db.getAdapter() === 'mysql') {
    const [rows] = await db.query(`SHOW COLUMNS FROM \`${tableName}\``);
    return new Set(rows.map(r => r.Field));
  } else {
    const [rows] = await db.query(`PRAGMA table_info(${tableName})`);
    return new Set(rows.map(r => r.name));
  }
}

async function migrateBooksTable() {
  const adapter = db.getAdapter();
  const cols = await getExistingColumns('books');

  const additions = [
    ['book_number', adapter === 'mysql' ? 'VARCHAR(50) NULL UNIQUE' : 'TEXT'],
    ['department', adapter === 'mysql' ? 'VARCHAR(50) NULL' : 'TEXT'],
    ['semester', adapter === 'mysql' ? 'VARCHAR(20) NULL' : 'TEXT'],
    ['subject', adapter === 'mysql' ? 'VARCHAR(150) NULL' : 'TEXT'],
    ['book_category', adapter === 'mysql' ? 'VARCHAR(50) NULL' : 'TEXT'],
    ['shelf_number', adapter === 'mysql' ? 'VARCHAR(50) NULL' : 'TEXT'],
    ['stock_status', adapter === 'mysql' ? "ENUM('catalogue_only', 'verified') NOT NULL DEFAULT 'catalogue_only'" : "TEXT NOT NULL DEFAULT 'catalogue_only'"]
  ];

  for (const [colName, colDef] of additions) {
    if (!cols.has(colName)) {
      await db.query(`ALTER TABLE books ADD COLUMN ${colName} ${colDef}`);
      console.log(`  [+] Added books.${colName}`);
    }
  }

  // Ensure isbn is nullable in MySQL (and rebuild only if SQLite strictly blocks NULL — handle gracefully)
  if (adapter === 'mysql') {
    await db.query('ALTER TABLE books MODIFY COLUMN isbn VARCHAR(30) NULL');
    await db.query('ALTER TABLE books MODIFY COLUMN total_copies INT NOT NULL DEFAULT 0');
    await db.query('ALTER TABLE books MODIFY COLUMN available_copies INT NOT NULL DEFAULT 0');
  } else {
    // Check if SQLite books.isbn has NOT NULL constraint
    const [info] = await db.query('PRAGMA table_info(books)');
    const isbnCol = info.find(c => c.name === 'isbn');
    if (isbnCol && isbnCol.notnull === 1) {
      console.log('  [*] Rebuilding SQLite books table to make isbn nullable (preserving all rows)...');
      const sqlite = db.getSqlite();
      sqlite.exec('PRAGMA foreign_keys = OFF;');
      sqlite.exec('BEGIN TRANSACTION;');
      try {
        sqlite.exec(`
          CREATE TABLE books_new (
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
          INSERT INTO books_new (
            id, book_number, title, isbn, category_id, author_id, publisher_id,
            department, semester, subject, book_category, shelf_number, stock_status,
            edition, publication_year, call_number, total_copies, available_copies,
            description, cover_url, created_at, updated_at
          )
          SELECT
            id, book_number, title, isbn, category_id, author_id, publisher_id,
            department, semester, subject, book_category, shelf_number,
            CASE WHEN total_copies > 0 THEN 'verified' ELSE 'catalogue_only' END,
            edition, publication_year, call_number, total_copies, available_copies,
            description, cover_url, created_at, updated_at
          FROM books;
          DROP TABLE books;
          ALTER TABLE books_new RENAME TO books;
        `);
        sqlite.exec('COMMIT;');
      } catch (e) {
        sqlite.exec('ROLLBACK;');
        throw e;
      } finally {
        sqlite.exec('PRAGMA foreign_keys = ON;');
      }
      console.log('  [+] SQLite books table updated with nullable isbn & stock_status.');
    }
  }

  // Assign book_number & stock_status to any pre-existing books that lack one
  const [existingNoNum] = await db.query(
    `SELECT b.id, b.total_copies, c.code AS cat_code
     FROM books b
     LEFT JOIN categories c ON b.category_id = c.id
     WHERE b.book_number IS NULL OR b.book_number = ''`
  );
  for (const row of existingNoNum) {
    const code = (row.cat_code || 'GEN').toUpperCase();
    const num = `IGP-${code}-EX-${String(row.id).padStart(3, '0')}`;
    const stockStatus = row.total_copies > 0 ? 'verified' : 'catalogue_only';
    await db.query(
      'UPDATE books SET book_number = ?, department = COALESCE(department, ?), stock_status = ? WHERE id = ?',
      [num, code, stockStatus, row.id]
    );
  }
}

async function migrateEResourcesTable() {
  const adapter = db.getAdapter();
  const cols = await getExistingColumns('e_resources');

  const additions = [
    ['department', adapter === 'mysql' ? "VARCHAR(50) NULL DEFAULT 'ALL'" : "TEXT DEFAULT 'ALL'"],
    ['semester', adapter === 'mysql' ? "VARCHAR(20) NULL DEFAULT 'All'" : "TEXT DEFAULT 'All'"],
    ['subject', adapter === 'mysql' ? 'VARCHAR(150) NULL' : 'TEXT'],
    ['file_name', adapter === 'mysql' ? 'VARCHAR(255) NULL' : 'TEXT'],
    ['file_size', adapter === 'mysql' ? 'INT NULL' : 'INTEGER']
  ];

  for (const [colName, colDef] of additions) {
    if (!cols.has(colName)) {
      await db.query(`ALTER TABLE e_resources ADD COLUMN ${colName} ${colDef}`);
      console.log(`  [+] Added e_resources.${colName}`);
    }
  }

  if (adapter === 'mysql') {
    await db.query("ALTER TABLE e_resources MODIFY COLUMN resource_type VARCHAR(50) NOT NULL DEFAULT 'ebooks'");
    await db.query('ALTER TABLE e_resources MODIFY COLUMN external_url VARCHAR(500) NULL');
  } else {
    const [info] = await db.query('PRAGMA table_info(e_resources)');
    const urlCol = info.find(c => c.name === 'external_url');
    if (urlCol && urlCol.notnull === 1) {
      const sqlite = db.getSqlite();
      sqlite.exec('PRAGMA foreign_keys = OFF;');
      sqlite.exec('BEGIN TRANSACTION;');
      try {
        sqlite.exec(`
          CREATE TABLE e_resources_new (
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
          INSERT INTO e_resources_new (
            id, title, resource_type, category_id, department, semester, subject,
            author, external_url, file_path, file_name, file_size, description, uploaded_by, created_at
          )
          SELECT
            id, title, resource_type, category_id, department, semester, subject,
            author, external_url, file_path, file_name, file_size, description, uploaded_by, created_at
          FROM e_resources;
          DROP TABLE e_resources;
          ALTER TABLE e_resources_new RENAME TO e_resources;
        `);
        sqlite.exec('COMMIT;');
      } catch (e) {
        sqlite.exec('ROLLBACK;');
        throw e;
      } finally {
        sqlite.exec('PRAGMA foreign_keys = ON;');
      }
      console.log('  [+] SQLite e_resources table updated with nullable external_url.');
    }
  }

  // Remove ONLY the 5 specified external database cards
  const oldPatterns = [
    '%ieee xplore%',
    '%springerlink%',
    '%acm digital library%',
    '%nptel%',
    '%wbscte%',
    '%wbscvt%'
  ];
  let removed = 0;
  for (const pat of oldPatterns) {
    const [res] = await db.query(
      'DELETE FROM e_resources WHERE LOWER(title) LIKE ? OR LOWER(COALESCE(external_url, \'\')) LIKE ?',
      [pat, pat.replace(/\s+/g, '')]
    );
    removed += res.affectedRows || 0;
  }
  console.log(`  [+] Removed ${removed} legacy external database card(s) from e_resources.`);
}

async function ensureManualIssueFormsTable() {
  const adapter = db.getAdapter();
  if (adapter === 'mysql') {
    await db.query(`
      CREATE TABLE IF NOT EXISTS manual_issue_forms (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NULL,
        book_id INT NULL,
        student_name VARCHAR(150) NOT NULL,
        roll_number VARCHAR(60) NOT NULL,
        department VARCHAR(100) NOT NULL,
        semester VARCHAR(20) NOT NULL,
        book_number VARCHAR(50) NOT NULL,
        book_title VARCHAR(255) NOT NULL,
        issue_date DATE NOT NULL,
        return_date DATE NULL,
        status ENUM('submitted', 'issued', 'returned', 'rejected') NOT NULL DEFAULT 'submitted',
        librarian_remarks VARCHAR(255) NULL,
        processed_by INT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        CONSTRAINT fk_manual_forms_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL,
        CONSTRAINT fk_manual_forms_book FOREIGN KEY (book_id) REFERENCES books (id) ON DELETE SET NULL,
        CONSTRAINT fk_manual_forms_staff FOREIGN KEY (processed_by) REFERENCES users (id) ON DELETE SET NULL,
        INDEX idx_manual_forms_roll (roll_number),
        INDEX idx_manual_forms_book_num (book_number),
        INDEX idx_manual_forms_status (status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
  } else {
    await db.query(`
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
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
  }
  console.log('  [+] Ensured manual_issue_forms table exists.');
}

async function seedDiplomaCatalogue() {
  // Ensure categories
  const categoryMap = {};
  for (const cat of DIPLOMA_CATEGORIES) {
    const [existing] = await db.query(
      'SELECT id FROM categories WHERE code = ? OR name = ?',
      [cat.code, cat.name]
    );
    if (existing.length > 0) {
      categoryMap[cat.code] = existing[0].id;
    } else {
      const [res] = await db.query(
        'INSERT INTO categories (name, code, description) VALUES (?, ?, ?)',
        [cat.name, cat.code, cat.description]
      );
      categoryMap[cat.code] = res.insertId;
      console.log(`  [+] Created category: ${cat.name} (${cat.code})`);
    }
  }

  let inserted = 0;
  let skipped = 0;

  for (const item of DIPLOMA_CATALOGUE) {
    // Check duplicate by book_number OR exact title+department
    const [dup] = await db.query(
      `SELECT id FROM books WHERE book_number = ? OR (LOWER(title) = ? AND COALESCE(department, '') = ?)`,
      [item.book_number, item.title.toLowerCase(), item.department]
    );

    if (dup.length > 0) {
      skipped++;
      continue;
    }

    // Resolve or create Author
    let authorId;
    const [authRows] = await db.query('SELECT id FROM authors WHERE LOWER(name) = ?', [item.author.toLowerCase()]);
    if (authRows.length > 0) {
      authorId = authRows[0].id;
    } else {
      const [newAuth] = await db.query('INSERT INTO authors (name) VALUES (?)', [item.author]);
      authorId = newAuth.insertId;
    }

    const categoryId = categoryMap[item.department] || categoryMap.COMMON;

    await db.query(
      `INSERT INTO books (
        book_number, title, isbn, category_id, author_id, publisher_id,
        department, semester, subject, book_category, shelf_number, stock_status,
        edition, publication_year, call_number, total_copies, available_copies, description
      ) VALUES (?, ?, NULL, ?, ?, NULL, ?, ?, ?, ?, 'TBD', 'catalogue_only', NULL, NULL, ?, 0, 0, ?)`,
      [
        item.book_number,
        item.title,
        categoryId,
        authorId,
        item.department,
        item.semester,
        item.subject,
        item.book_category,
        item.book_number,
        item.description
      ]
    );
    inserted++;
  }

  console.log(`  [+] Diploma Catalogue sync complete: ${inserted} added, ${skipped} already present.`);
}

async function runMigration() {
  console.log('================================================================');
  console.log(' ITAHAR GOVERNMENT POLYTECHNIC — Presentation Migration Script');
  console.log('================================================================');
  await db.initDatabase();
  console.log(`[Migration] Active Database Adapter: ${db.getAdapter().toUpperCase()}`);

  await migrateBooksTable();
  await migrateEResourcesTable();
  await ensureManualIssueFormsTable();
  await seedDiplomaCatalogue();

  console.log('================================================================');
  console.log('[Migration] Completed successfully! All legitimate user data preserved.');
  console.log('================================================================');
}

if (require.main === module) {
  runMigration()
    .then(() => process.exit(0))
    .catch(err => {
      console.error('[Migration Error]', err);
      process.exit(1);
    });
}

module.exports = runMigration;
