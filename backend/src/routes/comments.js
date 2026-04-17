const express = require('express');
const router = express.Router();
const { db } = require('../database');

// 获取帖子的评论列表
router.get('/post/:postId', (req, res) => {
  const comments = db.all(`
    SELECT c.*, u.nickname as author_name, u.avatar as author_avatar,
           (SELECT COUNT(*) FROM likes WHERE target_type = 'comment' AND target_id = c.id) as like_count
    FROM comments c
    JOIN users u ON c.author_id = u.id
    WHERE c.post_id = ?
    ORDER BY c.created_at ASC
  `, [req.params.postId]);

  res.json(comments);
});

// 创建评论
router.post('/', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  const { post_id, content, parent_id } = req.body;
  if (!post_id || !content) {
    return res.status(400).json({ error: '帖子和内容不能为空' });
  }

  const result = db.run(
    'INSERT INTO comments (post_id, content, author_id, parent_id) VALUES (?, ?, ?, ?)',
    [post_id, content, userId, parent_id || null]
  );

  const newComment = db.get('SELECT * FROM comments WHERE id = ?', [result.lastInsertRowid]);
  res.json(newComment);
});

// 删除评论（仅作者或管理员）
router.delete('/:id', (req, res) => {
  const userId = req.headers['x-user-id'];
  const user = db.get('SELECT role FROM users WHERE id = ?', [userId]);
  const comment = db.get('SELECT author_id FROM comments WHERE id = ?', [req.params.id]);

  if (!comment) {
    return res.status(404).json({ error: '评论不存在' });
  }

  if (!user || (user.role !== 'admin' && comment.author_id !== parseInt(userId))) {
    return res.status(403).json({ error: '无权限删除' });
  }

  db.run('DELETE FROM likes WHERE target_type = \'comment\' AND target_id = ?', [req.params.id]);
  db.run('DELETE FROM comments WHERE id = ?', [req.params.id]);

  res.json({ success: true });
});

module.exports = router;