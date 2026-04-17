const express = require('express');
const router = express.Router();
const { db } = require('../database');

// 热帖阈值配置
const HOT_POST_THRESHOLD = {
  comment_count: 50,
  view_count: 1000
};

// 获取热帖列表（管理员）
router.get('/hot', (req, res) => {
  const userId = req.headers['x-user-id'];
  const user = db.get('SELECT role FROM users WHERE id = ?', [userId]);

  if (!user || user.role !== 'admin') {
    return res.status(403).json({ error: '无权限' });
  }

  const hotPosts = db.all(`
    SELECT p.id, p.title, p.view_count,
           (SELECT COUNT(*) FROM comments WHERE post_id = p.id) as comment_count,
           p.created_at,
           CASE WHEN (SELECT COUNT(*) FROM comments WHERE post_id = p.id) >= ? OR p.view_count >= ? THEN 1 ELSE 0 END as is_hot
    FROM posts p
    WHERE p.deleted_at IS NULL
    ORDER BY comment_count DESC, view_count DESC
    LIMIT 20
  `, [HOT_POST_THRESHOLD.comment_count, HOT_POST_THRESHOLD.view_count]);

  res.json(hotPosts);
});

// 获取预警帖子（评论数或浏览数超过阈值）
router.get('/alerts', (req, res) => {
  const userId = req.headers['x-user-id'];
  const user = db.get('SELECT role FROM users WHERE id = ?', [userId]);

  if (!user || user.role !== 'admin') {
    return res.status(403).json({ error: '无权限' });
  }

  const alerts = db.all(`
    SELECT p.id, p.title, p.view_count,
           (SELECT COUNT(*) FROM comments WHERE post_id = p.id) as comment_count,
           p.created_at,
           CASE
             WHEN (SELECT COUNT(*) FROM comments WHERE post_id = p.id) >= ? THEN '评论数达到阈值'
             WHEN p.view_count >= ? THEN '浏览数达到阈值'
           END as alert_reason
    FROM posts p
    WHERE p.deleted_at IS NULL
      AND ((SELECT COUNT(*) FROM comments WHERE post_id = p.id) >= ? OR p.view_count >= ?)
    ORDER BY comment_count DESC, view_count DESC
  `, [HOT_POST_THRESHOLD.comment_count, HOT_POST_THRESHOLD.view_count, HOT_POST_THRESHOLD.comment_count, HOT_POST_THRESHOLD.view_count]);

  res.json(alerts);
});

module.exports = router;