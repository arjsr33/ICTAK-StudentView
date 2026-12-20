const multer = require('multer');
const path = require('node:path');
const { check } = require('./validation');
const uploadMB = Number(process.env.UPLOAD_MB || 10);
check(Number.isInteger(uploadMB) && uploadMB >= 1 && uploadMB <= 10, 'Invalid UPLOAD_MB');
const receive = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: uploadMB * 1024 * 1024, files: 1, fields: 5, fieldSize: 12000 },
}).single('files');

function validateFile(file, pdfOnly = false) {
  if (!file) return;
  const ext = path.extname(file.originalname).toLowerCase();
  const signature = file.buffer.subarray(0, 5).toString('hex');
  const valid =
    (ext === '.pdf' && signature === '255044462d') ||
    (!pdfOnly &&
      ((['.zip', '.docx'].includes(ext) && signature.startsWith('504b0304')) ||
        (ext === '.doc' && signature.startsWith('d0cf11e0')) ||
        (ext === '.rar' && signature === '526172211a')));
  check(valid, pdfOnly ? 'Choose a PDF certificate.' : 'Choose a valid PDF, DOC, DOCX, ZIP or RAR file.');
  check(file.originalname.length <= 180 && !/[\r\n]/.test(file.originalname), 'Use a shorter filename.');
}
module.exports = { receive, validateFile, uploadMB };
