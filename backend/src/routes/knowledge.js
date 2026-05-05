const express = require('express');
const router = express.Router();
const { db, saveDatabase, checkSensitiveWords } = require('../database');

// ========== 分类管理 ==========

// 获取所有分类（树形结构）
router.get('/categories', (req, res) => {
  const categories = db.all(`
    SELECT kc.*,
           (SELECT COUNT(*) FROM knowledge_docs WHERE category_id = kc.id AND deleted_at IS NULL) as doc_count
    FROM knowledge_categories kc
    WHERE kc.deleted_at IS NULL
    ORDER BY kc.sort_order ASC, kc.created_at ASC
  `);

  // 构建树形结构
  const tree = [];
  const map = {};
  categories.forEach(c => {
    map[c.id] = { ...c, children: [] };
  });
  categories.forEach(c => {
    if (c.parent_id && map[c.parent_id]) {
      map[c.parent_id].children.push(map[c.id]);
    } else {
      tree.push(map[c.id]);
    }
  });

  res.json(tree);
});

// 创建分类（管理员）
router.post('/categories', (req, res) => {
  const userId = req.headers['x-user-id'];
  const user = db.get('SELECT role FROM users WHERE id = ?', [userId]);

  if (!user || user.role !== 'admin') {
    return res.status(403).json({ error: '无权限' });
  }

  const { name, parent_id, description, sort_order } = req.body;
  if (!name) {
    return res.status(400).json({ error: '分类名称不能为空' });
  }

  db.run(
    'INSERT INTO knowledge_categories (name, parent_id, description, sort_order) VALUES (?, ?, ?, ?)',
    [name, parent_id || null, description || '', sort_order || 0]
  );

  const newCategory = db.get('SELECT * FROM knowledge_categories ORDER BY id DESC LIMIT 1');
  res.json(newCategory);
});

// 更新分类（管理员）
router.put('/categories/:id', (req, res) => {
  const userId = req.headers['x-user-id'];
  const user = db.get('SELECT role FROM users WHERE id = ?', [userId]);

  if (!user || user.role !== 'admin') {
    return res.status(403).json({ error: '无权限' });
  }

  const { name, parent_id, description, sort_order } = req.body;

  // 检查不能将分类设为自己的子分类
  if (parent_id && parseInt(parent_id) === parseInt(req.params.id)) {
    return res.status(400).json({ error: '不能将分类设为自己的子分类' });
  }

  db.run(`
    UPDATE knowledge_categories
    SET name = ?, parent_id = ?, description = ?, sort_order = ?, updated_at = datetime('now', 'localtime')
    WHERE id = ?
  `, [name, parent_id || null, description || '', sort_order || 0, req.params.id]);

  const updated = db.get('SELECT * FROM knowledge_categories WHERE id = ?', [req.params.id]);
  res.json(updated);
});

// 删除分类（管理员）- 软删除
router.delete('/categories/:id', (req, res) => {
  const userId = req.headers['x-user-id'];
  const user = db.get('SELECT role FROM users WHERE id = ?', [userId]);

  if (!user || user.role !== 'admin') {
    return res.status(403).json({ error: '无权限' });
  }

  // 检查是否有子分类
  const children = db.all('SELECT id FROM knowledge_categories WHERE parent_id = ? AND deleted_at IS NULL', [req.params.id]);
  if (children.length > 0) {
    return res.status(400).json({ error: '该分类下有子分类，请先删除子分类' });
  }

  // 检查是否有文档
  const docs = db.all('SELECT id FROM knowledge_docs WHERE category_id = ? AND deleted_at IS NULL', [req.params.id]);
  if (docs.length > 0) {
    return res.status(400).json({ error: '该分类下有文档，请先移动或删除文档' });
  }

  db.run('UPDATE knowledge_categories SET deleted_at = datetime(\'now\', \'localtime\') WHERE id = ?', [req.params.id]);

  res.json({ success: true });
});

// ========== 文档管理 ==========

