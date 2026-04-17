const express = require('express');
const router = express.Router();
const { db } = require('../database');

// 获取用户列表（管理员）
router.get('/', (req, res) => {
  const userId = req.headers['x-user-id'];
  const user = db.get('SELECT role FROM users WHERE id = ?', [userId]);

  if (!user || user.role !== 'admin') {
    return res.status(403).json({ error: '无权限' });
  }

  const users = db.all(`
    SELECT id, username, nickname, role, is_banned, created_at
    FROM users
    ORDER BY created_at DESC
  `);

  res.json(users);
});

// 设置用户禁言状态（管理员）
router.put('/:id/ban', (req, res) => {
  const userId = req.headers['x-user-id'];
  const user = db.get('SELECT role FROM users WHERE id = ?', [userId]);

  if (!user || user.role !== 'admin') {
    return res.status(403).json({ error: '无权限' });
  }

  const { is_banned } = req.body;
  const targetId = req.params.id;

  // 不能禁言管理员
  const targetUser = db.get('SELECT role FROM users WHERE id = ?', [targetId]);
  if (!targetUser) {
    return res.status(404).json({ error: '用户不存在' });
  }
  if (targetUser.role === 'admin') {
    return res.status(403).json({ error: '不能禁言管理员' });
  }

  db.run('UPDATE users SET is_banned = ? WHERE id = ?', [is_banned ? 1 : 0, targetId]);
  const updated = db.get('SELECT id, username, nickname, role, is_banned FROM users WHERE id = ?', [targetId]);

  res.json(updated);
});

// 获取当前用户状态
router.get('/me', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  const user = db.get('SELECT id, username, nickname, role, is_banned FROM users WHERE id = ?', [userId]);
  if (!user) {
    return res.status(404).json({ error: '用户不存在' });
  }

  res.json(user);
});

module.exports = router;