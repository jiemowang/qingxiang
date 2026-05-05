const express = require('express');
const router = express.Router();
const { db } = require('../database');

// 获取核心指标概览
router.get('/overview', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  const user = db.get('SELECT role FROM users WHERE id = ?', [parseInt(userId)]);
  if (!user || user.role !== 'admin') {
    return res.status(403).json({ error: '无权限访问' });
  }

  const totalUsers = db.get('SELECT COUNT(*) as total FROM users');
  const totalPosts = db.get('SELECT COUNT(*) as total FROM posts WHERE deleted_at IS NULL');
  const totalComments = db.get('SELECT COUNT(*) as total FROM comments');
  const totalLikes = db.get('SELECT COUNT(*) as total FROM likes');

  const today = new Date().toISOString().split('T')[0];
  const weekStart = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

  const activeUsersToday = db.get(`
    SELECT COUNT(DISTINCT author_id) as count FROM posts WHERE DATE(created_at) = ?
  `, [today]);

  const activeUsersWeek = db.get(`
    SELECT COUNT(DISTINCT author_id) as count FROM posts WHERE DATE(created_at) >= ?
  `, [weekStart]);

  const newPostsToday = db.get(`
    SELECT COUNT(*) as count FROM posts WHERE DATE(created_at) = ? AND deleted_at IS NULL
  `, [today]);

  const newCommentsToday = db.get(`
    SELECT COUNT(*) as count FROM comments WHERE DATE(created_at) = ?
  `, [today]);

  res.json({
    success: true,
    data: {
      total_users: totalUsers?.total || 0,
      total_posts: totalPosts?.total || 0,
      total_comments: totalComments?.total || 0,
      total_likes: totalLikes?.total || 0,
      active_users_today: activeUsersToday?.count || 0,
      active_users_week: activeUsersWeek?.count || 0,
      new_posts_today: newPostsToday?.count || 0,
      new_comments_today: newCommentsToday?.count || 0
    }
  });
});

// 获取帖子趋势
router.get('/posts/trend', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  const user = db.get('SELECT role FROM users WHERE id = ?', [parseInt(userId)]);
  if (!user || user.role !== 'admin') {
    return res.status(403).json({ error: '无权限访问' });
  }

  const range = req.query.range || 'week';
  let days = 7;
  if (range === 'month') days = 30;
  if (range === 'year') days = 365;

  const trend = [];
  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(Date.now() - i * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const posts = db.get(`
      SELECT COUNT(*) as count FROM posts WHERE DATE(created_at) = ? AND deleted_at IS NULL
    `, [date]);
    const comments = db.get(`
      SELECT COUNT(*) as count FROM comments WHERE DATE(created_at) = ?
    `, [date]);
    trend.push({
      date,
      posts: posts?.count || 0,
      comments: comments?.count || 0
    });
  }

  const summary = db.get(`
    SELECT
      SUM(post_count) as total_posts,
      SUM(comment_count) as total_comments,
      AVG(post_count) as avg_posts
    FROM (
      SELECT
        DATE(created_at) as day,
        COUNT(*) as post_count,
        0 as comment_count
      FROM posts WHERE deleted_at IS NULL
      GROUP BY day
    )
  `);

  res.json({
    success: true,
    data: {
      trend,
      summary: {
        total_posts: trend.reduce((sum, t) => sum + t.posts, 0),
        total_comments: trend.reduce((sum, t) => sum + t.comments, 0),
        avg_posts_per_day: trend.length > 0 ? (trend.reduce((sum, t) => sum + t.posts, 0) / trend.length).toFixed(1) : 0
      }
    }
  });
});

