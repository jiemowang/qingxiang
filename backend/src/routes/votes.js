const express = require('express');
const router = express.Router();
const { db, saveDatabase } = require('../database');

// Helper functions for database operations
const all = (sql, params = []) => db.all(sql, params);
const get = (sql, params = []) => db.get(sql, params);
const runWithParams = (sql, params = []) => db.run(sql, params);

// ========== 投票列表 ==========

// GET /api/votes - 获取投票列表
router.get('/', (req, res) => {
  const { page = 1, limit = 10, status = 'active', keyword = '' } = req.query;
  const userId = req.headers['x-user-id'];
  const offset = (parseInt(page) - 1) * parseInt(limit);

  // 构建查询条件
  let whereClause = 'WHERE v.deleted_at IS NULL';
  if (status === 'active') {
    whereClause += ` AND (v.is_closed = 0 AND (v.deadline IS NULL OR v.deadline > datetime('now', 'localtime')))`;
  } else if (status === 'closed') {
    whereClause += ` AND (v.is_closed = 1 OR (v.deadline IS NOT NULL AND v.deadline <= datetime('now', 'localtime')))`;
  }
  if (keyword) {
    whereClause += ` AND v.title LIKE '%${keyword}%'`;
  }

  // 获取投票列表
  const votes = all(`
    SELECT v.*, u.nickname as author_name, u.avatar as author_avatar,
           (SELECT COUNT(*) FROM vote_records vr WHERE vr.vote_id = v.id) as total_votes
    FROM votes v
    JOIN users u ON v.author_id = u.id
    ${whereClause}
    ORDER BY v.created_at DESC
    LIMIT ? OFFSET ?
  `, [parseInt(limit), offset]);

  // 检查当前用户是否已投票
  const votesWithStatus = votes.map(v => {
    const voted = userId ? get(`
      SELECT id FROM vote_records WHERE vote_id = ? AND user_id = ?
    `, [v.id, userId]) : null;
    return {
      ...v,
      is_voted: !!voted,
      is_anonymous: !!v.is_anonymous,
      is_closed: v.is_closed || (v.deadline && new Date(v.deadline) <= new Date())
    };
  });

  // 获取总数
  const totalRow = get(`SELECT COUNT(*) as count FROM votes v ${whereClause}`);
  const total = totalRow?.count || 0;

  res.json({
    votes: votesWithStatus,
    total,
    page: parseInt(page),
    limit: parseInt(limit)
  });
});

// ========== 创建投票 ==========

// POST /api/votes - 创建投票
router.post('/', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  const { title, description, vote_type = 'single', max_choices = 1, is_anonymous = false, allow_change = false, deadline, options } = req.body;

  if (!title || !title.trim()) {
    return res.status(400).json({ error: '标题不能为空' });
  }

  if (!options || options.length < 2) {
    return res.status(400).json({ error: '至少需要2个选项' });
  }

  // 创建投票
  runWithParams(`
    INSERT INTO votes (title, description, vote_type, max_choices, is_anonymous, allow_change, deadline, author_id)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `, [title.trim(), description || '', vote_type, vote_type === 'multiple' ? max_choices : 1, is_anonymous ? 1 : 0, allow_change ? 1 : 0, deadline || null, userId]);

  // 获取新创建的投票ID
  const newVote = get('SELECT * FROM votes ORDER BY id DESC LIMIT 1');

  // 创建选项
  options.forEach((opt, index) => {
    runWithParams(`
      INSERT INTO vote_options (vote_id, content, sort_order, vote_count)
      VALUES (?, ?, ?, 0)
    `, [newVote.id, opt.trim(), index]);
  });

  // 返回创建结果
  const voteOptions = all('SELECT * FROM vote_options WHERE vote_id = ?', [newVote.id]);

  res.json({
    ...newVote,
    options: voteOptions
  });
});

// ========== 投票详情 ==========

