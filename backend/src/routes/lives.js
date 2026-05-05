const express = require('express');
const router = express.Router();
const { db, saveDatabase } = require('../database');
const { getViewerCount, broadcastLiveStarted, broadcastLiveEnded, getIO } = require('../socket');

// Helper functions - db 已经封装了 run/get/all 并会自动 saveDatabase
const all = (sql, params = []) => db.all(sql, params);
const get = (sql, params = []) => db.get(sql, params);
const runWithParams = (sql, params = []) => db.run(sql, params);

// ========== T009: POST /api/lives - 创建直播 ==========

router.post('/', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  const { title, description, start_time, cover_url, permission_type } = req.body;

  if (!title || !title.trim()) {
    return res.status(400).json({ error: '标题不能为空' });
  }

  if (!start_time) {
    return res.status(400).json({ error: '请设置开始时间' });
  }

  // 检查开始时间是否早于当前时间
  const startTime = new Date(start_time);
  const now = new Date();
  if (startTime < now) {
    return res.status(400).json({ error: '开始时间不能早于当前时间' });
  }

  // 先创建直播（stream_url 暂时为空）
  runWithParams(`
    INSERT INTO lives (title, description, start_time, cover_url, permission_type, stream_url, push_url, author_id)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `, [title.trim(), description || '', start_time, cover_url || null, permission_type || 'public', '', '', userId]);

  // 获取新创建的直播
  const newLive = get('SELECT * FROM lives ORDER BY id DESC LIMIT 1');

  // 用 live_id 更新真实直播地址
  const stream_url = `http://47.253.169.120:8082/live/${newLive.id}.flv`;
  const push_url = `rtmp://47.253.169.120:1935/live/${newLive.id}`;
  runWithParams('UPDATE lives SET stream_url = ?, push_url = ? WHERE id = ?', [stream_url, push_url, newLive.id]);

  // 创建统计记录
  runWithParams(`INSERT INTO live_stats (live_id) VALUES (?)`, [newLive.id]);

  // 获取作者信息
  const author = get('SELECT nickname, avatar FROM users WHERE id = ?', [userId]);

  // 返回更新后的数据
  const updatedLive = get('SELECT * FROM lives WHERE id = ?', [newLive.id]);

  res.json({
    ...updatedLive,
    author_name: author?.nickname,
    author_avatar: author?.avatar || '/default-avatar.png'
  });
});

// ========== T010: GET /api/lives - 获取直播列表 ==========

router.get('/', (req, res) => {
  const { page = 1, limit = 10, status = 'all', keyword = '' } = req.query;
  const userId = req.headers['x-user-id'];
  const offset = (parseInt(page) - 1) * parseInt(limit);

  // 构建查询条件
  let whereClause = 'WHERE l.deleted_at IS NULL';
  if (status !== 'all') {
    whereClause += ` AND l.status = '${status}'`;
  }
  if (keyword) {
    whereClause += ` AND l.title LIKE '%${keyword}%'`;
  }

  // 获取直播列表
  const lives = all(`
    SELECT l.*, u.nickname as author_name, u.avatar as author_avatar
    FROM lives l
    JOIN users u ON l.author_id = u.id
    ${whereClause}
    ORDER BY l.start_time DESC
    LIMIT ? OFFSET ?
  `, [parseInt(limit), offset]);

  // 获取每个直播的预约数和当前观看人数
  const livesWithStats = lives.map(live => {
    const reservationCount = get(`
      SELECT COUNT(*) as count FROM live_reservations WHERE live_id = ?
    `, [live.id])?.count || 0;

    const isReserved = userId ? get(`
      SELECT id FROM live_reservations WHERE live_id = ? AND user_id = ?
    `, [live.id, userId]) : null;

    const currentViewers = getViewerCount(live.id);

    return {
      ...live,
      reservation_count: reservationCount,
      is_reserved: !!isReserved,
      can_edit: userId && parseInt(userId) === live.author_id,
      current_viewers: currentViewers
    };
  });

  // 获取总数
  const totalRow = get(`SELECT COUNT(*) as count FROM lives l ${whereClause}`);
  const total = totalRow?.count || 0;

  res.json({
    lives: livesWithStats,
    total,
    page: parseInt(page),
    limit: parseInt(limit)
  });
});

