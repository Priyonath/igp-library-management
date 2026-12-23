const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { requireAuth, optionalAuth } = require('../middleware/auth');
const { requireRole } = require('../middleware/rbac');
const { logActivity } = require('../middleware/activityLogger');

const DEPT_NAME_MAP = {
  CST: 'Computer Science & Technology',
  EE: 'Electrical Engineering',
  ETCE: 'Electronics & Telecommunication',
  COMMON: 'Common Engineering'
};

function normalizeDeptCode(input) {
  if (!input) return null;
  const v = String(input).trim();
  const upper = v.toUpperCase();
  if (['CST', 'EE', 'ETCE', 'COMMON'].includes(upper)) return upper;
  if (/computer science/i.test(v)) return 'CST';
  if (/electrical/i.test(v)) return 'EE';
  if (/electronics/i.test(v)) return 'ETCE';
  if (/common|math|physics|chemistry|humanities|engineering science/i.test(v)) return 'COMMON';
  return upper;
}

// GET /api/books (Search and filter books)
router.get('/', optionalAuth, async (req, res) => {
  try {
    const { search, category, department, semester, book_category, stock_status, status, limit, offset } = req.query;

    let sql = `
      SELECT b.id, b.book_number, b.title, b.isbn, b.department, b.semester, b.subject,
             b.book_category, b.shelf_number, b.stock_status, b.edition, b.publication_year,
             b.call_number, b.total_copies, b.available_copies, b.description, b.cover_url,
             c.name AS category_name, c.code AS category_code,
             a.name AS author_name,
             p.name AS publisher_name
      FROM books b
      JOIN categories c ON b.category_id = c.id
      JOIN authors a ON b.author_id = a.id
      LEFT JOIN publishers p ON b.publisher_id = p.id
      WHERE 1=1
    `;
    const params = [];

    if (search && search.trim() !== '') {
      const term = `%${search.trim().toLowerCase()}%`;
      sql += ` AND (
        LOWER(b.title) LIKE ?
        OR LOWER(COALESCE(b.book_number, '')) LIKE ?
        OR LOWER(COALESCE(b.isbn, '')) LIKE ?
        OR LOWER(a.name) LIKE ?
        OR LOWER(c.name) LIKE ?
        OR LOWER(COALESCE(b.subject, '')) LIKE ?
        OR LOWER(COALESCE(b.department, '')) LIKE ?
      )`;
      params.push(term, term, term, term, term, term, term);
    }

    const deptFilter = department && department !== 'all' ? department : (category && category !== 'all' ? category : null);
    if (deptFilter) {
      const normCode = normalizeDeptCode(deptFilter);
      sql += ` AND (c.name = ? OR c.code = ? OR b.department = ? OR b.department = ?)`;
      params.push(deptFilter, deptFilter, deptFilter, normCode || deptFilter);
    }

    if (semester && semester !== 'all') {
      sql += ` AND b.semester = ?`;
      params.push(semester);
    }

    if (book_category && book_category !== 'all') {
      sql += ` AND b.book_category = ?`;
      params.push(book_category);
    }

    if (stock_status && stock_status !== 'all') {
      sql += ` AND b.stock_status = ?`;
      params.push(stock_status);
    }

    if (status === 'available') {
      sql += ` AND b.available_copies > 0`;
    } else if (status === 'issued') {
      sql += ` AND b.stock_status = 'verified' AND b.available_copies < b.total_copies`;
    } else if (status === 'catalogue_only') {
      sql += ` AND b.stock_status = 'catalogue_only'`;
    } else if (status === 'verified') {
      sql += ` AND b.stock_status = 'verified'`;
    }

    sql += ` ORDER BY COALESCE(b.department, 'ZZZ') ASC, COALESCE(b.semester, 'ZZZ') ASC, COALESCE(b.book_number, '') ASC, b.id DESC`;

    const maxLimit = Math.min(500, Math.max(1, parseInt(limit || '200', 10)));
    const startOffset = Math.max(0, parseInt(offset || '0', 10));
    sql += ` LIMIT ${maxLimit} OFFSET ${startOffset}`;

    const [books] = await db.query(sql, params);

    // Get active loans preview if any
    const [activeLoans] = await db.query(
      `SELECT l.book_id, l.due_date, u.name AS student_name, u.student_id
       FROM loans l
       JOIN users u ON l.user_id = u.id
       WHERE l.status IN ('active', 'overdue')`
    );

    const loansMap = {};
    activeLoans.forEach(loan => {
      if (!loansMap[loan.book_id]) loansMap[loan.book_id] = [];
      loansMap[loan.book_id].push(loan);
    });

    const enriched = books.map(book => ({
      ...book,
      status: book.stock_status === 'verified'
        ? (book.available_copies > 0 ? 'Available' : 'All Copies Issued')
        : 'Catalogue Record',
      active_loans: loansMap[book.id] || []
    }));

    return res.json({
      success: true,
      count: enriched.length,
      books: enriched
    });
  } catch (err) {
    console.error('[Books List Error]', err);
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve books.'
    });
  }
});

