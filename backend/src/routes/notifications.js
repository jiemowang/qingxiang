const express = require('express');
const router = express.Router();
const { db, saveDatabase } = require('../database');

// 获取通知列表
router.get('/', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;
  const offset = (page - 1) * limit;

  // 获取用户的通知设置
  const settings = db.get('SELECT * FROM notification_settings WHERE user_id = ?', [parseInt(userId)]);
  const enabledTypes = settings ? {
    mention: settings.enable_mention !== 0,
    reply: settings.enable_reply !== 0,
    like: settings.enable_like !== 0,
    system: settings.enable_system !== 0,
    sentiment: settings.enable_sentiment !== 0
  } : { mention: true, reply: true, like: true, system: true, sentiment: true };

  // 构建类型过滤条件
  const typeConditions = [];
  if (enabledTypes.mention) typeConditions.push("n.type = 'mention'");
  if (enabledTypes.reply) typeConditions.push("n.type = 'reply'");
  if (enabledTypes.like) typeConditions.push("n.type = 'like'");
  if (enabledTypes.system) typeConditions.push("n.type = 'system'");
  if (enabledTypes.sentiment) typeConditions.push("n.type = 'sentiment'");

  const typeFilter = typeConditions.length > 0 ? `AND (${typeConditions.join(' OR ')})` : '';

  const notifications = db.all(`
    SELECT n.*,
           p.title as post_title,
           CASE WHEN n.trigger_user_id IS NULL THEN '系统' ELSE u.nickname END as trigger_user_name
    FROM notifications n
    LEFT JOIN posts p ON n.post_id = p.id
    LEFT JOIN users u ON n.trigger_user_id = u.id
    WHERE n.user_id = ? ${typeFilter}
    ORDER BY n.created_at DESC
    LIMIT ? OFFSET ?
  `, [parseInt(userId), limit, offset]);

  // 获取总数
  const totalResult = db.get(`SELECT COUNT(*) as total FROM notifications n WHERE n.user_id = ? ${typeFilter}`, [parseInt(userId)]);
  const total = totalResult?.total || 0;

  res.json({ notifications, total, page, limit, settings: enabledTypes });
});

// 获取未读通知数量
router.get('/unread-count', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  // 获取用户的通知设置
  const settings = db.get('SELECT * FROM notification_settings WHERE user_id = ?', [parseInt(userId)]);
  const enabledTypes = settings ? {
    mention: settings.enable_mention !== 0,
    reply: settings.enable_reply !== 0,
    like: settings.enable_like !== 0,
    system: settings.enable_system !== 0,
    sentiment: settings.enable_sentiment !== 0
  } : { mention: true, reply: true, like: true, system: true, sentiment: true };

  const typeConditions = [];
  if (enabledTypes.mention) typeConditions.push("type = 'mention'");
  if (enabledTypes.reply) typeConditions.push("type = 'reply'");
  if (enabledTypes.like) typeConditions.push("type = 'like'");
  if (enabledTypes.system) typeConditions.push("type = 'system'");
  if (enabledTypes.sentiment) typeConditions.push("type = 'sentiment'");

  const typeFilter = typeConditions.length > 0 ? `AND (${typeConditions.join(' OR ')})` : '';

  const result = db.get(`SELECT COUNT(*) as count FROM notifications WHERE user_id = ? AND is_read = 0 ${typeFilter}`, [parseInt(userId)]);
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

// ===== 系统全员通知（管理员） =====

// 发布全员通知
router.post('/broadcast', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  const user = db.get('SELECT role FROM users WHERE id = ?', [parseInt(userId)]);
  if (!user || user.role !== 'admin') {
    return res.status(403).json({ error: '无权限发布全员通知' });
  }

  const { title, content } = req.body;
  if (!title || !content) {
    return res.status(400).json({ error: '标题和内容不能为空' });
  }

  // 获取所有用户ID
  const users = db.all('SELECT id FROM users');

  // 为每个用户创建系统通知
  for (const u of users) {
    db.run(`
      INSERT INTO notifications (user_id, type, title, content, trigger_user_id)
      VALUES (?, 'system', ?, ?, ?)
    `, [u.id, title, content, parseInt(userId)]);
  }
  saveDatabase();

  res.json({ success: true, message: '全员通知已发布', recipients: users.length });
});

// 获取全员通知历史（管理员）
router.get('/broadcast/history', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  const user = db.get('SELECT role FROM users WHERE id = ?', [parseInt(userId)]);
  if (!user || user.role !== 'admin') {
    return res.status(403).json({ error: '无权限访问' });
  }

  // 获取所有系统通知（按内容分组，避免重复显示）
  const broadcasts = db.all(`
    SELECT DISTINCT title, content, created_at, u.nickname as author_name
    FROM notifications n
    LEFT JOIN users u ON n.trigger_user_id = u.id
    WHERE n.type = 'system'
    ORDER BY n.created_at DESC
    LIMIT 50
  `);

  res.json({ success: true, data: broadcasts });
});

// ===== 通知设置 =====

// 获取用户通知设置
router.get('/settings', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  let settings = db.get('SELECT * FROM notification_settings WHERE user_id = ?', [parseInt(userId)]);

  // 如果没有设置记录，创建默认设置
  if (!settings) {
    db.run(`
      INSERT INTO notification_settings (user_id, enable_mention, enable_reply, enable_like, enable_system, enable_sentiment)
      VALUES (?, 1, 1, 1, 1, 1)
    `, [parseInt(userId)]);
    saveDatabase();
    settings = {
      user_id: parseInt(userId),
      enable_mention: 1,
      enable_reply: 1,
      enable_like: 1,
      enable_system: 1,
      enable_sentiment: 1
    };
  }

  res.json({ success: true, data: settings });
});

// 更新用户通知设置
router.put('/settings', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  const { enable_mention, enable_reply, enable_like, enable_system, enable_sentiment } = req.body;

  db.run(`
    UPDATE notification_settings
    SET enable_mention = ?, enable_reply = ?, enable_like = ?, enable_system = ?, enable_sentiment = ?
    WHERE user_id = ?
  `, [
    enable_mention ? 1 : 0,
    enable_reply ? 1 : 0,
    enable_like ? 1 : 0,
    enable_system ? 1 : 0,
    enable_sentiment ? 1 : 0,
    parseInt(userId)
  ]);
  saveDatabase();

  res.json({ success: true, message: '通知设置已更新' });
});

module.exports = router;