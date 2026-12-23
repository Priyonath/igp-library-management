const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const db = require('../config/db');
const { requireAuth } = require('../middleware/auth');
const { requireRole } = require('../middleware/rbac');
const { logActivity } = require('../middleware/activityLogger');

const UPLOADS_DIR = path.join(__dirname, '..', 'uploads', 'eresources');
const MAX_PDF_BYTES = 15 * 1024 * 1024; // 15 MB

const VALID_RESOURCE_TYPES = {
  syllabus: 'Syllabus & Curriculum',
  question_papers: 'Previous Year Question Papers',
  lab_manuals: 'Lab Manuals',
  ebooks: 'E-Books & Study Materials',
  project_reports: 'Project Reports',
  reference_materials: 'Reference Materials'
};

function ensureUploadsDir() {
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
}

function sanitizeFileName(name) {
  return String(name || 'document.pdf')
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/_{2,}/g, '_')
    .slice(0, 120);
}

function savePdfFromBase64(originalName, base64Data) {
  if (!base64Data) return null;
  ensureUploadsDir();

  const raw = String(base64Data).includes(',')
    ? String(base64Data).split(',')[1]
    : String(base64Data);
  const buffer = Buffer.from(raw, 'base64');

  if (buffer.length === 0) {
    throw new Error('Uploaded PDF file is empty.');
  }
  if (buffer.length > MAX_PDF_BYTES) {
    throw new Error('PDF file exceeds the maximum allowed size of 15 MB.');
  }
  // Verify %PDF- magic bytes
  if (buffer.slice(0, 5).toString('ascii') !== '%PDF-') {
    throw new Error('Invalid file format. Only valid PDF documents (.pdf) are allowed.');
  }

  let safeOriginal = sanitizeFileName(originalName || 'resource.pdf');
  if (!safeOriginal.toLowerCase().endsWith('.pdf')) {
    safeOriginal += '.pdf';
  }

  const storedName = `${Date.now()}_${crypto.randomBytes(6).toString('hex')}_${safeOriginal}`;
  const fullPath = path.join(UPLOADS_DIR, storedName);
  fs.writeFileSync(fullPath, buffer);

  return {
    file_path: storedName,
    file_name: safeOriginal,
    file_size: buffer.length
  };
}

function removeStoredFile(storedName) {
  if (!storedName) return;
  try {
    const resolved = path.resolve(UPLOADS_DIR, path.basename(storedName));
    if (resolved.startsWith(path.resolve(UPLOADS_DIR)) && fs.existsSync(resolved)) {
      fs.unlinkSync(resolved);
    }
  } catch (e) {
    console.warn('[E-Resource File Cleanup Warning]', e.message);
  }
}

async function resolveCategoryId(departmentOrCategory) {
  const clean = String(departmentOrCategory || 'COMMON').trim();
  const [cats] = await db.query(
    'SELECT id FROM categories WHERE UPPER(code) = UPPER(?) OR LOWER(name) = LOWER(?) LIMIT 1',
    [clean, clean]
  );
  if (cats.length > 0) return cats[0].id;
  const [fallback] = await db.query('SELECT id FROM categories ORDER BY id ASC LIMIT 1');
  return fallback.length > 0 ? fallback[0].id : 1;
}