// 获取文档列表
router.get('/docs', (req, res) => {
  const userId = req.headers['x-user-id'];
  const { category_id, page = 1, limit = 10, keyword, tag, permission, sort = 'created_at' } = req.query;
  const offset = (page - 1) * limit;

  let sql = `
    SELECT kd.*,
           u.nickname as author_name,
           u.avatar as author_avatar,
           kc.name as category_name,
           (SELECT COUNT(*) FROM knowledge_comments WHERE doc_id = kd.id AND deleted_at IS NULL) as comment_count
    FROM knowledge_docs kd
    JOIN users u ON kd.author_id = u.id
    JOIN knowledge_categories kc ON kd.category_id = kc.id
  `;

  const params = [];
  const conditions = ['kd.deleted_at IS NULL', 'kd.status = \'published\''];

  // 权限过滤（管理员可见所有文档）
  const user = db.get('SELECT role FROM users WHERE id = ?', [userId]);
  if (!user || user.role !== 'admin') {
    conditions.push('(kd.permission_type = \'public\' OR kd.author_id = ? OR EXISTS (SELECT 1 FROM knowledge_permissions kp WHERE kp.doc_id = kd.id AND kp.user_id = ?))');
    params.push(parseInt(userId), parseInt(userId));
  }

  // 分类筛选
  if (category_id) {
    conditions.push('kd.category_id = ?');
    params.push(parseInt(category_id));
  }

  // 关键词搜索
  if (keyword && keyword.trim()) {
    conditions.push('(kd.title LIKE ? OR kd.content LIKE ?)');
    const searchTerm = `%${keyword.trim()}%`;
    params.push(searchTerm, searchTerm);
  }

  // 标签筛选
  if (tag) {
    conditions.push('EXISTS (SELECT 1 FROM knowledge_doc_tags kdt JOIN knowledge_tags kt ON kdt.tag_id = kt.id WHERE kdt.doc_id = kd.id AND kt.name = ?)');
    params.push(tag);
  }

  // 权限类型筛选（仅作者和管理员可见）
  if (permission) {
    const user = db.get('SELECT role FROM users WHERE id = ?', [userId]);
    if (user && user.role === 'admin') {
      conditions.push('kd.permission_type = ?');
      params.push(permission);
    }
  }

  sql += ' WHERE ' + conditions.join(' AND ');

  // 排序
  const orderMap = {
    'created_at': 'kd.created_at DESC',
    'updated_at': 'kd.updated_at DESC',
    'view_count': 'kd.view_count DESC',
    'like_count': 'kd.like_count DESC',
    'title': 'kd.title ASC'
  };
  sql += ' ORDER BY kd.is_pinned DESC, ' + (orderMap[sort] || orderMap['created_at']);
  sql += ' LIMIT ? OFFSET ?';
  params.push(parseInt(limit), parseInt(offset));

  const docs = db.all(sql, params);

  // 获取总数
  let countSql = 'SELECT COUNT(*) as total FROM knowledge_docs kd';
  const countParams = [...params.slice(0, -2)]; // 移除 limit 和 offset
  const countConditions = conditions.slice();

  countSql += ' WHERE ' + countConditions.join(' AND ');
  const totalResult = db.get(countSql, countParams);

  // 获取每个文档的标签
  docs.forEach(doc => {
    doc.tags_list = db.all(`
      SELECT kt.name FROM knowledge_doc_tags kdt
      JOIN knowledge_tags kt ON kdt.tag_id = kt.id
      WHERE kdt.doc_id = ?
    `, [doc.id]).map(t => t.name);
    delete doc.tags; // 删除数据库中的tags字段（无用）
  });

  res.json({ docs, total: totalResult?.total || 0, page: parseInt(page), limit: parseInt(limit) });
});

