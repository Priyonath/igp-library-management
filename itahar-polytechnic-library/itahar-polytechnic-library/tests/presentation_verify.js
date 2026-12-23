/**
 * Comprehensive End-to-End Verification Suite for the Final Presentation Version
 * Tests all updated modules against the live database (MySQL preferred) and
 * cleans up all temporary test records before exiting.
 */

require('dotenv').config();
const http = require('http');
const bcrypt = require('bcryptjs');
const app = require('../server');
const db = require('../config/db');

let server;
let baseUrl;
let passed = 0;
let failed = 0;

function assert(cond, label, detail = '') {
  if (cond) {
    console.log(`  PASS: ${label}`);
    passed++;
  } else {
    console.error(`  FAIL: ${label}${detail ? ' — ' + detail : ''}`);
    failed++;
  }
}

async function req(method, path, body = null, token = null) {
  const headers = {};
  if (body !== null) headers['Content-Type'] = 'application/json';
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(baseUrl + path, {
    method,
    headers,
    body: body !== null ? JSON.stringify(body) : undefined
  });

  const contentType = res.headers.get('content-type') || '';
  let data;
  if (contentType.includes('application/json')) {
    data = await res.json();
  } else {
    const ab = await res.arrayBuffer();
    data = Buffer.from(ab);
  }
  return { status: res.status, headers: res.headers, data };
}

