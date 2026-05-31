const router = require('express').Router();
const pool = require('../db/connection');
const { authenticate } = require('../middleware/auth');
const { runJavaScript, runPython, compareOutput } = require('../services/judge');

router.use(authenticate);

router.post('/run', async (req, res, next) => {
  try {
    const { code, language, input } = req.body;

    if (!code || !language) {
      return res.status(400).json({ error: '代码和语言为必填项' });
    }

    if (!['javascript', 'python'].includes(language)) {
      return res.status(400).json({ error: '当前仅支持 JavaScript 和 Python' });
    }

    let result;

    if (language === 'javascript') {
      result = await runJavaScript(code, input);
    } else if (language === 'python') {
      result = await runPython(code, input);
    }

    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.post('/submit', async (req, res, next) => {
  try {
    const { question_id, code, language } = req.body;

    if (!question_id || !code || !language) {
      return res.status(400).json({ error: '题目ID、代码和语言为必填项' });
    }

    const [questions] = await pool.query(
      'SELECT answer, type FROM questions WHERE id = ?',
      [question_id]
    );

    if (questions.length === 0) {
      return res.status(404).json({ error: '题目不存在' });
    }

    const question = questions[0];

    if (question.type !== 'programming') {
      return res.status(400).json({ error: '该题目不支持在线判题' });
    }

    let runResult;

    if (language === 'javascript') {
      runResult = await runJavaScript(code, '');
    } else if (language === 'python') {
      runResult = await runPython(code, '');
    }

    let finalResult = runResult.result;

    if (runResult.result === 'accepted') {
      const expected = question.answer;
      if (compareOutput(runResult.output, expected)) {
        finalResult = 'accepted';
      } else {
        finalResult = 'wrong_answer';
      }
    }

    await pool.query(
      `INSERT INTO submissions (user_id, question_id, language, code, result, output, expected, time_used)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.user.id,
        question_id,
        language,
        code,
        finalResult,
        runResult.output || '',
        question.answer || '',
        runResult.timeUsed || 0,
      ]
    );

    res.json({
      result: finalResult,
      output: runResult.output,
      error: runResult.error,
      time_used: runResult.timeUsed,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/history', async (req, res, next) => {
  try {
    const { user_id, question_id, page = 1, limit = 20 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    let where = 'WHERE 1=1';
    const params = [];

    if (user_id) {
      where += ' AND user_id = ?';
      params.push(user_id);
    } else {
      where += ' AND user_id = ?';
      params.push(req.user.id);
    }

    if (question_id) {
      where += ' AND question_id = ?';
      params.push(question_id);
    }

    const [rows] = await pool.query(
      `SELECT s.id, s.user_id, u.username, s.question_id, s.language, s.result, s.time_used, s.created_at
       FROM submissions s
       JOIN users u ON s.user_id = u.id
       ${where}
       ORDER BY s.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, parseInt(limit), offset]
    );

    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) as total FROM submissions ${where}`,
      params
    );

    res.json({ submissions: rows, total, page: parseInt(page), limit: parseInt(limit) });
  } catch (err) {
    next(err);
  }
});

module.exports = router;