// 获取文档详情
router.get('/docs/:id', (req, res) => {
  const userId = req.headers['x-user-id'];

  const doc = db.get(`
    SELECT kd.*,
           u.nickname as author_name,
           u.avatar as author_avatar,
           kc.name as category_name,
           kc.parent_id as category_parent_id
    FROM knowledge_docs kd
    JOIN users u ON kd.author_id = u.id
    JOIN knowledge_categories kc ON kd.category_id = kc.id
    WHERE kd.id = ? AND kd.deleted_at IS NULL AND kd.status = 'published'
  `, [req.params.id]);

  if (!doc) {
    return res.status(404).json({ error: '文档不存在或已被删除' });
  }

  // 权限检查
  if (doc.permission_type !== 'public' && doc.author_id !== parseInt(userId)) {
    const perm = db.get('SELECT 1 FROM knowledge_permissions WHERE doc_id = ? AND user_id = ?', [req.params.id, userId]);
    const user = db.get('SELECT role FROM users WHERE id = ?', [userId]);
    if (!perm && (!user || user.role !== 'admin')) {
      return res.status(403).json({ error: '无权限查看此文档' });
    }
  }

  // 更新浏览数
  db.run('UPDATE knowledge_docs SET view_count = view_count + 1 WHERE id = ?', [req.params.id]);

  // 获取标签
  doc.tags_list = db.all(`
    SELECT kt.id, kt.name FROM knowledge_doc_tags kdt
    JOIN knowledge_tags kt ON kdt.tag_id = kt.id
    WHERE kdt.doc_id = ?
  `, [doc.id]);

  // 检查是否已收藏
  doc.is_favorited = db.get('SELECT 1 FROM knowledge_favorites WHERE user_id = ? AND doc_id = ?', [userId, doc.id]) ? true : false;

  // 检查是否已点赞
  doc.is_liked = db.get('SELECT 1 FROM knowledge_likes WHERE user_id = ? AND doc_id = ?', [userId, doc.id]) ? true : false;
  delete doc.tags; // 删除数据库中的tags字段

  res.json(doc);
});

// 创建文档
router.post('/docs', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  const user = db.get('SELECT role, is_banned FROM users WHERE id = ?', [userId]);
  if (!user) {
    return res.status(401).json({ error: '用户不存在' });
  }
  if (user.is_banned === 1) {
    return res.status(403).json({ error: '您已被禁言，无法创建文档' });
  }

  const { title, content, category_id, permission_type, tags, change_summary } = req.body;
  if (!title || !content || !category_id) {
    return res.status(400).json({ error: '标题、内容和分类不能为空' });
  }

  // 检查敏感词
  const foundWords = checkSensitiveWords(title + ' ' + content);

  // 创建文档
  db.run(
    'INSERT INTO knowledge_docs (title, content, category_id, author_id, permission_type) VALUES (?, ?, ?, ?, ?)',
    [title, content, parseInt(category_id), parseInt(userId), permission_type || 'public']
  );

  const newDoc = db.get('SELECT * FROM knowledge_docs ORDER BY id DESC LIMIT 1');

  // 创建初始版本记录
  db.run(
    'INSERT INTO knowledge_versions (doc_id, version, title, content, author_id, change_summary) VALUES (?, ?, ?, ?, ?, ?)',
    [newDoc.id, 1, title, content, parseInt(userId), change_summary || '创建文档']
  );

  // 处理标签
  if (tags && Array.isArray(tags)) {
    tags.forEach(tagName => {
      // 检查标签是否存在
      let tag = db.get('SELECT id FROM knowledge_tags WHERE name = ?', [tagName]);
      if (!tag) {
        db.run('INSERT INTO knowledge_tags (name) VALUES (?)', [tagName]);
        tag = db.get('SELECT id FROM knowledge_tags WHERE name = ?', [tagName]);
      }
      // 创建关联
      db.run('INSERT INTO knowledge_doc_tags (doc_id, tag_id) VALUES (?, ?)', [newDoc.id, tag.id]);
    });
  }

  res.json({
    ...newDoc,
    warning: foundWords.length > 0 ? '文档包含敏感词' : null,
    sensitive_words: foundWords
  });
});