// ========== 管理接口：更新所有直播的演示视频地址 ==========

router.put('/update-demo-url', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  // 检查是否是管理员
  const user = get('SELECT role FROM users WHERE id = ?', [userId]);
  if (user?.role !== 'admin') {
    return res.status(403).json({ error: '仅管理员可操作' });
  }

  // 获取所有直播并更新为真实直播地址
  const lives = all('SELECT id FROM lives WHERE deleted_at IS NULL');
  lives.forEach(live => {
    const stream_url = `http://47.253.169.120:8082/live/${live.id}.flv`;
    const push_url = `rtmp://47.253.169.120:1935/live/${live.id}`;
    runWithParams('UPDATE lives SET stream_url = ?, push_url = ? WHERE id = ?', [stream_url, push_url, live.id]);
  });

  // 更新录制地址
  const demo_url = 'https://media.w3.org/2010/05/sintel/trailer.mp4';
  runWithParams('UPDATE lives SET recording_url = ? WHERE recording_url IS NOT NULL', [demo_url]);

  const count = get('SELECT COUNT(*) as count FROM lives WHERE deleted_at IS NULL')?.count || 0;

  res.json({
    success: true,
    message: `已更新 ${count} 个直播的演示视频地址`,
    demo_url: demo_url
  });
});

// ========== T011: GET /api/lives/:id - 获取直播详情 ==========

router.get('/:id', (req, res) => {
  const userId = req.headers['x-user-id'];
  const liveId = req.params.id;

  const live = get(`
    SELECT l.*, u.nickname as author_name, u.avatar as author_avatar
    FROM lives l
    JOIN users u ON l.author_id = u.id
    WHERE l.id = ? AND l.deleted_at IS NULL
  `, [liveId]);

  if (!live) {
    return res.status(404).json({ error: '直播不存在' });
  }

  // 检查权限 (US7)
  if (live.permission_type === 'private' && userId && parseInt(userId) !== live.author_id) {
    return res.status(403).json({ error: '无权限观看此直播' });
  }

  // 获取预约信息
  const isReserved = userId ? get(`
    SELECT id FROM live_reservations WHERE live_id = ? AND user_id = ?
  `, [liveId, userId]) : null;

  const reservationCount = get(`
    SELECT COUNT(*) as count FROM live_reservations WHERE live_id = ?
  `, [liveId])?.count || 0;

  // 获取统计信息
  const stats = get('SELECT * FROM live_stats WHERE live_id = ?', [liveId]);
  const currentViewers = getViewerCount(liveId);

  res.json({
    ...live,
    is_reserved: !!isReserved,
    reservation_count: reservationCount,
    can_edit: userId && parseInt(userId) === live.author_id,
    can_view: true,
    peak_viewers: stats?.peak_viewers || 0,
    total_viewers: stats?.total_viewers || 0,
    current_viewers: currentViewers
  });
});

// ========== T012: PUT /api/lives/:id - 编辑直播 ==========

router.put('/:id', (req, res) => {
  const userId = req.headers['x-user-id'];
  const liveId = req.params.id;

  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  const live = get('SELECT * FROM lives WHERE id = ? AND deleted_at IS NULL', [liveId]);
  if (!live) {
    return res.status(404).json({ error: '直播不存在' });
  }

  // 权限检查
  if (parseInt(userId) !== live.author_id) {
    return res.status(403).json({ error: '无权限编辑此直播' });
  }

  // 只能编辑未开始的直播
  if (live.status !== 'pending') {
    return res.status(400).json({ error: '直播已开始或已结束，无法编辑' });
  }

  const { title, description, start_time, cover_url } = req.body;

  // 更新直播信息 - 使用 ?? 将 undefined 转为 null（保留空字符串）
  runWithParams(`
    UPDATE lives SET
      title = COALESCE(?, title),
      description = COALESCE(?, description),
      start_time = COALESCE(?, start_time),
      cover_url = COALESCE(?, cover_url),
      updated_at = datetime('now', 'localtime')
    WHERE id = ?
  `, [title?.trim() ?? null, description ?? null, start_time ?? null, cover_url ?? null, liveId]);

  // 返回更新后的直播
  const updatedLive = get(`
    SELECT l.*, u.nickname as author_name, u.avatar as author_avatar
    FROM lives l
    JOIN users u ON l.author_id = u.id
    WHERE l.id = ?
  `, [liveId]);

  res.json(updatedLive);
});

