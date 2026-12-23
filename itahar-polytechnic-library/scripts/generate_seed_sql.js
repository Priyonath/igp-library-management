const fs = require('fs');
const path = require('path');
const { DIPLOMA_CATEGORIES, DIPLOMA_CATALOGUE } = require('../database/diploma_catalogue');

function esc(s) {
  if (s === null || s === undefined) return 'NULL';
  return "'" + String(s).replace(/\\/g, '\\\\').replace(/'/g, "''") + "'";
}

const lines = [];
lines.push('-- =====================================================================');
lines.push('-- ITAHAR GOVERNMENT POLYTECHNIC - COLLEGE LIBRARY MANAGEMENT SYSTEM');
lines.push('-- Presentation-Ready Seed Data (MySQL 8.0+)');
lines.push('-- NO demo user profiles, NO hardcoded passwords, NO invented ISBNs,');
lines.push('-- NO invented publishers, NO invented physical stock counts.');
lines.push('-- Use scripts/create_admin.js to create real Admin/Librarian accounts.');
lines.push('-- =====================================================================');
lines.push('');
lines.push('USE `itahar_library`;');
lines.push('SET FOREIGN_KEY_CHECKS = 0;');
lines.push('');
lines.push('-- 1. ROLES');
lines.push('INSERT INTO `roles` (`id`, `name`, `description`) VALUES');
lines.push("(1, 'admin', 'System Administrator / Principal with full institutional authority'),");
lines.push("(2, 'librarian', 'Librarian & Manual Circulation Officer'),");
lines.push("(3, 'student', 'Enrolled Polytechnic Student')");
lines.push('ON DUPLICATE KEY UPDATE `description` = VALUES(`description`);');
lines.push('');
lines.push('-- 2. DEPARTMENTS / CATEGORIES');
lines.push('INSERT INTO `categories` (`id`, `name`, `code`, `description`) VALUES');
DIPLOMA_CATEGORIES.forEach((c, i) => {
  const comma = i < DIPLOMA_CATEGORIES.length - 1 ? ',' : '';
  lines.push(`(${i + 1}, ${esc(c.name)}, ${esc(c.code)}, ${esc(c.description)})${comma}`);
});
lines.push('ON DUPLICATE KEY UPDATE `description` = VALUES(`description`);');
lines.push('');
lines.push('-- 3. SYSTEM SETTINGS');
lines.push('INSERT INTO `system_settings` (`id`, `setting_key`, `setting_value`, `description`) VALUES');
lines.push("(1, 'max_loan_days', '14', 'Maximum standard borrowing duration in days'),");
lines.push("(2, 'max_books_per_student', '3', 'Maximum simultaneous books a student can borrow'),");
lines.push("(3, 'max_renewals', '1', 'Maximum times a book loan can be renewed'),");
lines.push("(4, 'college_name', 'ITAHAR GOVERNMENT POLYTECHNIC', 'Official College Institution Name'),");
lines.push("(5, 'academic_session', '2026-2027', 'Current active academic session')");
lines.push('ON DUPLICATE KEY UPDATE `setting_value` = VALUES(`setting_value`);');
lines.push('');
lines.push('-- 4. AUTHORS (Deduplicated from Diploma Engineering Catalogue)');
const authors = [...new Set(DIPLOMA_CATALOGUE.map(b => b.author))];
const authorIdMap = {};
authors.forEach((a, idx) => { authorIdMap[a] = idx + 1; });
lines.push('INSERT INTO `authors` (`id`, `name`) VALUES');
authors.forEach((a, i) => {
  const comma = i < authors.length - 1 ? ',' : '';
  lines.push(`(${i + 1}, ${esc(a)})${comma}`);
});
lines.push('ON DUPLICATE KEY UPDATE `name` = VALUES(`name`);');
lines.push('');
lines.push(`-- 5. DIPLOMA ENGINEERING BOOK CATALOGUE (${DIPLOMA_CATALOGUE.length} unique entries)`);
lines.push('-- Note: isbn=NULL, publisher_id=NULL, total_copies=0, available_copies=0, stock_status=catalogue_only');
const catIdMap = {};
DIPLOMA_CATEGORIES.forEach((c, i) => { catIdMap[c.code] = i + 1; });
lines.push('INSERT INTO `books` (`book_number`, `title`, `isbn`, `category_id`, `author_id`, `publisher_id`, `department`, `semester`, `subject`, `book_category`, `shelf_number`, `stock_status`, `call_number`, `total_copies`, `available_copies`, `description`) VALUES');
DIPLOMA_CATALOGUE.forEach((b, i) => {
  const comma = i < DIPLOMA_CATALOGUE.length - 1 ? ',' : '';
  lines.push(`(${esc(b.book_number)}, ${esc(b.title)}, NULL, ${catIdMap[b.department]}, ${authorIdMap[b.author]}, NULL, ${esc(b.department)}, ${esc(b.semester)}, ${esc(b.subject)}, ${esc(b.book_category)}, 'TBD', 'catalogue_only', ${esc(b.book_number)}, 0, 0, ${esc(b.description)})${comma}`);
});
lines.push('ON DUPLICATE KEY UPDATE `title` = VALUES(`title`), `semester` = VALUES(`semester`), `subject` = VALUES(`subject`), `book_category` = VALUES(`book_category`);');
lines.push('');
lines.push('SET FOREIGN_KEY_CHECKS = 1;');

const outPath = path.join(__dirname, '..', 'database', 'seed.sql');
fs.writeFileSync(outPath, lines.join('\n') + '\n', 'utf8');
console.log(`Generated clean ${outPath} with ${authors.length} authors and ${DIPLOMA_CATALOGUE.length} books.`);
