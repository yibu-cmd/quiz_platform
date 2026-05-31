const router = require('express').Router();
const pool = require('../db/connection');
const { authenticate } = require('../middleware/auth');

router.use(authenticate);

router.get('/', async (req, res, next) => {
  try {
    const { parent_id } = req.query;

    let sql = 'SELECT * FROM question_nodes';
    let params = [];

    if (parent_id) {
      sql += ' WHERE parent_id = ?';
      params.push(parent_id);
    } else {
      sql += ' WHERE parent_id IS NULL';
    }

    sql += ' ORDER BY type ASC, sort_order ASC, id ASC';

    const [rows] = await pool.query(sql, params);
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

router.get('/tree', async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM question_nodes ORDER BY path, sort_order, id'
    );

    const map = {};
    const tree = [];

    rows.forEach((row) => {
      map[row.id] = { ...row, children: [] };
    });

    rows.forEach((row) => {
      if (row.parent_id && map[row.parent_id]) {
        map[row.parent_id].children.push(map[row.id]);
      } else {
        tree.push(map[row.id]);
      }
    });

    res.json(tree);
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const { parent_id, name, type } = req.body;

    if (!name) {
      return res.status(400).json({ error: '名称不能为空' });
    }

    let path = '/';

    if (parent_id) {
      const [parent] = await pool.query('SELECT path FROM question_nodes WHERE id = ?', [parent_id]);
      if (parent.length === 0) {
        return res.status(404).json({ error: '父节点不存在' });
      }
      path = parent[0].path;
    }

    const [result] = await pool.query(
      'INSERT INTO question_nodes (parent_id, name, path, type, created_by) VALUES (?, ?, ?, ?, ?)',
      [parent_id || null, name, path, type || 'folder', req.user.id]
    );

    const nodePath = path + result.insertId + '/';
    await pool.query('UPDATE question_nodes SET path = ? WHERE id = ?', [nodePath, result.insertId]);

    res.status(201).json({ id: result.insertId, name, parent_id, type, path: nodePath });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const { name, sort_order } = req.body;

    const updates = [];
    const params = [];

    if (name !== undefined) {
      updates.push('name = ?');
      params.push(name);
    }
    if (sort_order !== undefined) {
      updates.push('sort_order = ?');
      params.push(sort_order);
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: '没有需要更新的字段' });
    }

    params.push(req.params.id);
    await pool.query(`UPDATE question_nodes SET ${updates.join(', ')} WHERE id = ?`, params);

    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    await pool.query('DELETE FROM question_nodes WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;