// GET /api/votes/:id - 获取投票详情
router.get('/:id', (req, res) => {
  const userId = req.headers['x-user-id'];
  const voteId = req.params.id;

  const vote = get(`
    SELECT v.*, u.nickname as author_name, u.avatar as author_avatar
    FROM votes v
    JOIN users u ON v.author_id = u.id
    WHERE v.id = ? AND v.deleted_at IS NULL
  `, [voteId]);

  if (!vote) {
    return res.status(404).json({ error: '投票不存在' });
  }

  // 获取选项列表
  const options = all(`
    SELECT vo.*,
           (SELECT COUNT(*) FROM vote_records vr WHERE vr.option_ids LIKE '%' || vo.id || '%') as vote_count
    FROM vote_options vo
    WHERE vo.vote_id = ?
    ORDER BY vo.sort_order ASC
  `, [voteId]);

  // 计算总投票数和百分比
  const totalVotes = all('SELECT COUNT(*) as count FROM vote_records WHERE vote_id = ?', [voteId])[0]?.count || 0;
  const optionsWithStats = options.map(opt => ({
    ...opt,
    vote_count: opt.vote_count || 0,
    percentage: totalVotes > 0 ? Math.round((opt.vote_count || 0) / totalVotes * 1000) / 10 : 0
  }));

  // 检查当前用户是否已投票
  const myVote = userId ? get('SELECT * FROM vote_records WHERE vote_id = ? AND user_id = ?', [voteId, userId]) : null;
  const myVotes = myVote ? JSON.parse(myVote.option_ids) : [];

  // 检查是否可以投票
  const isClosed = vote.is_closed || (vote.deadline && new Date(vote.deadline) <= new Date());
  const canVote = userId && !isClosed && (!myVote || vote.allow_change);

  // 检查是否可以编辑
  const canEdit = userId && (parseInt(userId) === vote.author_id);

  res.json({
    ...vote,
    options: optionsWithStats,
    total_votes: totalVotes,
    is_voted: !!myVote,
    my_votes: myVotes,
    can_vote: canVote,
    can_edit: canEdit,
    is_closed: isClosed,
    is_anonymous: !!vote.is_anonymous
  });
});

// ========== 参与投票 ==========

// POST /api/votes/:id/vote - 提交投票
router.post('/:id/vote', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  const voteId = req.params.id;
  const { option_ids } = req.body;

  if (!option_ids || option_ids.length === 0) {
    return res.status(400).json({ error: '请选择投票选项' });
  }

  // 获取投票信息
  const vote = get('SELECT * FROM votes WHERE id = ? AND deleted_at IS NULL', [voteId]);
  if (!vote) {
    return res.status(404).json({ error: '投票不存在' });
  }

  // 检查是否已截止
  const isClosed = vote.is_closed || (vote.deadline && new Date(vote.deadline) <= new Date());
  if (isClosed) {
    return res.status(400).json({ error: '投票已截止' });
  }

  // 检查选项数量
  if (vote.vote_type === 'single' && option_ids.length > 1) {
    return res.status(400).json({ error: '单选投票只能选择一个选项' });
  }
  if (vote.vote_type === 'multiple' && option_ids.length > vote.max_choices) {
    return res.status(400).json({ error: `最多只能选择${vote.max_choices}个选项` });
  }

  // 检查是否已投票
  const existingVote = get('SELECT * FROM vote_records WHERE vote_id = ? AND user_id = ?', [voteId, userId]);

  if (existingVote) {
    if (!vote.allow_change) {
      return res.status(400).json({ error: '您已参与过投票' });
    }
    // 更新投票
    runWithParams(`
      UPDATE vote_records SET option_ids = ?, updated_at = datetime('now', 'localtime')
      WHERE vote_id = ? AND user_id = ?
    `, [JSON.stringify(option_ids), voteId, userId]);
  } else {
    // 新投票
    runWithParams(`
      INSERT INTO vote_records (vote_id, user_id, option_ids)
      VALUES (?, ?, ?)
    `, [voteId, userId, JSON.stringify(option_ids)]);
  }

  res.json({ success: true, message: '投票成功' });
});

// ========== 投票结果 ==========

