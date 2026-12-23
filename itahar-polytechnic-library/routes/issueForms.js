const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { requireAuth, optionalAuth } = require('../middleware/auth');
const { requireRole } = require('../middleware/rbac');
const { logActivity } = require('../middleware/activityLogger');

function todayStr() {
  return new Date().toISOString().split('T')[0];
}

// POST /api/issue-forms (Record a completed manual Book Issue Form for Librarian verification)
// NOTE: Does NOT automatically issue any book or deduct stock.
router.post('/', optionalAuth, async (req, res) => {
  try {
    const {
      student_name,
      roll_number,
      department,
      semester,
      book_number,
      book_title,
      issue_date
    } = req.body;

    if (!student_name || !roll_number || !department || !semester || !book_number || !book_title) {
      return res.status(400).json({
        success: false,
        message: 'Student Name, Roll Number, Department, Semester, Book Number, and Book Title are all required.'
      });
    }

    const cleanBookNo = book_number.trim().toUpperCase();
    const cleanRoll = roll_number.trim().toUpperCase();
    const formDate = issue_date && /^\d{4}-\d{2}-\d{2}$/.test(issue_date) ? issue_date : todayStr();

    // Link book_id if matching catalogue entry exists
    let bookId = null;
    const [bookRows] = await db.query(
      'SELECT id FROM books WHERE UPPER(book_number) = ? LIMIT 1',
      [cleanBookNo]
    );
    if (bookRows.length > 0) {
      bookId = bookRows[0].id;
    }

    const userId = req.user ? req.user.id : null;

    const [result] = await db.query(
      `INSERT INTO manual_issue_forms (
        user_id, book_id, student_name, roll_number, department, semester,
        book_number, book_title, issue_date, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'submitted')`,
      [
        userId,
        bookId,
        student_name.trim(),
        cleanRoll,
        department.trim(),
        semester.trim(),
        cleanBookNo,
        book_title.trim(),
        formDate
      ]
    );

    await logActivity(
      userId,
      'MANUAL_FORM_SUBMIT',
      'MANUAL_ISSUE_FORM',
      result.insertId,
      `Book Issue Form #${result.insertId} submitted by ${student_name.trim()} (${cleanRoll}) for ${cleanBookNo} — awaiting manual Librarian verification`,
      req
    );

    return res.status(201).json({
      success: true,
      message: 'Book Issue Form recorded! Please print the form and submit the signed copy to the Librarian for manual verification and physical book issue.',
      formId: result.insertId,
      status: 'submitted'
    });
  } catch (err) {
    console.error('[Manual Issue Form Submit Error]', err);
    return res.status(500).json({ success: false, message: 'Failed to save Book Issue Form: ' + err.message });
  }
});

