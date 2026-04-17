const express = require('express');
const router = express.Router();
const { db } = require('../database');

// 模拟登录
router.post('/login', (req, res) => {
  const { username } = req.body;

  if (!username) {
    return res.status(400).json({ error: '请输入用户名' });
  }

  // 查找用户
  const user = db.get('SELECT * FROM users WHERE username = ?', [username]);

  if (user) {
    res.json({
      success: true,
      user: {
        id: user.id,
        username: user.username,
        nickname: user.nickname,
        avatar: user.avatar,
        role: user.role
      }
    });
  } else {
    // 自动创建新用户
    const result = db.run('INSERT INTO users (username, nickname) VALUES (?, ?)', [username, username]);
    const newUser = db.get('SELECT * FROM users WHERE id = ?', [result.lastInsertRowid]);
    res.json({
      success: true,
      user: {
        id: newUser.id,
        username: newUser.username,
        nickname: newUser.nickname,
        avatar: newUser.avatar,
        role: newUser.role
      }
    });
  }
});

// 获取当前用户信息
router.get('/me', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    return res.status(401).json({ error: '未登录' });
  }

  const user = db.get('SELECT * FROM users WHERE id = ?', [userId]);
  if (!user) {
    return res.status(404).json({ error: '用户不存在' });
  }

  res.json({
    id: user.id,
    username: user.username,
    nickname: user.nickname,
    avatar: user.avatar,
    role: user.role
  });
});

// 获取所有用户列表（用于模拟登录选择）
router.get('/users', (req, res) => {
  const users = db.all('SELECT id, username, nickname, avatar, role FROM users');
  res.json(users);
});

module.exports = router;