// GET /api/books/by-number/:bookNumber (Quick lookup by unique Book Number)
router.get('/by-number/:bookNumber', optionalAuth, async (req, res) => {
  try {
    const bn = req.params.bookNumber.trim().toUpperCase();
    const [rows] = await db.query(
      `SELECT b.*, c.name AS category_name, c.code AS category_code,
              a.name AS author_name, p.name AS publisher_name
       FROM books b
       JOIN categories c ON b.category_id = c.id
       JOIN authors a ON b.author_id = a.id
       LEFT JOIN publishers p ON b.publisher_id = p.id
       WHERE UPPER(b.book_number) = ?`,
      [bn]
    );
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: `No book found with Book Number "${bn}".` });
    }
    return res.json({ success: true, book: rows[0] });
  } catch (err) {
    console.error('[Book Lookup Error]', err);
    return res.status(500).json({ success: false, message: 'Failed to look up book number.' });
  }
});

// GET /api/books/stats/summary (Real public catalogue counts — no fake numbers)
router.get('/stats/summary', async (req, res) => {
  try {
    const [bStats] = await db.query(
      `SELECT COUNT(*) AS total_books,
              COALESCE(SUM(CASE WHEN stock_status = 'verified' THEN 1 ELSE 0 END), 0) AS verified_titles,
              COALESCE(SUM(CASE WHEN stock_status = 'catalogue_only' THEN 1 ELSE 0 END), 0) AS catalogue_only_titles,
              COALESCE(SUM(total_copies), 0) AS total_copies,
              COALESCE(SUM(available_copies), 0) AS available_copies
       FROM books`
    );
    const [uStats] = await db.query(
      `SELECT COUNT(*) AS active_students FROM users u JOIN roles r ON u.role_id = r.id WHERE r.name = 'student' AND u.status = 'active'`
    );
    const [lStats] = await db.query(
      `SELECT COUNT(*) AS active_loans FROM loans WHERE status IN ('active', 'overdue')`
    );
    return res.json({
      success: true,
      stats: {
        totalBooks: bStats[0].total_books,
        verifiedTitles: bStats[0].verified_titles,
        catalogueOnlyTitles: bStats[0].catalogue_only_titles,
        totalCopies: bStats[0].total_copies,
        availableCopies: bStats[0].available_copies,
        activeLoans: lStats[0].active_loans,
        activeStudents: uStats[0].active_students,
        databaseAdapter: db.getAdapter().toUpperCase()
      }
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/books/:id (Book details with copy details)
router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const bookId = parseInt(req.params.id, 10);

    const [books] = await db.query(
      `SELECT b.*, c.name AS category_name, c.code AS category_code,
              a.name AS author_name, a.biography AS author_bio,
              p.name AS publisher_name, p.address AS publisher_address
       FROM books b
       JOIN categories c ON b.category_id = c.id
       JOIN authors a ON b.author_id = a.id
       LEFT JOIN publishers p ON b.publisher_id = p.id
       WHERE b.id = ?`,
      [bookId]
    );

    if (books.length === 0) {
      return res.status(404).json({ success: false, message: 'Book not found' });
    }

    const book = books[0];

    // Fetch physical copies if any
    const [copies] = await db.query(
      `SELECT c.id, c.barcode, c.copy_number, c.status, c.shelf_location, c.condition_status
       FROM book_copies c
       WHERE c.book_id = ?
       ORDER BY c.copy_number ASC`,
      [bookId]
    );

    return res.json({
      success: true,
      book: {
        ...book,
        status: book.stock_status === 'verified'
          ? (book.available_copies > 0 ? 'Available' : 'All Copies Issued')
          : 'Catalogue Record',
        copies
      }
    });
  } catch (err) {
    console.error('[Book Detail Error]', err);
    return res.status(500).json({ success: false, message: 'Failed to retrieve book details.' });
  }
});

async function resolveAuthorId(authorName) {
  const clean = authorName.trim();
  const [existing] = await db.query('SELECT id FROM authors WHERE LOWER(name) = ?', [clean.toLowerCase()]);
  if (existing.length > 0) return existing[0].id;
  const [created] = await db.query('INSERT INTO authors (name) VALUES (?)', [clean]);
  return created.insertId;
}

async function resolveCategoryId(categoryNameOrCode) {
  const clean = categoryNameOrCode.trim();
  const code = normalizeDeptCode(clean);
  const fullName = DEPT_NAME_MAP[code] || clean;
  const [existing] = await db.query(
    'SELECT id FROM categories WHERE name = ? OR code = ? OR name = ?',
    [clean, code || clean, fullName]
  );
  if (existing.length > 0) return existing[0].id;
  const newCode = (code || clean.substring(0, 4)).toUpperCase();
  const [created] = await db.query('INSERT INTO categories (name, code) VALUES (?, ?)', [fullName, newCode]);
  return created.insertId;
}

async function resolvePublisherId(publisherName) {
  if (!publisherName || publisherName.trim() === '') return null;
  const clean = publisherName.trim();
  const [existing] = await db.query('SELECT id FROM publishers WHERE LOWER(name) = ?', [clean.toLowerCase()]);
  if (existing.length > 0) return existing[0].id;
  const [created] = await db.query('INSERT INTO publishers (name) VALUES (?)', [clean]);
  return created.insertId;
}

// POST /api/books (Add book - Librarian/Admin)
router.post('/', requireAuth, requireRole('librarian', 'admin'), async (req, res) => {
  try {
    const {
      book_number,
      title,
      isbn,
      author_name,
      category_name,
      department,
      semester,
      subject,
      book_category,
      publisher_name,
      edition,
      publication_year,
      call_number,
      total_copies,
      available_copies,
      shelf_location,
      shelf_number,
      stock_status,
      description,
      cover_url
    } = req.body;

    if (!title || !author_name || (!category_name && !department)) {
      return res.status(400).json({
        success: false,
        message: 'Book Title, Author Name, and Department/Category are required.'
      });
    }

    const cleanIsbn = isbn && isbn.trim() !== '' ? isbn.trim() : null;
    if (cleanIsbn) {
      const [existingIsbn] = await db.query('SELECT id FROM books WHERE isbn = ?', [cleanIsbn]);
      if (existingIsbn.length > 0) {
        return res.status(409).json({
          success: false,
          message: `A book with ISBN ${cleanIsbn} already exists in the catalog.`
        });
      }
    }

    const deptCode = normalizeDeptCode(department || category_name) || 'COMMON';
    const cleanBookNumber = book_number && book_number.trim() !== ''
      ? book_number.trim().toUpperCase()
      : `IGP-${deptCode}-${Date.now().toString().slice(-5)}`;

    const [dupNum] = await db.query('SELECT id FROM books WHERE UPPER(book_number) = ?', [cleanBookNumber]);
    if (dupNum.length > 0) {
      return res.status(409).json({
        success: false,
        message: `Book Number "${cleanBookNumber}" already exists. Every book must have a unique Book Number.`
      });
    }

    const authorId = await resolveAuthorId(author_name);
    const categoryId = await resolveCategoryId(category_name || DEPT_NAME_MAP[deptCode] || department);
    const publisherId = await resolvePublisherId(publisher_name);

    const parsedTotal = total_copies !== undefined && total_copies !== '' ? Math.max(0, parseInt(total_copies, 10) || 0) : 0;
    const parsedAvail = available_copies !== undefined && available_copies !== ''
      ? Math.min(parsedTotal, Math.max(0, parseInt(available_copies, 10) || 0))
      : parsedTotal;
    const finalStockStatus = stock_status || (parsedTotal > 0 ? 'verified' : 'catalogue_only');
    const finalShelf = (shelf_number || shelf_location || '').trim() || 'TBD';

    const [result] = await db.query(
      `INSERT INTO books (
        book_number, title, isbn, category_id, author_id, publisher_id,
        department, semester, subject, book_category, shelf_number, stock_status,
        edition, publication_year, call_number, total_copies, available_copies, description, cover_url
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        cleanBookNumber,
        title.trim(),
        cleanIsbn,
        categoryId,
        authorId,
        publisherId,
        deptCode,
        semester ? semester.trim() : null,
        subject ? subject.trim() : null,
        book_category ? book_category.trim() : 'Textbooks',
        finalShelf,
        finalStockStatus,
        edition ? edition.trim() : null,
        publication_year ? parseInt(publication_year, 10) : null,
        call_number ? call_number.trim() : cleanBookNumber,
        parsedTotal,
        parsedAvail,
        description ? description.trim() : '',
        cover_url && cover_url.trim() !== '' ? cover_url.trim() : null
      ]
    );

    const bookId = result.insertId;

    // Auto-generate physical copy records ONLY when verified physical stock > 0
    if (finalStockStatus === 'verified' && parsedTotal > 0) {
      for (let i = 1; i <= parsedTotal; i++) {
        const barcode = `${cleanBookNumber}-C${String(i).padStart(2, '0')}`;
        const copyStatus = i <= parsedAvail ? 'available' : 'issued';
        await db.query(
          `INSERT INTO book_copies (book_id, barcode, copy_number, status, shelf_location, condition_status)
           VALUES (?, ?, ?, ?, ?, 'Good')`,
          [bookId, barcode, i, copyStatus, finalShelf]
        );
      }
    }

    await logActivity(req.user.id, 'ADD_BOOK', 'BOOK', bookId, `Added book ${cleanBookNumber}: ${title} (${finalStockStatus}, ${parsedTotal} copies)`, req);

    return res.status(201).json({
      success: true,
      message: `Book "${title}" (${cleanBookNumber}) added successfully!`,
      bookId,
      book_number: cleanBookNumber
    });
  } catch (err) {
    console.error('[Add Book Error]', err);
    return res.status(500).json({ success: false, message: 'Failed to add book: ' + err.message });
  }
});

// PUT /api/books/:id (Update book metadata, stock & availability - Librarian/Admin)
router.put('/:id', requireAuth, requireRole('librarian', 'admin'), async (req, res) => {
  try {
    const bookId = parseInt(req.params.id, 10);
    const {
      book_number,
      title,
      isbn,
      author_name,
      category_name,
      publisher_name,
      department,
      semester,
      subject,
      book_category,
      shelf_number,
      shelf_location,
      stock_status,
      total_copies,
      available_copies,
      edition,
      publication_year,
      call_number,
      description,
      cover_url
    } = req.body;

    const [existingRows] = await db.query('SELECT * FROM books WHERE id = ?', [bookId]);
    if (existingRows.length === 0) {
      return res.status(404).json({ success: false, message: 'Book not found' });
    }
    const current = existingRows[0];

    const nextBookNumber = book_number !== undefined && book_number.trim() !== ''
      ? book_number.trim().toUpperCase()
      : current.book_number;
    if (nextBookNumber && nextBookNumber !== current.book_number) {
      const [dup] = await db.query('SELECT id FROM books WHERE UPPER(book_number) = ? AND id != ?', [nextBookNumber, bookId]);
      if (dup.length > 0) {
        return res.status(409).json({ success: false, message: `Book Number "${nextBookNumber}" is already used by another book.` });
      }
    }

    const nextIsbn = isbn !== undefined ? (isbn.trim() === '' ? null : isbn.trim()) : current.isbn;
    if (nextIsbn && nextIsbn !== current.isbn) {
      const [dupIsbn] = await db.query('SELECT id FROM books WHERE isbn = ? AND id != ?', [nextIsbn, bookId]);
      if (dupIsbn.length > 0) {
        return res.status(409).json({ success: false, message: `ISBN "${nextIsbn}" is already assigned to another book.` });
      }
    }

    const nextAuthorId = author_name && author_name.trim() !== '' ? await resolveAuthorId(author_name) : current.author_id;
    const nextDept = department !== undefined ? normalizeDeptCode(department) : current.department;
    const nextCatId = category_name && category_name.trim() !== ''
      ? await resolveCategoryId(category_name)
      : (department ? await resolveCategoryId(DEPT_NAME_MAP[nextDept] || department) : current.category_id);
    const nextPublisherId = publisher_name !== undefined
      ? (publisher_name.trim() === '' ? null : await resolvePublisherId(publisher_name))
      : current.publisher_id;

    const nextTotal = total_copies !== undefined && total_copies !== '' ? Math.max(0, parseInt(total_copies, 10) || 0) : current.total_copies;
    const nextAvail = available_copies !== undefined && available_copies !== ''
      ? Math.min(nextTotal, Math.max(0, parseInt(available_copies, 10) || 0))
      : Math.min(nextTotal, current.available_copies);
    const nextStockStatus = stock_status !== undefined && stock_status !== ''
      ? stock_status
      : (nextTotal > 0 ? 'verified' : 'catalogue_only');
    const nextShelf = (shelf_number !== undefined ? shelf_number : shelf_location !== undefined ? shelf_location : current.shelf_number);

    await db.query(
      `UPDATE books
       SET book_number = ?, title = ?, isbn = ?, category_id = ?, author_id = ?, publisher_id = ?,
           department = ?, semester = ?, subject = ?, book_category = ?, shelf_number = ?, stock_status = ?,
           edition = ?, publication_year = ?, call_number = ?, total_copies = ?, available_copies = ?,
           description = ?, cover_url = ?
       WHERE id = ?`,
      [
        nextBookNumber,
        title !== undefined && title.trim() !== '' ? title.trim() : current.title,
        nextIsbn,
        nextCatId,
        nextAuthorId,
        nextPublisherId,
        nextDept,
        semester !== undefined ? (semester.trim() || null) : current.semester,
        subject !== undefined ? (subject.trim() || null) : current.subject,
        book_category !== undefined ? (book_category.trim() || null) : current.book_category,
        nextShelf !== undefined ? (String(nextShelf).trim() || 'TBD') : 'TBD',
        nextStockStatus,
        edition !== undefined ? (edition.trim() || null) : current.edition,
        publication_year !== undefined ? (publication_year ? parseInt(publication_year, 10) : null) : current.publication_year,
        call_number !== undefined ? (call_number.trim() || null) : current.call_number,
        nextTotal,
        nextAvail,
        description !== undefined ? description.trim() : current.description,
        cover_url !== undefined ? (cover_url.trim() || null) : current.cover_url,
        bookId
      ]
    );

    await logActivity(req.user.id, 'UPDATE_BOOK', 'BOOK', bookId, `Updated book ${nextBookNumber || bookId} (stock: ${nextAvail}/${nextTotal}, ${nextStockStatus})`, req);

    return res.json({ success: true, message: 'Book details and stock updated successfully.' });
  } catch (err) {
    console.error('[Update Book Error]', err);
    return res.status(500).json({ success: false, message: 'Failed to update book: ' + err.message });
  }
});

// DELETE /api/books/:id (Delete book - Librarian/Admin)
router.delete('/:id', requireAuth, requireRole('librarian', 'admin'), async (req, res) => {
  try {
    const bookId = parseInt(req.params.id, 10);

    const [activeLoans] = await db.query(
      `SELECT count(*) as count FROM loans WHERE book_id = ? AND status IN ('active', 'overdue')`,
      [bookId]
    );

    if (activeLoans[0].count > 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete book: Copies of this book are currently issued to students. Return all copies first.'
      });
    }

    await db.query('DELETE FROM book_copies WHERE book_id = ?', [bookId]);
    await db.query('DELETE FROM reservations WHERE book_id = ?', [bookId]);
    await db.query('DELETE FROM books WHERE id = ?', [bookId]);

    await logActivity(req.user.id, 'DELETE_BOOK', 'BOOK', bookId, `Deleted book ID ${bookId}`, req);

    return res.json({ success: true, message: 'Book removed from library catalog.' });
  } catch (err) {
    console.error('[Delete Book Error]', err);
    return res.status(500).json({ success: false, message: 'Failed to delete book: ' + err.message });
  }
});

module.exports = router;
