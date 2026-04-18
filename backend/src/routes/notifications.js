const express = require('express');
const router = express.Router();
const { db } = require('../database');

// 获取通知列表
router.get('/', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;
  const offset = (page - 1) * limit;

  const notifications = db.all(`
    SELECT n.*,
           p.title as post_title,
           CASE WHEN n.trigger_user_id IS NULL THEN '匿名用户' ELSE u.nickname END as trigger_user_name
    FROM notifications n
    LEFT JOIN posts p ON n.post_id = p.id
    LEFT JOIN users u ON n.trigger_user_id = u.id
    WHERE n.user_id = ?
    ORDER BY n.created_at DESC
    LIMIT ? OFFSET ?
  `, [parseInt(userId), limit, offset]);

  // 获取总数
  const totalResult = db.get('SELECT COUNT(*) as total FROM notifications WHERE user_id = ?', [parseInt(userId)]);
  const total = totalResult?.total || 0;

  res.json({ notifications, total, page, limit });
});

// 获取未读通知数量
router.get('/unread-count', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  const result = db.get('SELECT COUNT(*) as count FROM notifications WHERE user_id = ? AND is_read = 0', [parseInt(userId)]);
  res.json({ count: result?.count || 0 });
});

// 标记单条通知已读
router.put('/:id/read', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  const notification = db.get('SELECT * FROM notifications WHERE id = ? AND user_id = ?', [req.params.id, parseInt(userId)]);
  if (!notification) {
    return res.status(404).json({ error: '通知不存在' });
  }

  db.run('UPDATE notifications SET is_read = 1 WHERE id = ?', [req.params.id]);
  res.json({ success: true });
});

// 标记全部已读
router.put('/read-all', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  db.run('UPDATE notifications SET is_read = 1 WHERE user_id = ?', [parseInt(userId)]);
  res.json({ success: true });
});

module.exports = router;