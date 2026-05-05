const express = require('express');
const router = express.Router();
const { db, saveDatabase } = require('../database');

// ====== 舆情阈值管理 ======

// 获取舆情阈值配置
router.get('/thresholds', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  const user = db.get('SELECT role FROM users WHERE id = ?', [parseInt(userId)]);
  if (!user || user.role !== 'admin') {
    return res.status(403).json({ error: '无权限访问' });
  }

  const thresholds = db.all('SELECT * FROM sentiment_thresholds ORDER BY id');
  res.json({ success: true, data: { thresholds } });
});

// 更新舆情阈值配置
router.put('/thresholds/:type', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  const user = db.get('SELECT role FROM users WHERE id = ?', [parseInt(userId)]);
  if (!user || user.role !== 'admin') {
    return res.status(403).json({ error: '无权限访问' });
  }

  const type = req.params.type;
  const { threshold, is_enabled, notify_admin } = req.body;

  db.run(`
    UPDATE sentiment_thresholds
    SET threshold = COALESCE(?, threshold),
        is_enabled = COALESCE(?, is_enabled),
        notify_admin = COALESCE(?, notify_admin),
        updated_at = CURRENT_TIMESTAMP
    WHERE type = ?
  `, [threshold, is_enabled, notify_admin, type]);
  saveDatabase();

  res.json({ success: true, message: '阈值配置已更新' });
});

// 检查舆情帖子是否触发阈值预警
const checkSentimentThreshold = (postId, viewCount, commentCount, likeCount) => {
  const thresholds = db.all('SELECT * FROM sentiment_thresholds WHERE is_enabled = 1 AND notify_admin = 1');

  const triggered = [];
  thresholds.forEach(t => {
    let value;
    if (t.type === 'view_count') value = viewCount;
    else if (t.type === 'comment_count') value = commentCount;
    else if (t.type === 'like_count') value = likeCount;

    if (value >= t.threshold) {
      triggered.push({ type: t.type, threshold: t.threshold, value });
    }
  });

  // 如果触发阈值，通知所有管理员
  if (triggered.length > 0) {
    const admins = db.all('SELECT id FROM users WHERE role = "admin"');
    const post = db.get('SELECT title FROM posts WHERE id = ?', [postId]);

    admins.forEach(admin => {
      db.run(`
        INSERT INTO notifications (user_id, type, title, content, post_id)
        VALUES (?, 'sentiment_alert', ?, ?, ?)
      `, [
        admin.id,
        '舆情帖子热度预警',
        `帖子《${post?.title || '未知'}》热度达到阈值：${triggered.map(t => `${t.type}=${t.value}`).join(', ')}`,
        postId
      ]);
    });
    saveDatabase();
  }

  return triggered;
};

// ====== 舆情关键词管理 ======

// 获取舆情关键词列表
router.get('/keywords', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  // 检查管理员权限
  const user = db.get('SELECT role FROM users WHERE id = ?', [parseInt(userId)]);
  if (!user || user.role !== 'admin') {
    return res.status(403).json({ error: '无权限访问' });
  }

  const keywords = db.all(`
    SELECT * FROM sentiment_keywords
    WHERE deleted_at IS NULL
    ORDER BY severity DESC, created_at DESC
  `);

  res.json({ success: true, data: { keywords } });
});

// 创建舆情关键词
router.post('/keywords', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  const user = db.get('SELECT role FROM users WHERE id = ?', [parseInt(userId)]);
  if (!user || user.role !== 'admin') {
    return res.status(403).json({ error: '无权限访问' });
  }

  const { keyword, category, severity, pattern } = req.body;
  if (!keyword) {
    return res.status(400).json({ error: '关键词不能为空' });
  }

  try {
    db.run(`
      INSERT INTO sentiment_keywords (keyword, category, severity, pattern)
      VALUES (?, ?, ?, ?)
    `, [keyword, category || 'other', severity || 'medium', pattern || keyword]);
    saveDatabase();
    res.json({ success: true, message: '关键词已创建' });
  } catch (e) {
    res.status(500).json({ error: '创建失败' });
  }
});

// 更新舆情关键词
router.put('/keywords/:id', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  const user = db.get('SELECT role FROM users WHERE id = ?', [parseInt(userId)]);
  if (!user || user.role !== 'admin') {
    return res.status(403).json({ error: '无权限访问' });
  }

  const { keyword, category, severity, pattern, is_enabled } = req.body;
  const id = parseInt(req.params.id);

  try {
    db.run(`
      UPDATE sentiment_keywords
      SET keyword = COALESCE(?, keyword),
          category = COALESCE(?, category),
          severity = COALESCE(?, severity),
          pattern = COALESCE(?, pattern),
          is_enabled = COALESCE(?, is_enabled),
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `, [keyword, category, severity, pattern, is_enabled, id]);
    saveDatabase();
    res.json({ success: true, message: '关键词已更新' });
  } catch (e) {
    res.status(500).json({ error: '更新失败' });
  }
});

// 删除舆情关键词（软删除）
router.delete('/keywords/:id', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  const user = db.get('SELECT role FROM users WHERE id = ?', [parseInt(userId)]);
  if (!user || user.role !== 'admin') {
    return res.status(403).json({ error: '无权限访问' });
  }

  const id = parseInt(req.params.id);
  db.run('UPDATE sentiment_keywords SET deleted_at = CURRENT_TIMESTAMP WHERE id = ?', [id]);
  saveDatabase();
  res.json({ success: true, message: '关键词已删除' });
});

