const express = require('express');
const router = express.Router();
const { db, saveDatabase, checkSensitiveWords } = require('../database');
const { detectSentiment, createSentimentPost, awardPoints, revertPoints } = require('../utils/points');

// 获取帖子列表
router.get('/', (req, res) => {
  const { category_id, page = 1, limit = 10, keyword } = req.query;
  const offset = (page - 1) * limit;

  // 匿名帖子显示"匿名用户"，非匿名显示真实昵称
  let sql = `
    SELECT p.*,
           CASE WHEN p.is_anonymous = 1 THEN '匿名用户' ELSE u.nickname END as author_name,
           CASE WHEN p.is_anonymous = 1 THEN '/anonymous-avatar.png' ELSE u.avatar END as author_avatar,
           c.name as category_name,
           (SELECT COUNT(*) FROM comments WHERE post_id = p.id) as comment_count,
           (SELECT COUNT(*) FROM likes WHERE target_type = 'post' AND target_id = p.id) as like_count
    FROM posts p
    JOIN users u ON p.author_id = u.id
    JOIN categories c ON p.category_id = c.id
  `;

  const params = [];
  const conditions = [];

  // 排除已删除的帖子，只显示已发布的帖子
  conditions.push('p.deleted_at IS NULL');
  conditions.push('p.status = \'published\'');

  // 版块筛选
  if (category_id) {
    conditions.push('p.category_id = ?');
    params.push(parseInt(category_id));
  }

  // 关键词搜索（标题或内容）
  if (keyword && keyword.trim()) {
    conditions.push('(p.title LIKE ? OR p.content LIKE ?)');
    const searchTerm = `%${keyword.trim()}%`;
    params.push(searchTerm, searchTerm);
  }

  if (conditions.length > 0) {
    sql += ' WHERE ' + conditions.join(' AND ');
  }

  sql += ' ORDER BY p.is_top DESC, p.is_featured DESC, p.created_at DESC LIMIT ? OFFSET ?';
  params.push(parseInt(limit), parseInt(offset));

  const posts = db.all(sql, params);

  // 获取总数
  let countSql = 'SELECT COUNT(*) as total FROM posts p';
  const countParams = [];
  const countConditions = [];

  // 排除已删除的帖子
  countConditions.push('p.deleted_at IS NULL');
  countConditions.push('p.status = \'published\'');

  if (category_id) {
    countConditions.push('p.category_id = ?');
    countParams.push(parseInt(category_id));
  }

  if (keyword && keyword.trim()) {
    countConditions.push('(p.title LIKE ? OR p.content LIKE ?)');
    const searchTerm = `%${keyword.trim()}%`;
    countParams.push(searchTerm, searchTerm);
  }

  if (countConditions.length > 0) {
    countSql += ' WHERE ' + countConditions.join(' AND ');
  }

  const totalResult = db.get(countSql, countParams);

  res.json({ posts, total: totalResult?.total || 0, page: parseInt(page), limit: parseInt(limit), keyword: keyword || '' });
});

// 获取回收站帖子（管理员）- 必须在/:id之前
router.get('/trash', (req, res) => {
  const userId = req.headers['x-user-id'];
  const user = db.get('SELECT role FROM users WHERE id = ?', [userId]);

  if (!user || user.role !== 'admin') {
    return res.status(403).json({ error: '无权限' });
  }

  const posts = db.all(`
    SELECT p.*, c.name as category_name,
           CASE WHEN p.is_anonymous = 1 THEN '匿名用户' ELSE u.nickname END as author_name
    FROM posts p
    JOIN categories c ON p.category_id = c.id
    JOIN users u ON p.author_id = u.id
    WHERE p.deleted_at IS NOT NULL
    ORDER BY p.deleted_at DESC
  `);

  res.json(posts);
});