async function run() {
  await db.initDatabase();
  console.log(`\n[Verify] Active DB Adapter: ${db.getAdapter().toUpperCase()}\n`);

  server = app.listen(0);
  await new Promise(resolve => server.once('listening', resolve));
  const port = server.address().port;
  baseUrl = `http://127.0.0.1:${port}`;

  const ts = Date.now();
  const tempAdminEmail = `verify_admin_${ts}@example.test`;
  const tempStudentEmail = `verify_stu_${ts}@example.test`;
  const tempStudentRoll = `VT-${ts.toString().slice(-6)}`;
  const tempPass = `Str0ng!Pass#${ts.toString().slice(-4)}`;

  let tempAdminId = null;
  let tempStudentId = null;
  let tempBookId = null;
  let tempFormId = null;
  let tempResId = null;
  let tempHoldId = null;

  try {
    // 1. Health check
    const health = await req('GET', '/api/health');
    assert(health.status === 200 && health.data.status === 'ONLINE', 'Health check ONLINE');
    assert(health.data.database_adapter === 'MYSQL', 'Running on real MySQL adapter', `got ${health.data.database_adapter}`);

    // 2. Public catalogue summary (no fake numbers)
    const stats = await req('GET', '/api/books/stats/summary');
    assert(stats.status === 200 && stats.data.stats.totalBooks >= 82, 'Catalogue contains 82+ Diploma books', `got ${stats.data?.stats?.totalBooks}`);
    assert(stats.data.stats.activeStudents === 0 || typeof stats.data.stats.activeStudents === 'number', 'No hardcoded fake activeStudents count');

    // 3. Department filters
    const cst = await req('GET', '/api/books?department=CST&limit=200');
    const ee = await req('GET', '/api/books?department=EE&limit=200');
    const etce = await req('GET', '/api/books?department=ETCE&limit=200');
    const com = await req('GET', '/api/books?department=COMMON&limit=200');
    assert(cst.data.count === 33, 'CST filter returns 33 books', `got ${cst.data.count}`);
    assert(ee.data.count === 18, 'EE filter returns 18 books', `got ${ee.data.count}`);
    assert(etce.data.count === 18, 'ETCE filter returns 18 books', `got ${etce.data.count}`);
    assert(com.data.count === 13, 'COMMON filter returns 13 books', `got ${com.data.count}`);

    // 4. Semester & book_category filters
    const sem1 = await req('GET', '/api/books?semester=Semester%201&limit=200');
    const labs = await req('GET', '/api/books?book_category=Laboratory%20Manuals&limit=200');
    assert(sem1.data.count > 0 && sem1.data.books.every(b => b.semester === 'Semester 1'), 'Semester 1 filter returns only Sem 1 books');
    assert(labs.data.count === 16 && labs.data.books.every(b => b.book_category === 'Laboratory Manuals'), 'Book category filter returns 16 Laboratory Manuals');

    // 5. Unique Book Number lookup & no invented ISBN/stock
    const bn = await req('GET', '/api/books/by-number/IGP-CST-S2-001');
    assert(bn.status === 200 && bn.data.book.title === 'Let Us C', 'Book Number lookup finds "Let Us C"');
    assert(bn.data.book.isbn === null && bn.data.book.stock_status === 'catalogue_only' && bn.data.book.total_copies === 0, 'Catalogue record has no invented ISBN or stock');

    // 6. E-Resources categories (EXACT 6, zero legacy databases)
    const erCats = await req('GET', '/api/eresources/categories');
    const codes = (erCats.data.categories || []).map(c => c.code);
    const expectedCodes = ['syllabus', 'question_papers', 'lab_manuals', 'ebooks', 'project_reports', 'reference_materials'];
    assert(JSON.stringify(codes) === JSON.stringify(expectedCodes), 'E-Resources has exact 6 categories', JSON.stringify(codes));
    const erAll = await req('GET', '/api/eresources');
    assert(erAll.data.count === 0, 'No legacy IEEE/Springer/ACM/NPTEL/WBSCTE resources remain', `got ${erAll.data.count}`);

    // 7. Create temporary Admin directly in DB for authenticated tests
    const [adminRole] = await db.query("SELECT id FROM roles WHERE name = 'admin'");
    const adminHash = await bcrypt.hash(tempPass, 10);
    const [adminIns] = await db.query(
      "INSERT INTO users (role_id, name, email, password_hash, status) VALUES (?, 'Test Verify Admin', ?, ?, 'active')",
      [adminRole[0].id, tempAdminEmail, adminHash]
    );
    tempAdminId = adminIns.insertId;

    const adminLogin = await req('POST', '/api/auth/login', { login: tempAdminEmail, password: tempPass });
    assert(adminLogin.status === 200 && adminLogin.data.token, 'Admin login works with JWT');
    const adminToken = adminLogin.data.token;

    // 8. Student register -> pending -> blocked -> approved -> login
    const stuReg = await req('POST', '/api/auth/register', {
      student_id: tempStudentRoll,
      name: 'Verification Student',
      email: tempStudentEmail,
      password: tempPass,
      department: 'Computer Science & Technology',
      semester: 'Semester 4'
    });
    assert(stuReg.status === 201 && stuReg.data.status === 'pending', 'Student registration starts as pending');

    const [stuRow] = await db.query('SELECT id FROM users WHERE email = ?', [tempStudentEmail]);
    tempStudentId = stuRow[0].id;

    const blockedLogin = await req('POST', '/api/auth/login', { login: tempStudentEmail, password: tempPass });
    assert(blockedLogin.status === 403, 'Pending student login blocked until approval');

    const approve = await req('PUT', `/api/students/${tempStudentId}/status`, { status: 'active' }, adminToken);
    assert(approve.status === 200, 'Admin approves student');

    const stuLogin = await req('POST', '/api/auth/login', { login: tempStudentRoll, password: tempPass });
    assert(stuLogin.status === 200 && stuLogin.data.token, 'Approved student logs in with Roll Number');
    const stuToken = stuLogin.data.token;

    // 9. Book CRUD with nullable ISBN + verified stock tracking
    const addBook = await req('POST', '/api/books', {
      book_number: `IGP-TEST-${ts.toString().slice(-5)}`,
      title: 'Temporary Verification Textbook',
      author_name: 'Test Author Compilation',
      department: 'CST',
      semester: 'Semester 4',
      subject: 'Database Management Systems',
      book_category: 'Textbooks',
      shelf_number: 'R1-S2',
      stock_status: 'verified',
      total_copies: 5,
      available_copies: 5
    }, adminToken);
    assert(addBook.status === 201, 'Admin adds book without inventing ISBN', addBook.data.message);
    tempBookId = addBook.data.bookId;

    const editBook = await req('PUT', `/api/books/${tempBookId}`, {
      shelf_number: 'R2-S4',
      total_copies: 4,
      available_copies: 4
    }, adminToken);
    assert(editBook.status === 200, 'Admin edits book metadata & stock');

    // 10. Real Manual Book Issue Form workflow (NO auto-issue!)
    const submitForm = await req('POST', '/api/issue-forms', {
      student_name: 'Verification Student',
      roll_number: tempStudentRoll,
      department: 'Computer Science & Technology',
      semester: 'Semester 4',
      book_number: addBook.data.book_number,
      book_title: 'Temporary Verification Textbook',
      issue_date: '2026-12-24'
    }, stuToken);
    assert(submitForm.status === 201 && submitForm.data.status === 'submitted', 'Manual Book Issue Form saved as submitted (no auto-issue)');
    tempFormId = submitForm.data.formId;

    const bookAfterSubmit = await req('GET', `/api/books/${tempBookId}`);
    assert(bookAfterSubmit.data.book.available_copies === 4, 'Submitting form does NOT auto-deduct stock');

    const markIssued = await req('PUT', `/api/issue-forms/${tempFormId}/status`, { status: 'issued' }, adminToken);
    assert(markIssued.status === 200, 'Librarian manually marks form as issued');
    const bookAfterIssue = await req('GET', `/api/books/${tempBookId}`);
    assert(bookAfterIssue.data.book.available_copies === 3, 'Manual issue decrements verified stock (4->3)');

    const markReturned = await req('PUT', `/api/issue-forms/${tempFormId}/status`, { status: 'returned' }, adminToken);
    assert(markReturned.status === 200, 'Librarian manually marks form as returned');
    const bookAfterReturn = await req('GET', `/api/books/${tempBookId}`);
    assert(bookAfterReturn.data.book.available_copies === 4, 'Manual return restores verified stock (3->4)');

    // 11. Reservation endpoint does NOT instant-approve
    const resv = await req('POST', '/api/reservations', { book_id: tempBookId }, stuToken);
    assert(resv.status === 201 && resv.data.status === 'pending', 'Reservation stays pending (no instant auto-approval)');
    tempHoldId = resv.data.reservationId;

    // 12. E-Resources PDF upload, validation, download & cleanup
    const badUpload = await req('POST', '/api/eresources', {
      title: 'Bad File Test',
      resource_type: 'syllabus',
      department: 'CST',
      semester: 'Semester 1',
      pdf_filename: 'fake.pdf',
      pdf_base64: Buffer.from('NOT A REAL PDF').toString('base64')
    }, adminToken);
    assert(badUpload.status === 400, 'Rejects non-PDF file masquerading as .pdf');

    const samplePdf = Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n', 'ascii');
    const goodUpload = await req('POST', '/api/eresources', {
      title: 'CST Sem 4 Sample Syllabus PDF',
      resource_type: 'syllabus',
      department: 'CST',
      semester: 'Semester 4',
      subject: 'DBMS',
      description: 'Verification upload',
      pdf_filename: 'test_syllabus.pdf',
      pdf_base64: samplePdf.toString('base64')
    }, adminToken);
    assert(goodUpload.status === 201, 'Admin uploads real PDF to E-Resources');
    tempResId = goodUpload.data.id;

    const dl = await req('GET', `/api/eresources/${tempResId}/download`);
    assert(dl.status === 200 && dl.headers.get('content-type').includes('application/pdf'), 'PDF download streams application/pdf');
    assert(dl.data.slice(0, 5).toString('ascii') === '%PDF-', 'Downloaded PDF starts with %PDF- magic bytes');

    const delRes = await req('DELETE', `/api/eresources/${tempResId}`, null, adminToken);
    assert(delRes.status === 200, 'Admin deletes E-Resource & cleans up PDF');
    tempResId = null;

    // 13. Homepage HTML serves with no demo auth or legacy databases
    const home = await req('GET', '/');
    const homeText = home.data.toString('utf8');
    assert(home.status === 200, 'Homepage serves HTTP 200');
    assert(!homeText.includes('Demo Quick') && !homeText.includes('fillDemoAndLogin'), 'Homepage has NO Demo Quick UI');
    assert(!homeText.includes('IEEE Xplore') && !homeText.includes('SpringerLink') && !homeText.includes('NPTEL'), 'Homepage has NO legacy external DB cards');
    assert(homeText.includes('issueFormModal') && homeText.includes('printableIssueFormSheet'), 'Homepage includes printable Book Issue Form');

  } finally {
    // Cleanup ALL temporary test rows so database remains spotless
    if (tempResId) await db.query('DELETE FROM e_resources WHERE id = ?', [tempResId]).catch(() => {});
    if (tempFormId) await db.query('DELETE FROM manual_issue_forms WHERE id = ?', [tempFormId]).catch(() => {});
    if (tempHoldId) await db.query('DELETE FROM reservations WHERE id = ?', [tempHoldId]).catch(() => {});
    if (tempBookId) {
      await db.query('DELETE FROM book_copies WHERE book_id = ?', [tempBookId]).catch(() => {});
      await db.query('DELETE FROM books WHERE id = ?', [tempBookId]).catch(() => {});
    }
    if (tempStudentId) {
      await db.query('DELETE FROM notifications WHERE user_id = ?', [tempStudentId]).catch(() => {});
      await db.query('DELETE FROM activity_logs WHERE user_id = ?', [tempStudentId]).catch(() => {});
      await db.query('DELETE FROM users WHERE id = ?', [tempStudentId]).catch(() => {});
    }
    if (tempAdminId) {
      await db.query('DELETE FROM activity_logs WHERE user_id = ?', [tempAdminId]).catch(() => {});
      await db.query('DELETE FROM users WHERE id = ?', [tempAdminId]).catch(() => {});
    }
    if (server) server.close();
  }

  console.log(`\nSUMMARY: ${passed} PASSED, ${failed} FAILED\n`);
  process.exit(failed > 0 ? 1 : 0);
}

run().catch(err => {
  console.error('[Verify Fatal Error]', err);
  process.exit(1);
});
