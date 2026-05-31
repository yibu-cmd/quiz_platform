const router = require('express').Router();
const multer = require('multer');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const pool = require('../db/connection');
const config = require('../config');
const { authenticate } = require('../middleware/auth');
const { parseDocument } = require('../services/parser');
const { extractQuestions } = require('../services/aiExtractor');

const storage = multer.diskStorage({
  destination: path.join(__dirname, '../../uploads/temp'),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, uuidv4() + ext);
  },
});

const fileFilter = (_req, file, cb) => {
  const allowed = [
    '.pdf', '.doc', '.docx', '.ppt', '.pptx', '.xls', '.xlsx',
    '.txt', '.md', '.rtf', '.odt',
    '.png', '.jpg', '.jpeg', '.gif', '.bmp', '.webp',
  ];
  const ext = path.extname(file.originalname).toLowerCase();
  if (allowed.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error(`不支持的文件类型: ${ext}`));
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: config.upload.maxSize },
});

router.use(authenticate);

router.post('/', upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: '请选择要上传的文件' });
    }

    const filePath = req.file.path;
    const originalName = req.file.originalname;
    const fileType = path.extname(originalName).toLowerCase();
    const fileSize = req.file.size;

    const [result] = await pool.query(
      `INSERT INTO uploads (user_id, original_name, stored_path, file_type, file_size, parse_status, expire_at)
       VALUES (?, ?, ?, ?, ?, 'processing', DATE_ADD(NOW(), INTERVAL ? DAY))`,
      [req.user.id, originalName, filePath, fileType, fileSize, config.upload.tempFileRetentionDays]
    );
    const uploadId = result.insertId;

    res.status(202).json({
      upload_id: uploadId,
      message: '文件已接收，正在解析中',
      status: 'processing',
    });

    setImmediate(async () => {
      try {
        const rawText = await parseDocument(filePath, fileType);
        const questions = await extractQuestions(rawText, fileType);

        for (const q of questions) {
          await pool.query(
            `INSERT INTO questions (node_id, type, subject, difficulty, content, options, answer, explanation, tags, created_by)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              q.node_id || null,
              q.type || 'single_choice',
              q.subject || '',
              q.difficulty || 'medium',
              q.content,
              JSON.stringify(q.options || null),
              q.answer,
              q.explanation || '',
              JSON.stringify(q.tags || []),
              req.user.id,
            ]
          );
        }

        await pool.query(
          'UPDATE uploads SET parse_status = ?, question_count = ? WHERE id = ?',
          ['done', questions.length, uploadId]
        );

        console.log(`[Upload] 解析完成: ${originalName} → ${questions.length} 道题目`);
      } catch (parseErr) {
        console.error('[Upload] 解析失败:', parseErr.message);
        await pool.query(
          'UPDATE uploads SET parse_status = ?, error_message = ? WHERE id = ?',
          ['failed', parseErr.message, uploadId]
        );
      }
    });
  } catch (err) {
    next(err);
  }
});

router.get('/status/:id', async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT * FROM uploads WHERE id = ? AND user_id = ?', [
      req.params.id,
      req.user.id,
    ]);

    if (rows.length === 0) {
      return res.status(404).json({ error: '未找到上传记录' });
    }

    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
});

router.get('/history', async (req, res, next) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    const [rows] = await pool.query(
      `SELECT id, original_name, file_type, file_size, parse_status, question_count, error_message, created_at
       FROM uploads WHERE user_id = ?
       ORDER BY created_at DESC
       LIMIT ? OFFSET ?`,
      [req.user.id, parseInt(limit), offset]
    );

    const [[{ total }]] = await pool.query(
      'SELECT COUNT(*) as total FROM uploads WHERE user_id = ?',
      [req.user.id]
    );

    res.json({ uploads: rows, total, page: parseInt(page), limit: parseInt(limit) });
  } catch (err) {
    next(err);
  }
});

module.exports = router;