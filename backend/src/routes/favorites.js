const express = require('express');
const router = express.Router();
const { db } = require('../database');

// 获取用户收藏列表
router.get('/', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  const favorites = db.all(`
    SELECT f.*, p.title, p.content, p.category_id, p.author_id, p.view_count, p.is_top, p.is_featured, p.created_at,
           c.name as category_name,
           u.nickname as author_name
    FROM favorites f
    JOIN posts p ON f.post_id = p.id
    JOIN categories c ON p.category_id = c.id
    JOIN users u ON p.author_id = u.id
    WHERE f.user_id = ?
    ORDER BY f.created_at DESC
  `, [parseInt(userId)]);

  res.json(favorites);
});

// 检查是否已收藏
router.get('/check/:postId', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    return res.json({ favorited: false });
  }

  const result = db.get('SELECT id FROM favorites WHERE user_id = ? AND post_id = ?', [parseInt(userId), parseInt(req.params.postId)]);
  res.json({ favorited: !!result });
});

// 添加收藏
router.post('/', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  const { post_id } = req.body;
  if (!post_id) {
    return res.status(400).json({ error: '帖子ID不能为空' });
  }

  // 检查帖子是否存在
  const post = db.get('SELECT id FROM posts WHERE id = ?', [parseInt(post_id)]);
  if (!post) {
    return res.status(404).json({ error: '帖子不存在' });
  }

  // 检查是否已收藏
  const existing = db.get('SELECT id FROM favorites WHERE user_id = ? AND post_id = ?', [parseInt(userId), parseInt(post_id)]);
  if (existing) {
    return res.status(400).json({ error: '已收藏该帖子' });
  }

  db.run('INSERT INTO favorites (user_id, post_id) VALUES (?, ?)', [parseInt(userId), parseInt(post_id)]);
  res.json({ success: true });
});

// 取消收藏
router.delete('/:postId', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  db.run('DELETE FROM favorites WHERE user_id = ? AND post_id = ?', [parseInt(userId), parseInt(req.params.postId)]);
  res.json({ success: true });
});

module.exports = router;