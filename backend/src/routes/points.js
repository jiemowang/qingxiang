const express = require('express');
const router = express.Router();
const { db, saveDatabase } = require('../database');

// ====== 用户积分信息 ======

// 获取用户积分信息
router.get('/me', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  const account = db.get(`
    SELECT pa.*, ul.name as level_name, ul.icon as level_icon, ul.min_points
    FROM points_accounts pa
    LEFT JOIN user_levels ul ON pa.level = ul.level
    WHERE pa.user_id = ?
  `, [parseInt(userId)]);

  if (!account) {
    // 创建积分账户
    db.run('INSERT INTO points_accounts (user_id, total_points, level) VALUES (?, 0, 1)', [parseInt(userId)]);
    saveDatabase();
    account = { user_id: parseInt(userId), total_points: 0, level: 1, level_name: '新手' };
  }

  // 获取下一等级信息
  const nextLevel = db.get(`
    SELECT level, name, min_points FROM user_levels
    WHERE min_points > ? ORDER BY min_points ASC LIMIT 1
  `, [account.total_points]);

  // 获取排名
  const rankResult = db.get(`
    SELECT COUNT(*) + 1 as rank FROM points_accounts WHERE total_points > ?
  `, [account.total_points]);

  res.json({
    success: true,
    data: {
      total_points: account.total_points,
      level: account.level,
      level_info: {
        level: account.level,
        name: account.level_name || '新手',
        icon: account.level_icon,
        min_points: account.min_points || 0,
        next_level: nextLevel ? {
          level: nextLevel.level,
          name: nextLevel.name,
          min_points: nextLevel.min_points,
          points_needed: nextLevel.min_points - account.total_points
        } : null
      },
      rank: rankResult?.rank || 1
    }
  });
});

// 获取积分明细
router.get('/transactions', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  const actionType = req.query.action_type || '';
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;
  const offset = (page - 1) * limit;

  let whereClause = 'user_id = ?';
  const params = [parseInt(userId)];

  if (actionType) {
    whereClause += ' AND action_type = ?';
    params.push(actionType);
  }

  const transactions = db.all(`
    SELECT * FROM points_transactions
    WHERE ${whereClause}
    ORDER BY created_at DESC
    LIMIT ? OFFSET ?
  `, [...params, limit, offset]);

  const totalResult = db.get(`SELECT COUNT(*) as total FROM points_transactions WHERE ${whereClause}`, params);

  res.json({
    success: true,
    data: {
      transactions,
      pagination: { page, limit, total: totalResult?.total || 0 }
    }
  });
});

// 获取积分排行榜
router.get('/ranking', (req, res) => {
  const type = req.query.type || 'total';
  const limit = parseInt(req.query.limit) || 10;

  let orderField = 'total_points';
  if (type === 'weekly') {
    // 本周积分排行
    orderField = 'weekly_points';
  } else if (type === 'monthly') {
    orderField = 'monthly_points';
  }

  const ranking = db.all(`
    SELECT pa.total_points, pa.level, u.id, u.username, u.nickname, u.avatar, ul.name as level_name
    FROM points_accounts pa
    JOIN users u ON pa.user_id = u.id
    LEFT JOIN user_levels ul ON pa.level = ul.level
    ORDER BY pa.total_points DESC
    LIMIT ?
  `, [limit]);

  // 获取当前用户排名
  const userId = req.headers['x-user-id'];
  let myRank = null;
  if (userId) {
    const account = db.get('SELECT total_points FROM points_accounts WHERE user_id = ?', [parseInt(userId)]);
    if (account) {
      const rankResult = db.get('SELECT COUNT(*) + 1 as rank FROM points_accounts WHERE total_points > ?', [account.total_points]);
      myRank = { rank: rankResult?.rank || 1, points: account.total_points };
    }
  }

  res.json({
    success: true,
    data: { ranking, my_rank: myRank }
  });
});

// ====== 等级配置 ======

// 获取等级配置列表
router.get('/levels', (req, res) => {
  const levels = db.all('SELECT * FROM user_levels ORDER BY level ASC');
  res.json({ success: true, data: { levels } });
});