// GET /api/eresources/categories (The 6 official categories + live resource counts)
router.get('/categories', async (req, res) => {
  try {
    const [counts] = await db.query(
      'SELECT resource_type, COUNT(*) AS cnt FROM e_resources GROUP BY resource_type'
    );
    const map = {};
    counts.forEach(c => { map[c.resource_type] = c.cnt; });

    const categories = Object.entries(VALID_RESOURCE_TYPES).map(([code, label]) => ({
      code,
      label,
      count: map[code] || 0
    }));
    return res.json({ success: true, categories });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/eresources
router.get('/', async (req, res) => {
  try {
    const { category, department, semester, type, search } = req.query;

    let sql = `
      SELECT e.*, c.name AS category_name, c.code AS category_code, u.name AS uploaded_by_name
      FROM e_resources e
      LEFT JOIN categories c ON e.category_id = c.id
      LEFT JOIN users u ON e.uploaded_by = u.id
      WHERE 1=1
    `;
    const params = [];

    const deptFilter = department && department !== 'all' ? department : (category && category !== 'all' ? category : null);
    if (deptFilter) {
      sql += ' AND (UPPER(COALESCE(e.department, \'\')) = UPPER(?) OR c.name = ? OR c.code = ?)';
      params.push(deptFilter, deptFilter, deptFilter);
    }

    if (semester && semester !== 'all') {
      sql += ' AND e.semester = ?';
      params.push(semester);
    }

    if (type && type !== 'all') {
      sql += ' AND e.resource_type = ?';
      params.push(type);
    }

    if (search && search.trim() !== '') {
      const term = `%${search.trim().toLowerCase()}%`;
      sql += ' AND (LOWER(e.title) LIKE ? OR LOWER(COALESCE(e.subject, \'\')) LIKE ? OR LOWER(COALESCE(e.author, \'\')) LIKE ? OR LOWER(COALESCE(e.description, \'\')) LIKE ?)';
      params.push(term, term, term, term);
    }

    sql += ' ORDER BY e.id DESC';

    const [rows] = await db.query(sql, params);

    const enriched = rows.map(r => {
      let hasPdf = false;
      if (r.file_path) {
        const resolved = path.resolve(UPLOADS_DIR, path.basename(r.file_path));
        hasPdf = resolved.startsWith(path.resolve(UPLOADS_DIR)) && fs.existsSync(resolved);
      }
      return {
        ...r,
        type_label: VALID_RESOURCE_TYPES[r.resource_type] || r.resource_type,
        has_pdf: hasPdf,
        download_url: hasPdf ? `/api/eresources/${r.id}/download` : null
      };
    });

    return res.json({ success: true, count: enriched.length, resources: enriched });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/eresources/:id/download (Stream genuine uploaded PDF only)
router.get('/:id/download', async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const [rows] = await db.query('SELECT id, title, file_path, file_name FROM e_resources WHERE id = ?', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Resource not found.' });
    }
    const r = rows[0];
    if (!r.file_path) {
      return res.status(404).json({ success: false, message: 'No PDF document has been uploaded for this resource yet.' });
    }

    const resolved = path.resolve(UPLOADS_DIR, path.basename(r.file_path));
    if (!resolved.startsWith(path.resolve(UPLOADS_DIR)) || !fs.existsSync(resolved)) {
      return res.status(404).json({ success: false, message: 'Uploaded PDF file could not be found on the server.' });
    }

    const downloadName = sanitizeFileName(r.file_name || `${r.title}.pdf`);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${downloadName}"`);
    return fs.createReadStream(resolved).pipe(res);
  } catch (err) {
    console.error('[E-Resource Download Error]', err);
    return res.status(500).json({ success: false, message: 'Failed to download PDF.' });
  }
});

// POST /api/eresources (Add with optional PDF upload - Admin/Librarian)
router.post('/', requireAuth, requireRole('librarian', 'admin'), async (req, res) => {
  try {
    const {
      title,
      resource_type,
      department,
      semester,
      subject,
      author,
      external_url,
      description,
      pdf_base64,
      pdf_filename
    } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ success: false, message: 'Resource title is required.' });
    }

    const rType = resource_type && VALID_RESOURCE_TYPES[resource_type] ? resource_type : 'ebooks';
    const dept = department && department.trim() !== '' ? department.trim().toUpperCase() : 'ALL';
    const sem = semester && semester.trim() !== '' ? semester.trim() : 'All';
    const cleanUrl = external_url && external_url.trim() !== '' ? external_url.trim() : null;

    if (cleanUrl && !/^https?:\/\//i.test(cleanUrl)) {
      return res.status(400).json({ success: false, message: 'External link must start with http:// or https://' });
    }

    let fileInfo = null;
    if (pdf_base64) {
      fileInfo = savePdfFromBase64(pdf_filename, pdf_base64);
    }

    const catId = await resolveCategoryId(dept === 'ALL' ? 'COMMON' : dept);

    const [result] = await db.query(
      `INSERT INTO e_resources (
        title, resource_type, category_id, department, semester, subject,
        author, external_url, file_path, file_name, file_size, description, uploaded_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        title.trim(),
        rType,
        catId,
        dept,
        sem,
        subject ? subject.trim() : null,
        author ? author.trim() : null,
        cleanUrl,
        fileInfo ? fileInfo.file_path : null,
        fileInfo ? fileInfo.file_name : null,
        fileInfo ? fileInfo.file_size : null,
        description ? description.trim() : null,
        req.user.id
      ]
    );

    await logActivity(
      req.user.id,
      'ADD_ERESOURCE',
      'E_RESOURCE',
      result.insertId,
      `Added E-Resource (${VALID_RESOURCE_TYPES[rType]}): ${title.trim()}${fileInfo ? ' [PDF uploaded]' : ''}`,
      req
    );

    return res.status(201).json({
      success: true,
      message: fileInfo
        ? 'E-Resource and PDF uploaded successfully!'
        : 'E-Resource added (no PDF attached yet — you can upload one anytime via Edit).',
      id: result.insertId
    });
  } catch (err) {
    console.error('[Add E-Resource Error]', err);
    return res.status(400).json({ success: false, message: err.message });
  }
});

// PUT /api/eresources/:id (Edit details / replace PDF - Admin/Librarian)
router.put('/:id', requireAuth, requireRole('librarian', 'admin'), async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const [existingRows] = await db.query('SELECT * FROM e_resources WHERE id = ?', [id]);
    if (existingRows.length === 0) {
      return res.status(404).json({ success: false, message: 'Resource not found.' });
    }
    const curr = existingRows[0];

    const {
      title,
      resource_type,
      department,
      semester,
      subject,
      author,
      external_url,
      description,
      pdf_base64,
      pdf_filename,
      remove_pdf
    } = req.body;

    const nextType = resource_type && VALID_RESOURCE_TYPES[resource_type] ? resource_type : curr.resource_type;
    const nextDept = department !== undefined ? (department.trim().toUpperCase() || 'ALL') : curr.department;
    const nextSem = semester !== undefined ? (semester.trim() || 'All') : curr.semester;
    const nextUrl = external_url !== undefined ? (external_url.trim() || null) : curr.external_url;
    if (nextUrl && !/^https?:\/\//i.test(nextUrl)) {
      return res.status(400).json({ success: false, message: 'External link must start with http:// or https://' });
    }

    let nextFilePath = curr.file_path;
    let nextFileName = curr.file_name;
    let nextFileSize = curr.file_size;

    if (pdf_base64) {
      const saved = savePdfFromBase64(pdf_filename, pdf_base64);
      removeStoredFile(curr.file_path);
      nextFilePath = saved.file_path;
      nextFileName = saved.file_name;
      nextFileSize = saved.file_size;
    } else if (remove_pdf) {
      removeStoredFile(curr.file_path);
      nextFilePath = null;
      nextFileName = null;
      nextFileSize = null;
    }

    const nextCatId = await resolveCategoryId(nextDept === 'ALL' ? 'COMMON' : nextDept);

    await db.query(
      `UPDATE e_resources
       SET title = ?, resource_type = ?, category_id = ?, department = ?, semester = ?,
           subject = ?, author = ?, external_url = ?, file_path = ?, file_name = ?,
           file_size = ?, description = ?
       WHERE id = ?`,
      [
        title !== undefined && title.trim() !== '' ? title.trim() : curr.title,
        nextType,
        nextCatId,
        nextDept,
        nextSem,
        subject !== undefined ? (subject.trim() || null) : curr.subject,
        author !== undefined ? (author.trim() || null) : curr.author,
        nextUrl,
        nextFilePath,
        nextFileName,
        nextFileSize,
        description !== undefined ? (description.trim() || null) : curr.description,
        id
      ]
    );

    await logActivity(req.user.id, 'UPDATE_ERESOURCE', 'E_RESOURCE', id, `Updated E-Resource #${id}`, req);

    return res.json({ success: true, message: 'E-Resource updated successfully.' });
  } catch (err) {
    console.error('[Update E-Resource Error]', err);
    return res.status(400).json({ success: false, message: err.message });
  }
});

// DELETE /api/eresources/:id (Delete resource & PDF file - Admin/Librarian)
router.delete('/:id', requireAuth, requireRole('librarian', 'admin'), async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const [rows] = await db.query('SELECT file_path FROM e_resources WHERE id = ?', [id]);
    if (rows.length > 0 && rows[0].file_path) {
      removeStoredFile(rows[0].file_path);
    }
    await db.query('DELETE FROM e_resources WHERE id = ?', [id]);
    await logActivity(req.user.id, 'DELETE_ERESOURCE', 'E_RESOURCE', id, `Deleted E-Resource #${id}`, req);
    return res.json({ success: true, message: 'E-Resource deleted successfully.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
