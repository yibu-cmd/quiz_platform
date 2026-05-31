const router = require('express').Router();
const pool = require('../db/connection');
const { authenticate } = require('../middleware/auth');

router.use(authenticate);

router.get('/bank/:nodeId', async (req, res, next) => {
  try {
    const { nodeId } = req.params;
    const { page = 1, limit = 20, type, difficulty, status } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    let where = 'WHERE node_id = ?';
    const params = [nodeId];

    if (type) {
      where += ' AND type = ?';
      params.push(type);
    }
    if (difficulty) {
      where += ' AND difficulty = ?';
      params.push(difficulty);
    }
    if (status) {
      where += ' AND status = ?';
      params.push(status);
    }

    const [rows] = await pool.query(
      `SELECT id, type, subject, difficulty, content, options, answer, explanation, tags, score, status, sort_order, created_at
       FROM questions ${where}
       ORDER BY sort_order ASC, id ASC
       LIMIT ? OFFSET ?`,
      [...params, parseInt(limit), offset]
    );

    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) as total FROM questions ${where}`,
      params
    );

    res.json({ questions: rows, total, page: parseInt(page), limit: parseInt(limit) });
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const { node_id, type, subject, difficulty, content, options, answer, explanation, tags, score, sort_order } = req.body;

    if (!node_id || !type || !content || !answer) {
      return res.status(400).json({ error: '题库节点、题型、内容和答案为必填项' });
    }

    const [result] = await pool.query(
      `INSERT INTO questions (node_id, type, subject, difficulty, content, options, answer, explanation, tags, score, sort_order, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        node_id,
        type,
        subject || '',
        difficulty || 'medium',
        content,
        JSON.stringify(options || null),
        answer,
        explanation || '',
        JSON.stringify(tags || []),
        score || 10,
        sort_order || 0,
        req.user.id,
      ]
    );

    res.status(201).json({ id: result.insertId });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const { type, subject, difficulty, content, options, answer, explanation, tags, score, status, sort_order } = req.body;

    const [existing] = await pool.query('SELECT id FROM questions WHERE id = ?', [req.params.id]);
    if (existing.length === 0) {
      return res.status(404).json({ error: '题目不存在' });
    }

    await pool.query(
      `UPDATE questions SET
        type = COALESCE(?, type),
        subject = COALESCE(?, subject),
        difficulty = COALESCE(?, difficulty),
        content = COALESCE(?, content),
        options = COALESCE(?, options),
        answer = COALESCE(?, answer),
        explanation = COALESCE(?, explanation),
        tags = COALESCE(?, tags),
        score = COALESCE(?, score),
        status = COALESCE(?, status),
        sort_order = COALESCE(?, sort_order)
       WHERE id = ?`,
      [
        type || null,
        subject !== undefined ? subject : null,
        difficulty || null,
        content || null,
        options !== undefined ? JSON.stringify(options) : null,
        answer || null,
        explanation !== undefined ? explanation : null,
        tags !== undefined ? JSON.stringify(tags) : null,
        score || null,
        status || null,
        sort_order || null,
        req.params.id,
      ]
    );

    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    await pool.query('DELETE FROM questions WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;