// 更新文档（创建新版本）
router.put('/docs/:id', (req, res) => {
  const userId = req.headers['x-user-id'];
  const user = db.get('SELECT role FROM users WHERE id = ?', [userId]);
  const doc = db.get('SELECT * FROM knowledge_docs WHERE id = ? AND deleted_at IS NULL', [req.params.id]);

  if (!doc) {
    return res.status(404).json({ error: '文档不存在' });
  }

  // 权限检查：作者或管理员可以编辑
  if (!user || (user.role !== 'admin' && doc.author_id !== parseInt(userId))) {
    return res.status(403).json({ error: '无权限编辑' });
  }

  const { title, content, category_id, permission_type, tags, change_summary, is_pinned } = req.body;

  // 检查敏感词
  const foundWords = checkSensitiveWords((title || doc.title) + ' ' + (content || doc.content));

  // 更新文档
  const newVersion = doc.version + 1;
  db.run(`
    UPDATE knowledge_docs
    SET title = ?, content = ?, category_id = ?, permission_type = ?, version = ?, is_pinned = ?, updated_at = datetime('now', 'localtime')
    WHERE id = ?
  `, [
    title || doc.title,
    content || doc.content,
    category_id ? parseInt(category_id) : doc.category_id,
    permission_type || doc.permission_type,
    newVersion,
    is_pinned !== undefined ? is_pinned : doc.is_pinned,
    req.params.id
  ]);

  // 创建版本记录
  db.run(
    'INSERT INTO knowledge_versions (doc_id, version, title, content, author_id, change_summary) VALUES (?, ?, ?, ?, ?, ?)',
    [parseInt(req.params.id), newVersion, title || doc.title, content || doc.content, parseInt(userId), change_summary || '更新文档']
  );

  // 更新标签
  if (tags && Array.isArray(tags)) {
    // 删除旧标签关联
    db.run('DELETE FROM knowledge_doc_tags WHERE doc_id = ?', [req.params.id]);

    // 添加新标签
    tags.forEach(tagName => {
      let tag = db.get('SELECT id FROM knowledge_tags WHERE name = ?', [tagName]);
      if (!tag) {
        db.run('INSERT INTO knowledge_tags (name) VALUES (?)', [tagName]);
        tag = db.get('SELECT id FROM knowledge_tags WHERE name = ?', [tagName]);
      }
      db.run('INSERT INTO knowledge_doc_tags (doc_id, tag_id) VALUES (?, ?)', [parseInt(req.params.id), tag.id]);
    });
  }

  const updated = db.get('SELECT * FROM knowledge_docs WHERE id = ?', [req.params.id]);
  updated.tags_list = db.all(`
    SELECT kt.name FROM knowledge_doc_tags kdt
    JOIN knowledge_tags kt ON kdt.tag_id = kt.id
    WHERE kdt.doc_id = ?
  `, [req.params.id]).map(t => t.name);
  delete updated.tags; // 删除数据库中的tags字段

  res.json({
    ...updated,
    warning: foundWords.length > 0 ? '文档包含敏感词' : null,
    sensitive_words: foundWords
  });
});

// 删除文档（软删除）
router.delete('/docs/:id', (req, res) => {
  const userId = req.headers['x-user-id'];
  const user = db.get('SELECT role FROM users WHERE id = ?', [userId]);
  const doc = db.get('SELECT author_id FROM knowledge_docs WHERE id = ?', [req.params.id]);

  if (!doc) {
    return res.status(404).json({ error: '文档不存在' });
  }

  if (!user || (user.role !== 'admin' && doc.author_id !== parseInt(userId))) {
    return res.status(403).json({ error: '无权限删除' });
  }

  db.run('UPDATE knowledge_docs SET deleted_at = datetime(\'now\', \'localtime\') WHERE id = ?', [req.params.id]);

  res.json({ success: true });
});

// ========== 版本历史 ==========

// 获取文档版本历史
router.get('/docs/:id/versions', (req, res) => {
  const userId = req.headers['x-user-id'];

  // 权限检查
  const doc = db.get('SELECT * FROM knowledge_docs WHERE id = ? AND deleted_at IS NULL', [req.params.id]);
  if (!doc) {
    return res.status(404).json({ error: '文档不存在' });
  }

  if (doc.permission_type !== 'public' && doc.author_id !== parseInt(userId)) {
    const perm = db.get('SELECT 1 FROM knowledge_permissions WHERE doc_id = ? AND user_id = ?', [req.params.id, userId]);
    const user = db.get('SELECT role FROM users WHERE id = ?', [userId]);
    if (!perm && (!user || user.role !== 'admin')) {
      return res.status(403).json({ error: '无权限查看版本历史' });
    }
  }

  const versions = db.all(`
    SELECT kv.*, u.nickname as author_name
    FROM knowledge_versions kv
    JOIN users u ON kv.author_id = u.id
    WHERE kv.doc_id = ?
    ORDER BY kv.version DESC
  `, [req.params.id]);

  res.json(versions);
});

// 查看特定版本
router.get('/docs/:id/versions/:v', (req, res) => {
  const userId = req.headers['x-user-id'];

  const version = db.get(`
    SELECT kv.*, u.nickname as author_name
    FROM knowledge_versions kv
    JOIN users u ON kv.author_id = u.id
    WHERE kv.doc_id = ? AND kv.version = ?
  `, [req.params.id, parseInt(req.params.v)]);

  if (!version) {
    return res.status(404).json({ error: '版本不存在' });
  }

  res.json(version);
});

