const express = require('express');
const router = express.Router();
const { db, saveDatabase } = require('../database');

// 提交举报
router.post('/', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  const { target_type, target_id, reason, notes } = req.body;

  if (!target_type || !target_id || !reason) {
    return res.status(400).json({ error: '举报信息不完整' });
  }

  if (!['post', 'comment'].includes(target_type)) {
    return res.status(400).json({ error: '无效的举报对象类型' });
  }

  if (!['spam', 'abuse', 'adult', 'political', 'other'].includes(reason)) {
    return res.status(400).json({ error: '无效的举报原因' });
  }

  // 检查是否已举报
  const existing = db.get(`
    SELECT id FROM reports
    WHERE reporter_id = ? AND target_type = ? AND target_id = ?
  `, [parseInt(userId), target_type, parseInt(target_id)]);

  if (existing) {
    return res.status(400).json({ error: '您已举报过此内容' });
  }

  // 验证举报对象是否存在
  if (target_type === 'post') {
    const post = db.get('SELECT id FROM posts WHERE id = ? AND deleted_at IS NULL', [parseInt(target_id)]);
    if (!post) {
      return res.status(404).json({ error: '帖子不存在' });
    }
  } else {
    const comment = db.get('SELECT id FROM comments WHERE post_id = ?', [parseInt(target_id)]);
    if (!comment) {
      return res.status(404).json({ error: '评论不存在' });
    }
  }

  try {
    db.run(`
      INSERT INTO reports (reporter_id, target_type, target_id, reason, notes)
      VALUES (?, ?, ?, ?, ?)
    `, [parseInt(userId), target_type, parseInt(target_id), reason, notes || '']);
    saveDatabase();
    res.json({ success: true, message: '举报已提交，我们会尽快处理' });
  } catch (e) {
    res.status(500).json({ error: '提交失败' });
  }
});

// 获取举报列表（管理员）
router.get('/', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  const user = db.get('SELECT role FROM users WHERE id = ?', [parseInt(userId)]);
  if (!user || user.role !== 'admin') {
    return res.status(403).json({ error: '无权限访问' });
  }

  const status = req.query.status || '';
  const reason = req.query.reason || '';
  const targetType = req.query.target_type || '';
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;
  const offset = (page - 1) * limit;

  let whereClause = '1=1';
  const params = [];

  if (status) {
    whereClause += ' AND r.status = ?';
    params.push(status);
  }
  if (reason) {
    whereClause += ' AND r.reason = ?';
    params.push(reason);
  }
  if (targetType) {
    whereClause += ' AND r.target_type = ?';
    params.push(targetType);
  }

  const reports = db.all(`
    SELECT r.*,
           ru.nickname as reporter_name,
           CASE WHEN r.target_type = 'post' THEN p.title ELSE '评论' END as target_title,
           CASE WHEN r.target_type = 'post' THEN pu.nickname ELSE cu.nickname END as target_author_name,
           CASE WHEN r.target_type = 'post' THEN p.is_anonymous ELSE c.is_anonymous END as target_is_anonymous,
           CASE WHEN r.target_type = 'post' THEN r.target_id ELSE c.post_id END as post_id,
           CASE WHEN r.target_type = 'post' THEN NULL ELSE c.content END as target_content_preview
    FROM reports r
    LEFT JOIN users ru ON r.reporter_id = ru.id
    LEFT JOIN posts p ON r.target_type = 'post' AND r.target_id = p.id
    LEFT JOIN users pu ON p.author_id = pu.id
    LEFT JOIN comments c ON r.target_type = 'comment' AND r.target_id = c.id
    LEFT JOIN users cu ON c.author_id = cu.id
    WHERE ${whereClause}
    ORDER BY r.created_at DESC
    LIMIT ? OFFSET ?
  `, [...params, limit, offset]);

  const totalResult = db.get(`SELECT COUNT(*) as total FROM reports r WHERE ${whereClause}`, params);
  const total = totalResult?.total || 0;

  res.json({ success: true, data: { reports, pagination: { page, limit, total } } });
});

