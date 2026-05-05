const express = require('express');
const router = express.Router();
const { db, saveDatabase } = require('../database');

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

  const user = db.get('SELECT id, username, nickname, role, is_banned, avatar FROM users WHERE id = ?', [userId]);
  if (!user) {
    return res.status(404).json({ error: '用户不存在' });
  }

  res.json(user);
});

// 更新当前用户资料（昵称、头像）
router.put('/me', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  const { nickname, avatar } = req.body;

  // 验证昵称
  if (nickname) {
    if (nickname.length < 2 || nickname.length > 20) {
      return res.status(400).json({ error: '昵称长度需在2-20个字符之间' });
    }
    // 检查昵称是否已被其他人使用
    const existing = db.get('SELECT id FROM users WHERE nickname = ? AND id != ?', [nickname, parseInt(userId)]);
    if (existing) {
      return res.status(400).json({ error: '昵称已被使用' });
    }
  }

  // 获取当前用户信息
  const currentUser = db.get('SELECT nickname, avatar FROM users WHERE id = ?', [parseInt(userId)]);
  if (!currentUser) {
    return res.status(404).json({ error: '用户不存在' });
  }

  // 使用传入值或保留原值
  const newNickname = nickname || currentUser.nickname;
  const newAvatar = avatar || currentUser.avatar;

  // 更新用户信息
  db._db.run('UPDATE users SET nickname = ?, avatar = ? WHERE id = ?', [newNickname, newAvatar, parseInt(userId)]);
  saveDatabase();

  const updated = db.get('SELECT id, username, nickname, role, avatar FROM users WHERE id = ?', [parseInt(userId)]);
  res.json({ success: true, message: '资料已更新', data: updated });
});

module.exports = router;