// ====== 积分规则 ======

// 获取积分规则（管理员）
router.get('/rules', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  const user = db.get('SELECT role FROM users WHERE id = ?', [parseInt(userId)]);
  if (!user || user.role !== 'admin') {
    return res.status(403).json({ error: '无权限访问' });
  }

  const rules = db.all('SELECT * FROM points_rules ORDER BY id ASC');
  res.json({ success: true, data: { rules } });
});

// 更新积分规则（管理员）
router.put('/rules/:action_type', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  const user = db.get('SELECT role FROM users WHERE id = ?', [parseInt(userId)]);
  if (!user || user.role !== 'admin') {
    return res.status(403).json({ error: '无权限访问' });
  }

  const actionType = req.params.action_type;
  const { points, daily_limit, is_enabled } = req.body;

  db.run(`
    UPDATE points_rules
    SET points = COALESCE(?, points),
        daily_limit = COALESCE(?, daily_limit),
        is_enabled = COALESCE(?, is_enabled),
        updated_at = CURRENT_TIMESTAMP
    WHERE action_type = ?
  `, [points, daily_limit, is_enabled, actionType]);
  saveDatabase();

  res.json({ success: true, message: '积分规则已更新' });
});

// ====== 积分调整 ======

// 管理员调整用户积分
router.post('/adjust', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  const user = db.get('SELECT role FROM users WHERE id = ?', [parseInt(userId)]);
  if (!user || user.role !== 'admin') {
    return res.status(403).json({ error: '无权限访问' });
  }

  const { user_id, points, notes } = req.body;

  if (!user_id || !points) {
    return res.status(400).json({ error: '参数不完整' });
  }

  const account = db.get('SELECT * FROM points_accounts WHERE user_id = ?', [parseInt(user_id)]);
  if (!account) {
    return res.status(404).json({ error: '用户积分账户不存在' });
  }

  const newBalance = account.total_points + parseInt(points);

  // 更新积分
  db.run('UPDATE points_accounts SET total_points = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?', [newBalance, parseInt(user_id)]);

  // 记录明细
  db.run(`
    INSERT INTO points_transactions (user_id, action_type, points, balance_after, notes)
    VALUES (?, 'admin_adjust', ?, ?, ?)
  `, [parseInt(user_id), parseInt(points), newBalance, notes || '管理员调整']);

  // 更新等级
  const newLevel = calculateLevel(newBalance);
  if (newLevel !== account.level) {
    db.run('UPDATE points_accounts SET level = ? WHERE user_id = ?', [newLevel, parseInt(user_id)]);
    db.run('UPDATE users SET level = ? WHERE id = ?', [newLevel, parseInt(user_id)]);
  }

  saveDatabase();

  res.json({
    success: true,
    message: '积分已调整',
    data: { new_balance: newBalance, new_level: newLevel }
  });
});

// 获取今日积分统计
router.get('/today', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  const today = new Date().toISOString().split('T')[0];

  const earnedToday = db.get(`
    SELECT SUM(points) as total FROM points_transactions
    WHERE user_id = ? AND points > 0 AND DATE(created_at) = ?
  `, [parseInt(userId), today]);

  const rules = db.all('SELECT action_type, points, daily_limit FROM points_rules WHERE is_enabled = 1');

  const limits = {};
  for (const rule of rules) {
    const earned = db.get(`
      SELECT SUM(points) as earned FROM points_transactions
      WHERE user_id = ? AND action_type = ? AND DATE(created_at) = ?
    `, [parseInt(userId), rule.action_type, today]);
    limits[rule.action_type] = {
      earned: earned?.earned || 0,
      limit: rule.daily_limit
    };
  }

  res.json({
    success: true,
    data: {
      earned_today: earnedToday?.total || 0,
      limits
    }
  });
});

// ====== 辅助函数 ======

function calculateLevel(points) {
  const levels = db.all('SELECT level, min_points FROM user_levels ORDER BY min_points DESC');
  for (const l of levels) {
    if (points >= l.min_points) {
      return l.level;
    }
  }
  return 1;
}

module.exports = router;