// GET /api/issue-forms/my (Student views their own submitted Book Issue Forms)
router.get('/my', requireAuth, async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT f.*, b.stock_status, b.available_copies, b.total_copies, b.shelf_number,
              u.name AS processed_by_name
       FROM manual_issue_forms f
       LEFT JOIN books b ON f.book_id = b.id
       LEFT JOIN users u ON f.processed_by = u.id
       WHERE f.user_id = ? OR (UPPER(f.roll_number) = UPPER(?) AND ? IS NOT NULL)
       ORDER BY f.id DESC`,
      [req.user.id, req.user.student_id || '', req.user.student_id || null]
    );
    return res.json({ success: true, forms: rows });
  } catch (err) {
    console.error('[My Issue Forms Error]', err);
    return res.status(500).json({ success: false, message: 'Failed to load your Book Issue Forms.' });
  }
});

// GET /api/issue-forms (Librarian / Admin views all manual Book Issue Forms)
router.get('/', requireAuth, requireRole('librarian', 'admin'), async (req, res) => {
  try {
    const { status, search } = req.query;

    let sql = `
      SELECT f.*, b.stock_status, b.available_copies, b.total_copies, b.shelf_number,
             u.name AS processed_by_name
      FROM manual_issue_forms f
      LEFT JOIN books b ON f.book_id = b.id
      LEFT JOIN users u ON f.processed_by = u.id
      WHERE 1=1
    `;
    const params = [];

    if (status && status !== 'all') {
      sql += ' AND f.status = ?';
      params.push(status);
    }

    if (search && search.trim() !== '') {
      const term = `%${search.trim().toLowerCase()}%`;
      sql += ` AND (
        LOWER(f.student_name) LIKE ?
        OR LOWER(f.roll_number) LIKE ?
        OR LOWER(f.book_number) LIKE ?
        OR LOWER(f.book_title) LIKE ?
      )`;
      params.push(term, term, term, term);
    }

    sql += ' ORDER BY f.id DESC LIMIT 200';

    const [rows] = await db.query(sql, params);
    return res.json({ success: true, count: rows.length, forms: rows });
  } catch (err) {
    console.error('[List Issue Forms Error]', err);
    return res.status(500).json({ success: false, message: 'Failed to retrieve manual issue forms.' });
  }
});

// PUT /api/issue-forms/:id/status (Librarian / Admin manually records issue, return, or rejection)
router.put('/:id/status', requireAuth, requireRole('librarian', 'admin'), async (req, res) => {
  try {
    const formId = parseInt(req.params.id, 10);
    const { status, librarian_remarks, return_date } = req.body;

    const validStatuses = ['submitted', 'issued', 'returned', 'rejected'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status value.' });
    }

    const [rows] = await db.query('SELECT * FROM manual_issue_forms WHERE id = ?', [formId]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Book Issue Form record not found.' });
    }
    const form = rows[0];
    const prevStatus = form.status;

    // Update book availability strictly under Librarian's manual action when physical stock is verified
    if (form.book_id && prevStatus !== status) {
      const [bookRows] = await db.query('SELECT id, stock_status, total_copies, available_copies FROM books WHERE id = ?', [form.book_id]);
      if (bookRows.length > 0) {
        const book = bookRows[0];
        if (status === 'issued' && prevStatus !== 'issued' && book.stock_status === 'verified') {
          if (book.available_copies <= 0) {
            return res.status(400).json({
              success: false,
              message: `No verified physical copies of "${form.book_title}" (${form.book_number}) are currently available on shelf.`
            });
          }
          await db.query(
            'UPDATE books SET available_copies = CASE WHEN available_copies > 0 THEN available_copies - 1 ELSE 0 END WHERE id = ?',
            [book.id]
          );
        } else if (status === 'returned' && prevStatus === 'issued' && book.stock_status === 'verified') {
          await db.query(
            'UPDATE books SET available_copies = CASE WHEN available_copies < total_copies THEN available_copies + 1 ELSE total_copies END WHERE id = ?',
            [book.id]
          );
        }
      }
    }

    const nextReturnDate = status === 'returned' ? (return_date || todayStr()) : form.return_date;
    await db.query(
      `UPDATE manual_issue_forms
       SET status = ?, librarian_remarks = ?, processed_by = ?, return_date = ?
       WHERE id = ?`,
      [status, librarian_remarks ? librarian_remarks.trim() : form.librarian_remarks, req.user.id, nextReturnDate, formId]
    );

    if (form.user_id) {
      await db.query(
        `INSERT INTO notifications (user_id, title, message, type, is_read, action_url)
         VALUES (?, ?, ?, ?, 0, '#tab-student')`,
        [
          form.user_id,
          `Manual Book Issue Form ${status.toUpperCase()}`,
          `Your Book Issue Form (#${formId}) for "${form.book_title}" (${form.book_number}) was marked as ${status.toUpperCase()} by the Librarian.${librarian_remarks ? ' Remarks: ' + librarian_remarks : ''}`,
          status === 'issued' || status === 'returned' ? 'success' : 'info'
        ]
      );
    }

    await logActivity(
      req.user.id,
      'MANUAL_FORM_UPDATE',
      'MANUAL_ISSUE_FORM',
      formId,
      `Manually updated Issue Form #${formId} (${form.book_number}, ${form.roll_number}) from ${prevStatus} to ${status}`,
      req
    );

    return res.json({
      success: true,
      message: `Book Issue Form #${formId} manually updated to "${status}".`
    });
  } catch (err) {
    console.error('[Manual Issue Form Update Error]', err);
    return res.status(500).json({ success: false, message: 'Failed to update issue form status: ' + err.message });
  }
});

// DELETE /api/issue-forms/:id (Admin / Librarian)
router.delete('/:id', requireAuth, requireRole('librarian', 'admin'), async (req, res) => {
  try {
    const formId = parseInt(req.params.id, 10);
    await db.query('DELETE FROM manual_issue_forms WHERE id = ?', [formId]);
    await logActivity(req.user.id, 'MANUAL_FORM_DELETE', 'MANUAL_ISSUE_FORM', formId, `Deleted manual issue form #${formId}`, req);
    return res.json({ success: true, message: 'Manual issue form record deleted.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