// 获取用户活跃趋势
router.get('/users/trend', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  const user = db.get('SELECT role FROM users WHERE id = ?', [parseInt(userId)]);
  if (!user || user.role !== 'admin') {
    return res.status(403).json({ error: '无权限访问' });
  }

  const range = req.query.range || 'week';
  let days = 7;
  if (range === 'month') days = 30;

  const trend = [];
  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(Date.now() - i * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const activeUsers = db.get(`
      SELECT COUNT(DISTINCT author_id) as count FROM posts WHERE DATE(created_at) = ?
    `, [date]);
    const newUsers = db.get(`
      SELECT COUNT(*) as count FROM users WHERE DATE(created_at) = ?
    `, [date]);
    trend.push({
      date,
      active_users: activeUsers?.count || 0,
      new_users: newUsers?.count || 0
    });
  }

  res.json({ success: true, data: { trend } });
});

// 获取热门帖子排行
router.get('/posts/popular', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  const user = db.get('SELECT role FROM users WHERE id = ?', [parseInt(userId)]);
  if (!user || user.role !== 'admin') {
    return res.status(403).json({ error: '无权限访问' });
  }

  const type = req.query.type || 'views';
  const limit = parseInt(req.query.limit) || 10;

  let orderField = 'view_count DESC';
  if (type === 'comments') {
    orderField = 'comment_count DESC';
  } else if (type === 'likes') {
    orderField = 'like_count DESC';
  }

  const posts = db.all(`
    SELECT p.id, p.title, p.view_count, p.created_at,
           (SELECT COUNT(*) FROM comments WHERE post_id = p.id) as comment_count,
           (SELECT COUNT(*) FROM likes WHERE target_type = 'post' AND target_id = p.id) as like_count,
           CASE WHEN p.is_anonymous = 1 THEN '匿名用户' ELSE u.nickname END as author_name,
           u.id as author_id
    FROM posts p
    LEFT JOIN users u ON p.author_id = u.id
    WHERE p.deleted_at IS NULL
    ORDER BY ${orderField}
    LIMIT ?
  `, [limit]);

  res.json({ success: true, data: { posts } });
});

// 获取活跃用户排行
router.get('/users/active', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  const user = db.get('SELECT role FROM users WHERE id = ?', [parseInt(userId)]);
  if (!user || user.role !== 'admin') {
    return res.status(403).json({ error: '无权限访问' });
  }

  const type = req.query.type || 'posts';
  const limit = parseInt(req.query.limit) || 10;

  let selectField = 'posts_count';
  let orderField = 'posts_count DESC';

  if (type === 'comments') {
    selectField = 'comments_count';
    orderField = 'comments_count DESC';
  } else if (type === 'likes_received') {
    selectField = 'likes_received';
    orderField = 'likes_received DESC';
  }

  const users = db.all(`
    SELECT u.id, u.username, u.nickname, u.avatar,
           (SELECT COUNT(*) FROM posts WHERE author_id = u.id AND deleted_at IS NULL) as posts_count,
           (SELECT COUNT(*) FROM comments WHERE author_id = u.id) as comments_count,
           (SELECT COUNT(*) FROM likes l JOIN posts p ON l.target_id = p.id WHERE l.target_type = 'post' AND p.author_id = u.id) as likes_received
    FROM users u
    ORDER BY ${orderField}
    LIMIT ?
  `, [limit]);

  // 添加排名
  const rankedUsers = users.map((u, index) => ({
    rank: index + 1,
    ...u
  }));

  res.json({ success: true, data: { users: rankedUsers } });
});

// 获取版块统计
router.get('/categories', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  const user = db.get('SELECT role FROM users WHERE id = ?', [parseInt(userId)]);
  if (!user || user.role !== 'admin') {
    return res.status(403).json({ error: '无权限访问' });
  }

  const categories = db.all(`
    SELECT c.id, c.name,
           (SELECT COUNT(*) FROM posts WHERE category_id = c.id AND deleted_at IS NULL) as posts_count,
           (SELECT COUNT(*) FROM comments WHERE post_id IN (SELECT id FROM posts WHERE category_id = c.id)) as comments_count,
           (SELECT COUNT(DISTINCT author_id) FROM posts WHERE category_id = c.id) as active_users
    FROM categories c
    ORDER BY posts_count DESC
  `);

  res.json({ success: true, data: { categories } });
});