// GET /api/votes/:id/results - 获取投票结果
router.get('/:id/results', (req, res) => {
  const userId = req.headers['x-user-id'];
  const voteId = req.params.id;

  const vote = get(`
    SELECT v.*, u.nickname as author_name
    FROM votes v
    JOIN users u ON v.author_id = u.id
    WHERE v.id = ? AND v.deleted_at IS NULL
  `, [voteId]);

  if (!vote) {
    return res.status(404).json({ error: '投票不存在' });
  }

  // 获取选项统计
  const options = all(`
    SELECT vo.*,
           (SELECT COUNT(*) FROM vote_records vr WHERE vr.option_ids LIKE '%' || vo.id || '%') as vote_count
    FROM vote_options vo
    WHERE vo.vote_id = ?
    ORDER BY vo.vote_count DESC, vo.sort_order ASC
  `, [voteId]);

  const totalVotes = all('SELECT COUNT(*) as count FROM vote_records WHERE vote_id = ?', [voteId])[0]?.count || 0;

  // 获取投票者名单（实名投票且是发起者时可查看）
  const canViewVoters = !vote.is_anonymous && userId && parseInt(userId) === vote.author_id;

  const optionsWithVoters = options.map(opt => {
    let voters = [];
    if (canViewVoters) {
      // 查找选择该选项的投票者
      const records = all(`
        SELECT vr.*, u.nickname, u.avatar
        FROM vote_records vr
        JOIN users u ON vr.user_id = u.id
        WHERE vr.vote_id = ? AND vr.option_ids LIKE '%' || ? || '%'
      `, [voteId, opt.id]);
      voters = records.map(r => ({
        id: r.user_id,
        nickname: r.nickname,
        avatar: r.avatar
      }));
    }

    return {
      ...opt,
      vote_count: opt.vote_count || 0,
      percentage: totalVotes > 0 ? Math.round((opt.vote_count || 0) / totalVotes * 1000) / 10 : 0,
      voters
    };
  });

  res.json({
    vote: {
      id: vote.id,
      title: vote.title,
      total_votes: totalVotes,
      is_anonymous: vote.is_anonymous
    },
    options: optionsWithVoters
  });
});

// ========== 编辑投票 ==========

// PUT /api/votes/:id - 编辑投票
router.put('/:id', (req, res) => {
  const userId = req.headers['x-user-id'];
  const voteId = req.params.id;

  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  const vote = get('SELECT * FROM votes WHERE id = ? AND deleted_at IS NULL', [voteId]);
  if (!vote) {
    return res.status(404).json({ error: '投票不存在' });
  }

  // 权限检查
  if (parseInt(userId) !== vote.author_id) {
    return res.status(403).json({ error: '无权限编辑此投票' });
  }

  const { title, description, options } = req.body;

  // 更新投票信息
  if (title || description) {
    runWithParams(`
      UPDATE votes SET title = ?, description = ?, updated_at = datetime('now', 'localtime')
      WHERE id = ?
    `, [title?.trim() || vote.title, description || vote.description, voteId]);
  }

  // 更新选项
  if (options && options.length >= 2) {
    // 删除旧选项（保留有投票的选项）
    const existingOptions = all('SELECT * FROM vote_options WHERE vote_id = ?', [voteId]);
    existingOptions.forEach(opt => {
      const hasVote = all("SELECT COUNT(*) as count FROM vote_records WHERE vote_id = ? AND option_ids LIKE '%' || ? || '%'", [voteId, opt.id])[0]?.count > 0;
      const newOpt = options.find(o => o.id === opt.id);
      if (!newOpt && !hasVote) {
        runWithParams('DELETE FROM vote_options WHERE id = ?', [opt.id]);
      }
    });

    // 更新或添加选项
    options.forEach((opt, index) => {
      if (opt.id) {
        // 更新现有选项
        runWithParams('UPDATE vote_options SET content = ?, sort_order = ? WHERE id = ?', [opt.content, index, opt.id]);
      } else if (opt.content) {
        // 添加新选项
        runWithParams('INSERT INTO vote_options (vote_id, content, sort_order) VALUES (?, ?, ?)', [voteId, opt.content, index]);
      }
    });
  }

  // 返回更新后的投票
  const updatedVote = get('SELECT * FROM votes WHERE id = ?', [voteId]);
  const updatedOptions = all('SELECT * FROM vote_options WHERE vote_id = ? ORDER BY sort_order ASC', [voteId]);

  res.json({ ...updatedVote, options: updatedOptions });
});

// ========== 删除投票 ==========