// 恢复到特定版本
router.put('/docs/:id/restore/:v', (req, res) => {
  const userId = req.headers['x-user-id'];
  const user = db.get('SELECT role FROM users WHERE id = ?', [userId]);
  const doc = db.get('SELECT * FROM knowledge_docs WHERE id = ? AND deleted_at IS NULL', [req.params.id]);

  if (!doc) {
    return res.status(404).json({ error: '文档不存在' });
  }

  if (!user || (user.role !== 'admin' && doc.author_id !== parseInt(userId))) {
    return res.status(403).json({ error: '无权限恢复' });
  }

  const version = db.get('SELECT * FROM knowledge_versions WHERE doc_id = ? AND version = ?', [req.params.id, parseInt(req.params.v)]);
  if (!version) {
    return res.status(404).json({ error: '版本不存在' });
  }

  // 创建新版本（恢复操作）
  const newVersion = doc.version + 1;
  db.run(`
    UPDATE knowledge_docs
    SET title = ?, content = ?, version = ?, updated_at = datetime('now', 'localtime')
    WHERE id = ?
  `, [version.title, version.content, newVersion, req.params.id]);

  db.run(
    'INSERT INTO knowledge_versions (doc_id, version, title, content, author_id, change_summary) VALUES (?, ?, ?, ?, ?, ?)',
    [parseInt(req.params.id), newVersion, version.title, version.content, parseInt(userId), `恢复到版本 ${req.params.v}`]
  );

  const updated = db.get('SELECT * FROM knowledge_docs WHERE id = ?', [req.params.id]);
  res.json(updated);
});

// ========== 收藏管理 ==========

// 获取用户收藏列表
router.get('/favorites', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  const favorites = db.all(`
    SELECT kd.*, u.nickname as author_name, kc.name as category_name, kf.created_at as favorited_at
    FROM knowledge_favorites kf
    JOIN knowledge_docs kd ON kf.doc_id = kd.id
    JOIN users u ON kd.author_id = u.id
    JOIN knowledge_categories kc ON kd.category_id = kc.id
    WHERE kf.user_id = ? AND kd.deleted_at IS NULL
    ORDER BY kf.created_at DESC
  `, [userId]);

  res.json(favorites);
});

// 检查是否已收藏
router.get('/favorites/check/:docId', (req, res) => {
  const userId = req.headers['x-user-id'];

  const favorite = db.get('SELECT 1 FROM knowledge_favorites WHERE user_id = ? AND doc_id = ?', [userId, req.params.docId]);

  res.json({ is_favorited: favorite ? true : false });
});

// 添加收藏
router.post('/favorites', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  const { doc_id } = req.body;

  // 检查文档是否存在
  const doc = db.get('SELECT id FROM knowledge_docs WHERE id = ? AND deleted_at IS NULL', [doc_id]);
  if (!doc) {
    return res.status(404).json({ error: '文档不存在' });
  }

  // 检查是否已收藏
  const existing = db.get('SELECT 1 FROM knowledge_favorites WHERE user_id = ? AND doc_id = ?', [userId, doc_id]);
  if (existing) {
    return res.status(400).json({ error: '已收藏' });
  }

  db.run('INSERT INTO knowledge_favorites (user_id, doc_id) VALUES (?, ?)', [userId, doc_id]);

  res.json({ success: true });
});

// 取消收藏
router.delete('/favorites/:docId', (req, res) => {
  const userId = req.headers['x-user-id'];

  db.run('DELETE FROM knowledge_favorites WHERE user_id = ? AND doc_id = ?', [userId, req.params.docId]);

  res.json({ success: true });
});

// ========== 点赞管理 ==========

// 点赞文档
router.post('/docs/:id/like', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  // 检查是否已点赞
  const existing = db.get('SELECT 1 FROM knowledge_likes WHERE user_id = ? AND doc_id = ?', [userId, req.params.id]);
  if (existing) {
    return res.status(400).json({ error: '已点赞' });
  }

  db.run('INSERT INTO knowledge_likes (user_id, doc_id) VALUES (?, ?)', [userId, req.params.id]);
  db.run('UPDATE knowledge_docs SET like_count = like_count + 1 WHERE id = ?', [req.params.id]);

  res.json({ success: true });
});