// 导出统计数据
router.get('/export', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  const user = db.get('SELECT role FROM users WHERE id = ?', [parseInt(userId)]);
  if (!user || user.role !== 'admin') {
    return res.status(403).json({ error: '无权限访问' });
  }

  // 获取各项统计数据
  const overview = {
    total_users: db.get('SELECT COUNT(*) as total FROM users')?.total || 0,
    total_posts: db.get('SELECT COUNT(*) as total FROM posts WHERE deleted_at IS NULL')?.total || 0,
    total_comments: db.get('SELECT COUNT(*) as total FROM comments')?.total || 0,
    total_likes: db.get('SELECT COUNT(*) as total FROM likes')?.total || 0
  };

  const today = new Date().toISOString().split('T')[0];
  const activeToday = db.get(`
    SELECT COUNT(DISTINCT author_id) as count FROM posts WHERE DATE(created_at) = ?
  `, [today])?.count || 0;

  const newPostsToday = db.get(`
    SELECT COUNT(*) as count FROM posts WHERE DATE(created_at) = ? AND deleted_at IS NULL
  `, [today])?.count || 0;

  // 热门帖子
  const popularPosts = db.all(`
    SELECT p.title, p.view_count,
           (SELECT COUNT(*) FROM comments WHERE post_id = p.id) as comment_count,
           (SELECT COUNT(*) FROM likes WHERE target_type = 'post' AND target_id = p.id) as like_count
    FROM posts p
    WHERE p.deleted_at IS NULL
    ORDER BY p.view_count DESC
    LIMIT 10
  `);

  // 活跃用户
  const activeUsers = db.all(`
    SELECT u.nickname,
           (SELECT COUNT(*) FROM posts WHERE author_id = u.id AND deleted_at IS NULL) as posts_count,
           (SELECT COUNT(*) FROM comments WHERE author_id = u.id) as comments_count
    FROM users u
    ORDER BY posts_count DESC
    LIMIT 10
  `);

  // 版块统计
  const categories = db.all(`
    SELECT c.name,
           (SELECT COUNT(*) FROM posts WHERE category_id = c.id AND deleted_at IS NULL) as posts_count
    FROM categories c
    ORDER BY posts_count DESC
  `);

  // 构建 CSV 内容
  let csv = `论坛数据统计报告
导出时间,${new Date().toLocaleString('zh-CN')}

=== 核心指标 ===
指标,数值
用户总数,${overview.total_users}
帖子总数,${overview.total_posts}
评论总数,${overview.total_comments}
点赞总数,${overview.total_likes}
今日活跃用户,${activeToday}
今日新帖,${newPostsToday}

=== 热门帖子 TOP10 ===
排名,标题,浏览数,评论数,点赞数
`;

  popularPosts.forEach((p, i) => {
    csv += `${i + 1},"${p.title}",${p.view_count},${p.comment_count},${p.like_count}\n`;
  });

  csv += `\n=== 活跃用户 TOP10 ===
排名,用户名,帖子数,评论数
`;

  activeUsers.forEach((u, i) => {
    csv += `${i + 1},${u.nickname},${u.posts_count},${u.comments_count}\n`;
  });

  csv += `\n=== 版块统计 ===
版块名称,帖子数
`;

  categories.forEach(c => {
    csv += `${c.name},${c.posts_count}\n`;
  });

  // UTF-8 BOM (EF BB BF) 确保 Excel 正确识别编码
  const bom = Buffer.from([0xEF, 0xBB, 0xBF]);
  const csvBuffer = Buffer.concat([bom, Buffer.from(csv, 'utf8')]);

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename=stats.csv');
  res.send(csvBuffer);
});

module.exports = router;