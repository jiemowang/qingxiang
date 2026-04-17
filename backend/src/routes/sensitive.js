const express = require('express');
const router = express.Router();
const { db } = require('../database');

// 获取敏感词列表（管理员）
router.get('/', (req, res) => {
  const userId = req.headers['x-user-id'];
  const user = db.get('SELECT role FROM users WHERE id = ?', [userId]);

  if (!user || user.role !== 'admin') {
    return res.status(403).json({ error: '无权限' });
  }

  const words = db.all('SELECT * FROM sensitive_words ORDER BY created_at DESC');
  res.json(words);
});

// 添加敏感词（管理员）
router.post('/', (req, res) => {
  const userId = req.headers['x-user-id'];
  const user = db.get('SELECT role FROM users WHERE id = ?', [userId]);

  if (!user || user.role !== 'admin') {
    return res.status(403).json({ error: '无权限' });
  }

  const { word } = req.body;
  if (!word || !word.trim()) {
    return res.status(400).json({ error: '敏感词不能为空' });
  }

  // 检查是否已存在
  const existing = db.get('SELECT id FROM sensitive_words WHERE word = ?', [word.trim()]);
  if (existing) {
    return res.status(400).json({ error: '该敏感词已存在' });
  }

  db.run('INSERT INTO sensitive_words (word) VALUES (?)', [word.trim()]);
  const newWord = db.get('SELECT * FROM sensitive_words WHERE word = ?', [word.trim()]);

  res.json(newWord);
});

// 删除敏感词（管理员）
router.delete('/:id', (req, res) => {
  const userId = req.headers['x-user-id'];
  const user = db.get('SELECT role FROM users WHERE id = ?', [userId]);

  if (!user || user.role !== 'admin') {
    return res.status(403).json({ error: '无权限' });
  }

  db.run('DELETE FROM sensitive_words WHERE id = ?', [req.params.id]);
  res.json({ success: true });
});

// 检查内容是否包含敏感词
function checkSensitiveWords(content) {
  const words = db.all('SELECT word FROM sensitive_words');
  const foundWords = [];

  for (const w of words) {
    if (content.toLowerCase().includes(w.word.toLowerCase())) {
      foundWords.push(w.word);
    }
  }

  return foundWords;
}

// 获取待审核帖子列表（管理员）
router.get('/pending', (req, res) => {
  const userId = req.headers['x-user-id'];
  const user = db.get('SELECT role FROM users WHERE id = ?', [userId]);

  if (!user || user.role !== 'admin') {
    return res.status(403).json({ error: '无权限' });
  }

  const posts = db.all(`
    SELECT p.*, c.name as category_name,
           CASE WHEN p.is_anonymous = 1 THEN '匿名用户' ELSE u.nickname END as author_name
    FROM posts p
    JOIN categories c ON p.category_id = c.id
    JOIN users u ON p.author_id = u.id
    WHERE p.status = 'pending' AND p.deleted_at IS NULL
    ORDER BY p.created_at DESC
  `);

  res.json(posts);
});

// 审核通过帖子（管理员）
router.put('/approve/:postId', (req, res) => {
  const userId = req.headers['x-user-id'];
  const user = db.get('SELECT role FROM users WHERE id = ?', [userId]);

  if (!user || user.role !== 'admin') {
    return res.status(403).json({ error: '无权限' });
  }

  db.run('UPDATE posts SET status = \'published\' WHERE id = ?', [req.params.postId]);
  const post = db.get('SELECT * FROM posts WHERE id = ?', [req.params.postId]);

  res.json(post);
});

// 审核拒绝帖子（管理员）
router.put('/reject/:postId', (req, res) => {
  const userId = req.headers['x-user-id'];
  const user = db.get('SELECT role FROM users WHERE id = ?', [userId]);

  if (!user || user.role !== 'admin') {
    return res.status(403).json({ error: '无权限' });
  }

  db.run('UPDATE posts SET status = \'rejected\' WHERE id = ?', [req.params.postId]);
  const post = db.get('SELECT * FROM posts WHERE id = ?', [req.params.postId]);

  res.json(post);
});

module.exports = { router, checkSensitiveWords };