// ====== 舆情帖子管理 ======

// 获取舆情帖子列表
router.get('/posts', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  const user = db.get('SELECT role FROM users WHERE id = ?', [parseInt(userId)]);
  if (!user || user.role !== 'admin') {
    return res.status(403).json({ error: '无权限访问' });
  }

  const status = req.query.status || '';
  const severity = req.query.severity || '';
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;
  const offset = (page - 1) * limit;

  let whereClause = '1=1';
  const params = [];

  if (status) {
    whereClause += ' AND sp.status = ?';
    params.push(status);
  }
  if (severity) {
    whereClause += ' AND sp.severity = ?';
    params.push(severity);
  }

  const posts = db.all(`
    SELECT sp.*, p.title, p.content, p.view_count,
           (SELECT COUNT(*) FROM comments WHERE post_id = p.id) as comment_count,
           (SELECT COUNT(*) FROM likes WHERE target_type = 'post' AND target_id = p.id) as like_count,
           CASE WHEN p.is_anonymous = 1 THEN '匿名用户' ELSE u.nickname END as author_name,
           u.id as author_id
    FROM sentiment_posts sp
    JOIN posts p ON sp.post_id = p.id
    LEFT JOIN users u ON p.author_id = u.id
    WHERE ${whereClause}
    ORDER BY sp.severity DESC, sp.created_at DESC
    LIMIT ? OFFSET ?
  `, [...params, limit, offset]);

  // 检查阈值预警（仅检查待处理和已确认状态的帖子）
  posts.forEach(post => {
    if (post.status === 'pending' || post.status === 'confirmed') {
      checkSentimentThreshold(post.post_id, post.view_count, post.comment_count, post.like_count);
    }
  });

  const totalResult = db.get(`
    SELECT COUNT(*) as total FROM sentiment_posts sp WHERE ${whereClause}
  `, params);
  const total = totalResult?.total || 0;

  res.json({ success: true, data: { posts, pagination: { page, limit, total } } });
});

// 获取舆情帖子详情
router.get('/posts/:id', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  const user = db.get('SELECT role FROM users WHERE id = ?', [parseInt(userId)]);
  if (!user || user.role !== 'admin') {
    return res.status(403).json({ error: '无权限访问' });
  }

  const id = parseInt(req.params.id);
  const post = db.get(`
    SELECT sp.*, p.title, p.content, p.view_count,
           (SELECT COUNT(*) FROM comments WHERE post_id = p.id) as comment_count,
           CASE WHEN p.is_anonymous = 1 THEN '匿名用户' ELSE u.nickname END as author_name
    FROM sentiment_posts sp
    JOIN posts p ON sp.post_id = p.id
    LEFT JOIN users u ON p.author_id = u.id
    WHERE sp.id = ?
  `, [id]);

  if (!post) {
    return res.status(404).json({ error: '舆情帖子不存在' });
  }

  res.json({ success: true, data: post });
});

// 处理舆情帖子
router.put('/posts/:id/process', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  const user = db.get('SELECT role FROM users WHERE id = ?', [parseInt(userId)]);
  if (!user || user.role !== 'admin') {
    return res.status(403).json({ error: '无权限访问' });
  }

  const id = parseInt(req.params.id);
  const { action, notes } = req.body;

  if (!['confirmed', 'dismissed', 'resolved'].includes(action)) {
    return res.status(400).json({ error: '无效的处理操作' });
  }

  db.run(`
    UPDATE sentiment_posts
    SET status = ?, reviewed_by = ?, reviewed_at = CURRENT_TIMESTAMP, review_notes = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `, [action, parseInt(userId), notes || '', id]);
  saveDatabase();

  // 如果确认舆情，通知帖子作者（如果不是匿名）
  if (action === 'confirmed') {
    const sp = db.get('SELECT sp.post_id, p.author_id, p.is_anonymous FROM sentiment_posts sp JOIN posts p ON sp.post_id = p.id WHERE sp.id = ?', [id]);
    if (sp && sp.is_anonymous === 0) {
      db.run(`
        INSERT INTO notifications (user_id, type, content, post_id, trigger_user_id)
        VALUES (?, 'sentiment', '您的帖子被标记为舆情内容，请留意', ?, ?)
      `, [sp.author_id, sp.post_id, parseInt(userId)]);
      saveDatabase();
    }
  }

  res.json({ success: true, message: '舆情帖子已处理', data: { status: action } });
});

// 获取舆情统计
router.get('/stats', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  const user = db.get('SELECT role FROM users WHERE id = ?', [parseInt(userId)]);
  if (!user || user.role !== 'admin') {
    return res.status(403).json({ error: '无权限访问' });
  }

  const totalCount = db.get('SELECT COUNT(*) as total FROM sentiment_posts');
  const byStatus = db.all('SELECT status, COUNT(*) as count FROM sentiment_posts GROUP BY status');
  const bySeverity = db.all('SELECT severity, COUNT(*) as count FROM sentiment_posts GROUP BY severity');
  const byCategory = db.all(`
    SELECT sk.category, COUNT(sp.id) as count
    FROM sentiment_keywords sk
    LEFT JOIN sentiment_posts sp ON sp.keyword_ids LIKE '%' || sk.id || '%'
    WHERE sk.deleted_at IS NULL
    GROUP BY sk.category
  `);

  res.json({
    success: true,
    data: {
      total_count: totalCount?.total || 0,
      by_status: byStatus,
      by_severity: bySeverity,
      by_category: byCategory
    }
  });
});

module.exports = router;