const express = require('express');
const router = express.Router();
const { db } = require('../database');

// 获取所有版块
router.get('/', (req, res) => {
  const categories = db.all(`
    SELECT c.*, COUNT(p.id) as post_count
    FROM categories c
    LEFT JOIN posts p ON c.id = p.category_id
    GROUP BY c.id
    ORDER BY c.sort_order ASC
  `);
  res.json(categories);
});

// 获取单个版块
router.get('/:id', (req, res) => {
  const category = db.get('SELECT * FROM categories WHERE id = ?', [req.params.id]);
  if (!category) {
    return res.status(404).json({ error: '版块不存在' });
  }
  res.json(category);
});

// 创建版块（管理员）
router.post('/', (req, res) => {
  const userId = req.headers['x-user-id'];
  const user = db.get('SELECT role FROM users WHERE id = ?', [userId]);

  if (!user || user.role !== 'admin') {
    return res.status(403).json({ error: '无权限，仅管理员可创建版块' });
  }

  const { name, description, sort_order } = req.body;
  if (!name) {
    return res.status(400).json({ error: '版块名称不能为空' });
  }

  const result = db.run(
    'INSERT INTO categories (name, description, sort_order) VALUES (?, ?, ?)',
    [name, description || '', sort_order || 0]
  );

  const newCategory = db.get('SELECT * FROM categories WHERE id = ?', [result.lastInsertRowid]);
  res.json(newCategory);
});

// 更新版块（管理员）
router.put('/:id', (req, res) => {
  const userId = req.headers['x-user-id'];
  const user = db.get('SELECT role FROM users WHERE id = ?', [userId]);

  if (!user || user.role !== 'admin') {
    return res.status(403).json({ error: '无权限' });
  }

  const { name, description, sort_order } = req.body;
  db.run(
    'UPDATE categories SET name = ?, description = ?, sort_order = ? WHERE id = ?',
    [name, description, sort_order, req.params.id]
  );

  const updated = db.get('SELECT * FROM categories WHERE id = ?', [req.params.id]);
  res.json(updated);
});

// 删除版块（管理员）
router.delete('/:id', (req, res) => {
  const userId = req.headers['x-user-id'];
  const user = db.get('SELECT role FROM users WHERE id = ?', [userId]);

  if (!user || user.role !== 'admin') {
    return res.status(403).json({ error: '无权限' });
  }

  db.run('DELETE FROM categories WHERE id = ?', [req.params.id]);
  res.json({ success: true });
});

module.exports = router;