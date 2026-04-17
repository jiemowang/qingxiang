const express = require('express');
const router = express.Router();
const { db } = require('../database');

// 获取帖子的评论列表
router.get('/post/:postId', (req, res) => {
  // 匿名评论显示"匿名用户"
  const comments = db.all(`
    SELECT c.*,
           CASE WHEN c.is_anonymous = 1 THEN '匿名用户' ELSE u.nickname END as author_name,
           CASE WHEN c.is_anonymous = 1 THEN '/anonymous-avatar.png' ELSE u.avatar END as author_avatar,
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

  // 检查用户是否被禁言
  const user = db.get('SELECT role, is_banned FROM users WHERE id = ?', [userId]);
  if (!user) {
    return res.status(401).json({ error: '用户不存在' });
  }
  if (user.is_banned === 1) {
    return res.status(403).json({ error: '您已被禁言，无法评论' });
  }

  const { post_id, content, parent_id, is_anonymous } = req.body;
  if (!post_id || !content) {
    return res.status(400).json({ error: '帖子和内容不能为空' });
  }

  // 先获取当前最大ID
  const maxResult = db.get('SELECT MAX(id) as maxId FROM comments');
  const prevMaxId = maxResult?.maxId || 0;

  db.run(
    'INSERT INTO comments (post_id, content, author_id, parent_id, is_anonymous) VALUES (?, ?, ?, ?, ?)',
    [parseInt(post_id), content, parseInt(userId), parent_id || null, is_anonymous ? 1 : 0]
  );

  // 查询新插入的评论
  const newComment = db.get('SELECT * FROM comments WHERE id > ? ORDER BY id DESC LIMIT 1', [prevMaxId]);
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