// 取消点赞
router.delete('/docs/:id/like', (req, res) => {
  const userId = req.headers['x-user-id'];

  db.run('DELETE FROM knowledge_likes WHERE user_id = ? AND doc_id = ?', [userId, req.params.id]);
  db.run('UPDATE knowledge_docs SET like_count = like_count - 1 WHERE id = ? AND like_count > 0', [req.params.id]);

  res.json({ success: true });
});

// ========== 评论管理 ==========

// 获取文档评论
router.get('/docs/:id/comments', (req, res) => {
  // 获取所有评论，包含父评论的作者信息用于回复显示
  const comments = db.all(`
    SELECT kc.*,
           u.nickname as author_name,
           u.avatar as author_avatar,
           pu.nickname as parent_author_name
    FROM knowledge_comments kc
    JOIN users u ON kc.author_id = u.id
    LEFT JOIN knowledge_comments pc ON kc.parent_id = pc.id
    LEFT JOIN users pu ON pc.author_id = pu.id
    WHERE kc.doc_id = ? AND kc.deleted_at IS NULL
    ORDER BY kc.created_at ASC
  `, [req.params.id]);

  res.json(comments);
});

// 创建评论
router.post('/docs/:id/comments', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  const { content, parent_id } = req.body;
  if (!content) {
    return res.status(400).json({ error: '评论内容不能为空' });
  }

  // 检查敏感词
  const foundWords = checkSensitiveWords(content);

  db.run(
    'INSERT INTO knowledge_comments (doc_id, content, author_id, parent_id) VALUES (?, ?, ?, ?)',
    [req.params.id, content, userId, parent_id || null]
  );

  const newComment = db.get('SELECT * FROM knowledge_comments ORDER BY id DESC LIMIT 1');
  newComment.author_name = db.get('SELECT nickname FROM users WHERE id = ?', [userId]).nickname;

  res.json({
    ...newComment,
    warning: foundWords.length > 0 ? '评论包含敏感词' : null,
    sensitive_words: foundWords
  });
});

// 删除评论
router.delete('/comments/:id', (req, res) => {
  const userId = req.headers['x-user-id'];
  const user = db.get('SELECT role FROM users WHERE id = ?', [userId]);
  const comment = db.get('SELECT author_id FROM knowledge_comments WHERE id = ?', [req.params.id]);

  if (!comment) {
    return res.status(404).json({ error: '评论不存在' });
  }

  if (!user || (user.role !== 'admin' && comment.author_id !== parseInt(userId))) {
    return res.status(403).json({ error: '无权限删除' });
  }

  db.run('UPDATE knowledge_comments SET deleted_at = datetime(\'now\', \'localtime\') WHERE id = ?', [req.params.id]);

  res.json({ success: true });
});

// ========== 标签管理 ==========

// 获取所有标签
router.get('/tags', (req, res) => {
  const tags = db.all(`
    SELECT kt.*,
           (SELECT COUNT(*) FROM knowledge_doc_tags kdt JOIN knowledge_docs kd ON kdt.doc_id = kd.id WHERE kdt.tag_id = kt.id AND kd.deleted_at IS NULL) as doc_count
    FROM knowledge_tags kt
    ORDER BY kt.name ASC
  `);

  res.json(tags);
});

// 创建标签（管理员）
router.post('/tags', (req, res) => {
  const userId = req.headers['x-user-id'];
  const user = db.get('SELECT role FROM users WHERE id = ?', [userId]);

  if (!user || user.role !== 'admin') {
    return res.status(403).json({ error: '无权限' });
  }

  const { name } = req.body;
  if (!name) {
    return res.status(400).json({ error: '标签名称不能为空' });
  }

  // 检查是否已存在
  const existing = db.get('SELECT id FROM knowledge_tags WHERE name = ?', [name]);
  if (existing) {
    return res.status(400).json({ error: '标签已存在' });
  }

  db.run('INSERT INTO knowledge_tags (name) VALUES (?)', [name]);

  const newTag = db.get('SELECT * FROM knowledge_tags ORDER BY id DESC LIMIT 1');
  res.json(newTag);
});

// 删除标签（管理员）
router.delete('/tags/:id', (req, res) => {
  const userId = req.headers['x-user-id'];
  const user = db.get('SELECT role FROM users WHERE id = ?', [userId]);

  if (!user || user.role !== 'admin') {
    return res.status(403).json({ error: '无权限' });
  }

  db.run('DELETE FROM knowledge_doc_tags WHERE tag_id = ?', [req.params.id]);
  db.run('DELETE FROM knowledge_tags WHERE id = ?', [req.params.id]);

  res.json({ success: true });
});