// 获取单个帖子详情
router.get('/:id', (req, res) => {
  // 匿名帖子显示"匿名用户"，排除已删除帖子
  const post = db.get(`
    SELECT p.*,
           CASE WHEN p.is_anonymous = 1 THEN '匿名用户' ELSE u.nickname END as author_name,
           CASE WHEN p.is_anonymous = 1 THEN '/anonymous-avatar.png' ELSE u.avatar END as author_avatar,
           c.name as category_name,
           (SELECT COUNT(*) FROM likes WHERE target_type = 'post' AND target_id = p.id) as like_count
    FROM posts p
    JOIN users u ON p.author_id = u.id
    JOIN categories c ON p.category_id = c.id
    WHERE p.id = ? AND p.deleted_at IS NULL AND p.status = \'published\'
  `, [req.params.id]);

  if (!post) {
    return res.status(404).json({ error: '帖子不存在或已被删除' });
  }

  // 更新浏览数
  db.run('UPDATE posts SET view_count = view_count + 1 WHERE id = ?', [req.params.id]);

  res.json(post);
});

// 创建帖子
router.post('/', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  // 检查用户是否被禁言
  const user = db.get('SELECT role, is_banned FROM users WHERE id = ?', [userId]);
  if (!user) {
    return res.status(401).json({ error: '用户不存在' });
  }
  if (user.is_banned === 1) {
    return res.status(403).json({ error: '您已被禁言，无法发帖' });
  }

  const { title, content, category_id, is_anonymous } = req.body;
  if (!title || !content || !category_id) {
    return res.status(400).json({ error: '标题、内容和版块不能为空' });
  }

  // 检查敏感词
  const foundWords = checkSensitiveWords(title + ' ' + content);
  const status = foundWords.length > 0 ? 'pending' : 'published';

  // 先获取当前最大ID
  const maxResult = db.get('SELECT MAX(id) as maxId FROM posts');
  const prevMaxId = maxResult?.maxId || 0;

  // 执行插入，支持匿名字段和状态
  db.run(
    'INSERT INTO posts (title, content, category_id, author_id, is_anonymous, status) VALUES (?, ?, ?, ?, ?, ?)',
    [title, content, parseInt(category_id), parseInt(userId), is_anonymous ? 1 : 0, status]
  );

  // 查询新插入的帖子（ID大于之前的最大ID）
  const newPost = db.get('SELECT * FROM posts WHERE id > ? ORDER BY id DESC LIMIT 1', [prevMaxId]);

  if (newPost) {
    // 舆情检测
    const sentimentMatches = detectSentiment(title + ' ' + content);
    if (sentimentMatches.length > 0) {
      createSentimentPost(newPost.id, sentimentMatches);
    }

    // 积分奖励（仅已发布的帖子）
    if (status === 'published') {
      awardPoints(parseInt(userId), 'create_post', 'post', newPost.id);
    }

    // 如果包含敏感词，返回提示
    if (foundWords.length > 0) {
      res.json({
        ...newPost,
        warning: '帖子包含敏感词，需要管理员审核后才能发布',
        sensitive_words: foundWords
      });
    } else {
      res.json(newPost);
    }
  } else {
    // 如果找不到，返回基本信息
    res.json({ title, content, category_id, author_id: userId, message: '创建成功' });
  }
});

// 更新帖子（仅作者或管理员）
router.put('/:id', (req, res) => {
  const userId = req.headers['x-user-id'];
  const user = db.get('SELECT role FROM users WHERE id = ?', [userId]);
  const post = db.get('SELECT author_id, is_featured FROM posts WHERE id = ?', [req.params.id]);

  if (!post) {
    return res.status(404).json({ error: '帖子不存在' });
  }

  if (!user || (user.role !== 'admin' && post.author_id !== parseInt(userId))) {
    return res.status(403).json({ error: '无权限修改' });
  }

  const { title, content, category_id, is_top, is_featured } = req.body;

  // 如果帖子从非精华变为精华，奖励积分
  if (is_featured === 1 && post.is_featured !== 1) {
    awardPoints(post.author_id, 'marked_essence', 'post', parseInt(req.params.id));
  }

  db.run(`
    UPDATE posts SET title = ?, content = ?, category_id = ?, is_top = ?, is_featured = ?, updated_at = datetime('now', 'localtime') WHERE id = ?
  `, [title, content, category_id, is_top || 0, is_featured || 0, req.params.id]);
  saveDatabase();

  const updated = db.get('SELECT * FROM posts WHERE id = ?', [req.params.id]);
  res.json(updated);
});