// DELETE /api/votes/:id - 删除投票（软删除）
router.delete('/:id', (req, res) => {
  const userId = req.headers['x-user-id'];
  const voteId = req.params.id;

  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  const vote = get('SELECT * FROM votes WHERE id = ? AND deleted_at IS NULL', [voteId]);
  if (!vote) {
    return res.status(404).json({ error: '投票不存在' });
  }

  // 权限检查：发起者或管理员
  const user = get('SELECT role FROM users WHERE id = ?', [userId]);
  if (parseInt(userId) !== vote.author_id && user?.role !== 'admin') {
    return res.status(403).json({ error: '无权限删除此投票' });
  }

  // 软删除
  runWithParams(`UPDATE votes SET deleted_at = datetime('now', 'localtime') WHERE id = ?`, [voteId]);

  res.json({ success: true });
});

// ========== 提前结束投票 ==========

// PUT /api/votes/:id/close - 提前结束投票
router.put('/:id/close', (req, res) => {
  const userId = req.headers['x-user-id'];
  const voteId = req.params.id;

  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  const vote = get('SELECT * FROM votes WHERE id = ? AND deleted_at IS NULL', [voteId]);
  if (!vote) {
    return res.status(404).json({ error: '投票不存在' });
  }

  // 权限检查
  if (parseInt(userId) !== vote.author_id) {
    return res.status(403).json({ error: '无权限操作' });
  }

  runWithParams(`UPDATE votes SET is_closed = 1, updated_at = datetime('now', 'localtime') WHERE id = ?`, [voteId]);

  res.json({ success: true, message: '投票已关闭' });
});

// ========== 延长截止时间 ==========

// PUT /api/votes/:id/extend - 延长截止时间
router.put('/:id/extend', (req, res) => {
  const userId = req.headers['x-user-id'];
  const voteId = req.params.id;

  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  const vote = get('SELECT * FROM votes WHERE id = ? AND deleted_at IS NULL', [voteId]);
  if (!vote) {
    return res.status(404).json({ error: '投票不存在' });
  }

  // 权限检查
  if (parseInt(userId) !== vote.author_id) {
    return res.status(403).json({ error: '无权限操作' });
  }

  const { deadline } = req.body;
  if (!deadline) {
    return res.status(400).json({ error: '请提供新的截止时间' });
  }

  runWithParams(`
    UPDATE votes SET deadline = ?, is_closed = 0, updated_at = datetime('now', 'localtime')
    WHERE id = ?
  `, [deadline, voteId]);

  res.json({ success: true, message: '截止时间已更新' });
});

// ========== 导出投票数据 ==========

// GET /api/votes/:id/export - 导出投票结果为CSV
router.get('/:id/export', (req, res) => {
  const userId = req.headers['x-user-id'];
  const voteId = req.params.id;

  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  const vote = get('SELECT * FROM votes WHERE id = ? AND deleted_at IS NULL', [voteId]);
  if (!vote) {
    return res.status(404).json({ error: '投票不存在' });
  }

  // 获取选项统计
  const options = all(`
    SELECT vo.*,
           (SELECT COUNT(*) FROM vote_records vr WHERE vr.option_ids LIKE '%' || vo.id || '%') as vote_count
    FROM vote_options vo
    WHERE vo.vote_id = ?
    ORDER BY vo.sort_order ASC
  `, [voteId]);

  const totalVotes = all('SELECT COUNT(*) as count FROM vote_records WHERE vote_id = ?', [voteId])[0]?.count || 0;

  // 获取投票者名单（实名投票）
  const canViewVoters = !vote.is_anonymous && parseInt(userId) === vote.author_id;

  // 构建CSV内容
  let csvContent = '选项,票数,百分比';
  if (canViewVoters) {
    csvContent += ',投票者';
  }
  csvContent += '\n';

  options.forEach(opt => {
    const percentage = totalVotes > 0 ? Math.round((opt.vote_count || 0) / totalVotes * 100) : 0;
    let row = `${opt.content},${opt.vote_count || 0},${percentage}%`;

    if (canViewVoters) {
      const records = all(`
        SELECT u.nickname
        FROM vote_records vr
        JOIN users u ON vr.user_id = u.id
        WHERE vr.vote_id = ? AND vr.option_ids LIKE '%' || ? || '%'
      `, [voteId, opt.id]);
      const voters = records.map(r => r.nickname).join(';');
      row += `,${voters}`;
    }

    csvContent += row + '\n';
  });

  // 设置响应头
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="vote_${voteId}_results.csv"`);

  // 添加UTF-8 BOM以确保Excel正确识别中文
  res.send('\ufeff' + csvContent);
});

module.exports = router;