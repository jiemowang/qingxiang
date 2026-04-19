const express = require('express');
const router = express.Router();
const { db, saveDatabase } = require('../database');
const { awardPoints } = require('../utils/points');
const { createLikeNotification } = require('../utils/notification-helper');

// 点赞
router.post('/', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  const { target_type, target_id } = req.body;
  if (!target_type || !target_id) {
    return res.status(400).json({ error: '参数错误' });
  }

  if (target_type !== 'post' && target_type !== 'comment') {
    return res.status(400).json({ error: '类型错误' });
  }

  // 检查是否已点赞
  const existing = db.get(
    'SELECT * FROM likes WHERE user_id = ? AND target_type = ? AND target_id = ?',
    [userId, target_type, target_id]
  );

  if (existing) {
    return res.status(400).json({ error: '已点赞' });
  }

  db.run(
    'INSERT INTO likes (user_id, target_type, target_id) VALUES (?, ?, ?)',
    [userId, target_type, target_id]
  );
  saveDatabase();

  // 给被点赞者奖励积分
  let authorId;
  if (target_type === 'post') {
    const post = db.get('SELECT author_id FROM posts WHERE id = ? AND deleted_at IS NULL', [target_id]);
    authorId = post?.author_id;
  } else {
    const comment = db.get('SELECT author_id FROM comments WHERE id = ?', [target_id]);
    authorId = comment?.author_id;
  }

  if (authorId && authorId !== parseInt(userId)) {
    awardPoints(authorId, 'receive_like', target_type, target_id);
    createLikeNotification(target_type, target_id, parseInt(userId));
  }

  res.json({ success: true, liked: true });
});

// 取消点赞
router.delete('/', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  const { target_type, target_id } = req.body;
  if (!target_type || !target_id) {
    return res.status(400).json({ error: '参数错误' });
  }

  db.run(
    'DELETE FROM likes WHERE user_id = ? AND target_type = ? AND target_id = ?',
    [userId, target_type, target_id]
  );

  res.json({ success: true, liked: false });
});

// 检查是否已点赞
router.get('/check', (req, res) => {
  const userId = req.headers['x-user-id'];
  const { target_type, target_id } = req.query;

  if (!userId) {
    return res.json({ liked: false });
  }

  const existing = db.get(
    'SELECT * FROM likes WHERE user_id = ? AND target_type = ? AND target_id = ?',
    [userId, target_type, target_id]
  );

  res.json({ liked: !!existing });
});

module.exports = router;