// 删除帖子（仅作者或管理员）- 改为软删除
router.delete('/:id', (req, res) => {
  const userId = req.headers['x-user-id'];
  const user = db.get('SELECT role FROM users WHERE id = ?', [userId]);
  const post = db.get('SELECT author_id FROM posts WHERE id = ?', [req.params.id]);

  if (!post) {
    return res.status(404).json({ error: '帖子不存在' });
  }

  if (!user || (user.role !== 'admin' && post.author_id !== parseInt(userId))) {
    return res.status(403).json({ error: '无权限删除' });
  }

  // 扣回积分（仅作者删除时扣回）
  if (post.author_id === parseInt(userId)) {
    revertPoints(parseInt(userId), 'create_post', parseInt(req.params.id));
  }

  // 软删除：设置 deleted_at
  db.run('UPDATE posts SET deleted_at = datetime(\'now\', \'localtime\') WHERE id = ?', [req.params.id]);

  res.json({ success: true });
});

// 恢复帖子（管理员）
router.put('/:id/restore', (req, res) => {
  const userId = req.headers['x-user-id'];
  const user = db.get('SELECT role FROM users WHERE id = ?', [userId]);

  if (!user || user.role !== 'admin') {
    return res.status(403).json({ error: '无权限' });
  }

  db.run('UPDATE posts SET deleted_at = NULL WHERE id = ?', [req.params.id]);
  const restored = db.get('SELECT * FROM posts WHERE id = ?', [req.params.id]);

  res.json(restored);
});

// 彻底删除帖子（管理员）
router.delete('/:id/permanent', (req, res) => {
  const userId = req.headers['x-user-id'];
  const user = db.get('SELECT role FROM users WHERE id = ?', [userId]);

  if (!user || user.role !== 'admin') {
    return res.status(403).json({ error: '无权限' });
  }

  // 删除帖子的评论和点赞
  db.run('DELETE FROM comments WHERE post_id = ?', [req.params.id]);
  db.run('DELETE FROM likes WHERE target_type = \'post\' AND target_id = ?', [req.params.id]);
  db.run('DELETE FROM posts WHERE id = ?', [req.params.id]);

  res.json({ success: true });
});

// 获取用户的帖子列表
router.get('/user/:userId', (req, res) => {
  const { page = 1, limit = 10 } = req.query;
  const offset = (page - 1) * limit;
  const userId = req.params.userId;

  const posts = db.all(`
    SELECT p.*, c.name as category_name,
           (SELECT COUNT(*) FROM comments WHERE post_id = p.id) as comment_count,
           (SELECT COUNT(*) FROM likes WHERE target_type = 'post' AND target_id = p.id) as like_count
    FROM posts p
    JOIN categories c ON p.category_id = c.id
    WHERE p.author_id = ? AND p.deleted_at IS NULL AND p.status = \'published\'
    ORDER BY p.created_at DESC
    LIMIT ? OFFSET ?
  `, [parseInt(userId), parseInt(limit), parseInt(offset)]);

  // 获取总数
  const totalResult = db.get('SELECT COUNT(*) as total FROM posts WHERE author_id = ? AND deleted_at IS NULL', [parseInt(userId)]);

  res.json({ posts, total: totalResult?.total || 0, page: parseInt(page), limit: parseInt(limit) });
});

module.exports = router;