// ========== T013: DELETE /api/lives/:id - 删除直播 ==========

router.delete('/:id', (req, res) => {
  const userId = req.headers['x-user-id'];
  const liveId = req.params.id;

  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  const live = get('SELECT * FROM lives WHERE id = ? AND deleted_at IS NULL', [liveId]);
  if (!live) {
    return res.status(404).json({ error: '直播不存在' });
  }

  // 权限检查：发起者或管理员
  const user = get('SELECT role FROM users WHERE id = ?', [userId]);
  if (parseInt(userId) !== live.author_id && user?.role !== 'admin') {
    return res.status(403).json({ error: '无权限删除此直播' });
  }

  // 软删除
  runWithParams(`UPDATE lives SET deleted_at = datetime('now', 'localtime') WHERE id = ?`, [liveId]);

  res.json({ success: true });
});

// ========== T014: PUT /api/lives/:id/start - 开始直播 ==========

router.put('/:id/start', (req, res) => {
  const userId = req.headers['x-user-id'];
  const liveId = req.params.id;

  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  const live = get('SELECT * FROM lives WHERE id = ? AND deleted_at IS NULL', [liveId]);
  if (!live) {
    return res.status(404).json({ error: '直播不存在' });
  }

  // 权限检查
  if (parseInt(userId) !== live.author_id) {
    return res.status(403).json({ error: '无权限操作' });
  }

  // 检查状态
  if (live.status !== 'pending') {
    return res.status(400).json({ error: '直播状态不允许开始' });
  }

  // 检查是否已有正在进行的直播（一个主播同时只能有一场直播）
  const existingOngoing = get(
    'SELECT id, title FROM lives WHERE author_id = ? AND status = ? AND deleted_at IS NULL',
    [userId, 'ongoing']
  );
  if (existingOngoing) {
    return res.status(400).json({
      error: `您已有正在进行的直播「${existingOngoing.title}」，请先结束该直播后再开始新直播`
    });
  }

  // 更新状态
  runWithParams(`UPDATE lives SET status = 'ongoing', updated_at = datetime('now', 'localtime') WHERE id = ?`, [liveId]);

  // 广播直播开始 (US2)
  broadcastLiveStarted(liveId);

  res.json({
    success: true,
    stream_url: live.stream_url
  });
});

// ========== T015: PUT /api/lives/:id/end - 结束直播 ==========

router.put('/:id/end', (req, res) => {
  const userId = req.headers['x-user-id'];
  const liveId = req.params.id;

  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  const live = get('SELECT * FROM lives WHERE id = ? AND deleted_at IS NULL', [liveId]);
  if (!live) {
    return res.status(404).json({ error: '直播不存在' });
  }

  // 权限检查
  if (parseInt(userId) !== live.author_id) {
    return res.status(403).json({ error: '无权限操作' });
  }

  // 检查状态
  if (live.status !== 'ongoing') {
    return res.status(400).json({ error: '直播未在进行中' });
  }

  // 模拟录制文件 (US5) - 本地演示模式使用同一个演示视频
  const recording_url = 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4';

  // 更新状态
  runWithParams(`
    UPDATE lives SET
      status = 'ended',
      end_time = datetime('now', 'localtime'),
      has_recording = 1,
      recording_url = ?,
      updated_at = datetime('now', 'localtime')
    WHERE id = ?
  `, [recording_url, liveId]);

  // 广播直播结束 (US2)
  broadcastLiveEnded(liveId, true);

  res.json({
    success: true,
    has_recording: true,
    recording_url: recording_url
  });
});

