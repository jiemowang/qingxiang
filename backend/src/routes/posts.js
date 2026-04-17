const express = require('express');
const router = express.Router();
const { db, saveDatabase } = require('../database');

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

// 获取单个帖子详情
router.get('/:id', (req, res) => {
  // 更新浏览数
  db.run('UPDATE posts SET view_count = view_count + 1 WHERE id = ?', [req.params.id]);

  // 匿名帖子显示"匿名用户"
  const post = db.get(`
    SELECT p.*,
           CASE WHEN p.is_anonymous = 1 THEN '匿名用户' ELSE u.nickname END as author_name,
           CASE WHEN p.is_anonymous = 1 THEN '/anonymous-avatar.png' ELSE u.avatar END as author_avatar,
           c.name as category_name,
           (SELECT COUNT(*) FROM likes WHERE target_type = 'post' AND target_id = p.id) as like_count
    FROM posts p
    JOIN users u ON p.author_id = u.id
    JOIN categories c ON p.category_id = c.id
    WHERE p.id = ?
  `, [req.params.id]);

  if (!post) {
    return res.status(404).json({ error: '帖子不存在' });
  }

  res.json(post);
});

// 创建帖子
router.post('/', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  const { title, content, category_id, is_anonymous } = req.body;
  if (!title || !content || !category_id) {
    return res.status(400).json({ error: '标题、内容和版块不能为空' });
  }

  // 先获取当前最大ID
  const maxResult = db.get('SELECT MAX(id) as maxId FROM posts');
  const prevMaxId = maxResult?.maxId || 0;

  // 执行插入，支持匿名字段
  db.run(
    'INSERT INTO posts (title, content, category_id, author_id, is_anonymous) VALUES (?, ?, ?, ?, ?)',
    [title, content, parseInt(category_id), parseInt(userId), is_anonymous ? 1 : 0]
  );

  // 查询新插入的帖子（ID大于之前的最大ID）
  const newPost = db.get('SELECT * FROM posts WHERE id > ? ORDER BY id DESC LIMIT 1', [prevMaxId]);

  if (newPost) {
    res.json(newPost);
  } else {
    // 如果找不到，返回基本信息
    res.json({ title, content, category_id, author_id: userId, message: '创建成功' });
  }
});

// 更新帖子（仅作者或管理员）
router.put('/:id', (req, res) => {
  const userId = req.headers['x-user-id'];
  const user = db.get('SELECT role FROM users WHERE id = ?', [userId]);
  const post = db.get('SELECT author_id FROM posts WHERE id = ?', [req.params.id]);

  if (!post) {
    return res.status(404).json({ error: '帖子不存在' });
  }

  if (!user || (user.role !== 'admin' && post.author_id !== parseInt(userId))) {
    return res.status(403).json({ error: '无权限修改' });
  }

  const { title, content, category_id, is_top, is_featured } = req.body;
  db.run(`
    UPDATE posts SET title = ?, content = ?, category_id = ?, is_top = ?, is_featured = ?, updated_at = datetime('now', 'localtime') WHERE id = ?
  `, [title, content, category_id, is_top || 0, is_featured || 0, req.params.id]);

  const updated = db.get('SELECT * FROM posts WHERE id = ?', [req.params.id]);
  res.json(updated);
});

// 删除帖子（仅作者或管理员）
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
    WHERE p.author_id = ?
    ORDER BY p.created_at DESC
    LIMIT ? OFFSET ?
  `, [parseInt(userId), parseInt(limit), parseInt(offset)]);

  // 获取总数
  const totalResult = db.get('SELECT COUNT(*) as total FROM posts WHERE author_id = ?', [parseInt(userId)]);

  res.json({ posts, total: totalResult?.total || 0, page: parseInt(page), limit: parseInt(limit) });
});

module.exports = router;