// ========== 权限管理 ==========

// 获取文档权限列表
router.get('/docs/:id/permissions', (req, res) => {
  const userId = req.headers['x-user-id'];
  const user = db.get('SELECT role FROM users WHERE id = ?', [userId]);
  const doc = db.get('SELECT author_id FROM knowledge_docs WHERE id = ?', [req.params.id]);

  if (!doc) {
    return res.status(404).json({ error: '文档不存在' });
  }

  if (!user || (user.role !== 'admin' && doc.author_id !== parseInt(userId))) {
    return res.status(403).json({ error: '无权限查看' });
  }

  const permissions = db.all(`
    SELECT kp.*, u.nickname as user_name
    FROM knowledge_permissions kp
    JOIN users u ON kp.user_id = u.id
    WHERE kp.doc_id = ?
  `, [req.params.id]);

  res.json(permissions);
});

// 添加文档权限
router.post('/docs/:id/permissions', (req, res) => {
  const userId = req.headers['x-user-id'];
  const user = db.get('SELECT role FROM users WHERE id = ?', [userId]);
  const doc = db.get('SELECT author_id FROM knowledge_docs WHERE id = ?', [req.params.id]);

  if (!doc) {
    return res.status(404).json({ error: '文档不存在' });
  }

  if (!user || (user.role !== 'admin' && doc.author_id !== parseInt(userId))) {
    return res.status(403).json({ error: '无权限' });
  }

  const { user_id, permission_type } = req.body;
  if (!user_id) {
    return res.status(400).json({ error: '用户ID不能为空' });
  }

  // 检查是否已存在
  const existing = db.get('SELECT 1 FROM knowledge_permissions WHERE doc_id = ? AND user_id = ?', [req.params.id, user_id]);
  if (existing) {
    // 更新权限
    db.run('UPDATE knowledge_permissions SET permission_type = ? WHERE doc_id = ? AND user_id = ?', [permission_type || 'read', req.params.id, user_id]);
  } else {
    db.run('INSERT INTO knowledge_permissions (doc_id, user_id, permission_type) VALUES (?, ?, ?)', [req.params.id, user_id, permission_type || 'read']);
  }

  res.json({ success: true });
});

// 删除文档权限
router.delete('/docs/:id/permissions/:userId', (req, res) => {
  const userId = req.headers['x-user-id'];
  const user = db.get('SELECT role FROM users WHERE id = ?', [userId]);
  const doc = db.get('SELECT author_id FROM knowledge_docs WHERE id = ?', [req.params.id]);

  if (!doc) {
    return res.status(404).json({ error: '文档不存在' });
  }

  if (!user || (user.role !== 'admin' && doc.author_id !== parseInt(userId))) {
    return res.status(403).json({ error: '无权限' });
  }

  db.run('DELETE FROM knowledge_permissions WHERE doc_id = ? AND user_id = ?', [req.params.id, req.params.userId]);

  res.json({ success: true });
});

// ========== 统计 ==========

// 获取知识库统计
router.get('/stats', (req, res) => {
  const userId = req.headers['x-user-id'];

  const stats = {
    total_docs: db.get('SELECT COUNT(*) as count FROM knowledge_docs WHERE deleted_at IS NULL AND status = \'published\'')?.count || 0,
    total_categories: db.get('SELECT COUNT(*) as count FROM knowledge_categories WHERE deleted_at IS NULL')?.count || 0,
    total_tags: db.get('SELECT COUNT(*) as count FROM knowledge_tags')?.count || 0,
    my_docs: db.get('SELECT COUNT(*) as count FROM knowledge_docs WHERE author_id = ? AND deleted_at IS NULL', [userId])?.count || 0,
    my_favorites: db.get('SELECT COUNT(*) as count FROM knowledge_favorites WHERE user_id = ?', [userId])?.count || 0,
    recent_docs: db.all(`
      SELECT kd.id, kd.title, kd.updated_at, u.nickname as author_name
      FROM knowledge_docs kd
      JOIN users u ON kd.author_id = u.id
      WHERE kd.deleted_at IS NULL AND kd.status = 'published' AND kd.permission_type = 'public'
      ORDER BY kd.updated_at DESC
      LIMIT 5
    `)
  };

  res.json(stats);
});

module.exports = router;