// ========== T028: POST /api/lives/:id/reserve - 预约直播 ==========

router.post('/:id/reserve', (req, res) => {
  const userId = req.headers['x-user-id'];
  const liveId = req.params.id;

  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  const live = get('SELECT * FROM lives WHERE id = ? AND deleted_at IS NULL', [liveId]);
  if (!live) {
    return res.status(404).json({ error: '直播不存在' });
  }

  // 检查直播状态
  if (live.status !== 'pending') {
    return res.status(400).json({ error: '直播已开始或已结束，无法预约' });
  }

  // 检查是否已预约
  const existing = get('SELECT id FROM live_reservations WHERE live_id = ? AND user_id = ?', [liveId, userId]);
  if (existing) {
    return res.status(400).json({ error: '您已预约此直播' });
  }

  // 创建预约
  runWithParams(`INSERT INTO live_reservations (user_id, live_id) VALUES (?, ?)`, [userId, liveId]);

  // 获取预约数
  const reservationCount = get(`SELECT COUNT(*) as count FROM live_reservations WHERE live_id = ?`, [liveId])?.count || 0;

  res.json({
    success: true,
    reservation_count: reservationCount
  });
});

// ========== T029: DELETE /api/lives/:id/reserve - 取消预约 ==========

router.delete('/:id/reserve', (req, res) => {
  const userId = req.headers['x-user-id'];
  const liveId = req.params.id;

  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  // 删除预约
  runWithParams(`DELETE FROM live_reservations WHERE live_id = ? AND user_id = ?`, [liveId, userId]);

  // 获取预约数
  const reservationCount = get(`SELECT COUNT(*) as count FROM live_reservations WHERE live_id = ?`, [liveId])?.count || 0;

  res.json({
    success: true,
    reservation_count: reservationCount
  });
});

// ========== T033: GET /api/lives/:id/chats - 获取聊天历史 ==========

router.get('/:id/chats', (req, res) => {
  const { page = 1, limit = 50 } = req.query;
  const liveId = req.params.id;
  const offset = (parseInt(page) - 1) * parseInt(limit);

  const chats = all(`
    SELECT id, user_id, user_name, user_avatar, content, created_at
    FROM live_chats
    WHERE live_id = ?
    ORDER BY created_at DESC
    LIMIT ? OFFSET ?
  `, [liveId, parseInt(limit), offset]);

  // 反转顺序（最早的在前）
  chats.reverse();

  const total = get(`SELECT COUNT(*) as count FROM live_chats WHERE live_id = ?`, [liveId])?.count || 0;

  res.json({
    chats,
    total,
    page: parseInt(page),
    limit: parseInt(limit)
  });
});

// ========== T043: GET /api/lives/:id/stats - 获取直播统计 ==========

router.get('/:id/stats', (req, res) => {
  const userId = req.headers['x-user-id'];
  const liveId = req.params.id;

  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  const live = get('SELECT * FROM lives WHERE id = ? AND deleted_at IS NULL', [liveId]);
  if (!live) {
    return res.status(404).json({ error: '直播不存在' });
  }

  // 权限检查：发起者或管理员可查看
  const user = get('SELECT role FROM users WHERE id = ?', [userId]);
  if (parseInt(userId) !== live.author_id && user?.role !== 'admin') {
    return res.status(403).json({ error: '无权限查看统计' });
  }

  const stats = get('SELECT * FROM live_stats WHERE live_id = ?', [liveId]);
  const currentViewers = getViewerCount(liveId);

  // 获取预约人数
  const reservationCount = get(`SELECT COUNT(*) as count FROM live_reservations WHERE live_id = ?`, [liveId])?.count || 0;

  res.json({
    live_id: parseInt(liveId),
    peak_viewers: stats?.peak_viewers || 0,
    total_viewers: stats?.total_viewers || 0,
    avg_duration: stats?.avg_duration || 0,
    current_viewers: currentViewers,
    reservation_count: reservationCount,
    status: live.status
  });
});

module.exports = router;