// 获取举报详情（管理员）
router.get('/:id', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  const user = db.get('SELECT role FROM users WHERE id = ?', [parseInt(userId)]);
  if (!user || user.role !== 'admin') {
    return res.status(403).json({ error: '无权限访问' });
  }

  const id = parseInt(req.params.id);
  const report = db.get(`
    SELECT r.*,
           ru.nickname as reporter_name,
           CASE WHEN r.target_type = 'post' THEN p.title ELSE '评论内容' END as target_title,
           CASE WHEN r.target_type = 'post' THEN p.content ELSE c.content END as target_content,
           CASE WHEN r.target_type = 'post' THEN p.is_anonymous ELSE c.is_anonymous END as target_is_anonymous,
           hu.nickname as handler_name
    FROM reports r
    LEFT JOIN users ru ON r.reporter_id = ru.id
    LEFT JOIN posts p ON r.target_type = 'post' AND r.target_id = p.id
    LEFT JOIN comments c ON r.target_type = 'comment' AND r.target_id = c.id
    LEFT JOIN users hu ON r.handler_id = hu.id
    WHERE r.id = ?
  `, [id]);

  if (!report) {
    return res.status(404).json({ error: '举报不存在' });
  }

  res.json({ success: true, data: report });
});

// 处理举报（管理员）
router.put('/:id/process', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  const user = db.get('SELECT role FROM users WHERE id = ?', [parseInt(userId)]);
  if (!user || user.role !== 'admin') {
    return res.status(403).json({ error: '无权限访问' });
  }

  const id = parseInt(req.params.id);
  const { result, notes } = req.body;

  if (!['deleted', 'ignored', 'banned'].includes(result)) {
    return res.status(400).json({ error: '无效的处理结果' });
  }

  const report = db.get('SELECT * FROM reports WHERE id = ?', [id]);
  if (!report) {
    return res.status(404).json({ error: '举报不存在' });
  }

  // 执行处理操作
  if (result === 'deleted') {
    if (report.target_type === 'post') {
      db.run('UPDATE posts SET deleted_at = CURRENT_TIMESTAMP WHERE id = ?', [report.target_id]);
    } else {
      db.run('DELETE FROM comments WHERE id = ?', [report.target_id]);
    }
  } else if (result === 'banned') {
    // 封禁用户
    if (report.target_type === 'post') {
      const post = db.get('SELECT author_id FROM posts WHERE id = ?', [report.target_id]);
      if (post) {
        db.run('UPDATE users SET is_banned = 1 WHERE id = ?', [post.author_id]);
      }
      db.run('UPDATE posts SET deleted_at = CURRENT_TIMESTAMP WHERE id = ?', [report.target_id]);
    } else {
      const comment = db.get('SELECT author_id FROM comments WHERE id = ?', [report.target_id]);
      if (comment) {
        db.run('UPDATE users SET is_banned = 1 WHERE id = ?', [comment.author_id]);
      }
      db.run('DELETE FROM comments WHERE id = ?', [report.target_id]);
    }
  }

  // 更新举报状态
  db.run(`
    UPDATE reports
    SET status = 'resolved', handler_id = ?, handled_at = CURRENT_TIMESTAMP, handle_result = ?, handle_notes = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `, [parseInt(userId), result, notes || '', id]);
  saveDatabase();

  res.json({
    success: true,
    message: '举报已处理',
    data: { result, action_taken: getActionResultText(result) }
  });
});

function getActionResultText(result) {
  const actions = {
    'deleted': '被举报内容已被删除',
    'ignored': '举报已被忽略，内容保留',
    'banned': '发布者已被封禁，内容已删除'
  };
  return actions[result] || '';
}

// 获取我的举报记录
router.get('/my', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  const reports = db.all(`
    SELECT r.*,
           CASE WHEN r.target_type = 'post' THEN p.title ELSE '评论' END as target_title
    FROM reports r
    LEFT JOIN posts p ON r.target_type = 'post' AND r.target_id = p.id
    WHERE r.reporter_id = ?
    ORDER BY r.created_at DESC
  `, [parseInt(userId)]);

  res.json({ success: true, data: { reports } });
});

// 获取举报统计（管理员）
router.get('/stats', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  const user = db.get('SELECT role FROM users WHERE id = ?', [parseInt(userId)]);
  if (!user || user.role !== 'admin') {
    return res.status(403).json({ error: '无权限访问' });
  }

  const total = db.get('SELECT COUNT(*) as total FROM reports');
  const pending = db.get('SELECT COUNT(*) as count FROM reports WHERE status = "pending"');
  const resolved = db.get('SELECT COUNT(*) as count FROM reports WHERE status = "resolved"');
  const dismissed = db.get('SELECT COUNT(*) as count FROM reports WHERE status = "dismissed"');
  const byReason = db.all('SELECT reason, COUNT(*) as count FROM reports GROUP BY reason');

  res.json({
    success: true,
    data: {
      total: total?.total || 0,
      pending: pending?.count || 0,
      resolved: resolved?.count || 0,
      dismissed: dismissed?.count || 0,
      by_reason: byReason
    }
  });
});

module.exports = router;