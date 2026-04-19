const { db, saveDatabase } = require('../database');

// 舆情检测
function detectSentiment(content) {
  try {
    const keywords = db.all(`
      SELECT * FROM sentiment_keywords
      WHERE is_enabled = 1 AND deleted_at IS NULL
    `);

    const matches = [];
    for (const kw of keywords) {
      const pattern = kw.pattern || kw.keyword;
      try {
        const regex = new RegExp(pattern, 'i');
        if (regex.test(content)) {
          matches.push(kw);
        }
      } catch (e) {
        // 正则表达式错误，使用简单匹配
        if (content.toLowerCase().includes(kw.keyword.toLowerCase())) {
          matches.push(kw);
        }
      }
    }
    return matches;
  } catch (e) {
    return [];
  }
}

// 创建舆情帖子记录
function createSentimentPost(postId, matchedKeywords) {
  if (matchedKeywords.length === 0) return;

  const keywordIds = matchedKeywords.map(k => k.id).join(',');
  const keywordNames = matchedKeywords.map(k => k.keyword).join(',');
  const severity = getHighestSeverity(matchedKeywords);
  const heatScore = 0;

  db.run(`
    INSERT INTO sentiment_posts (post_id, keyword_ids, matched_keywords, severity, heat_score)
    VALUES (?, ?, ?, ?, ?)
  `, [postId, keywordIds, keywordNames, severity, heatScore]);
  saveDatabase();

  // 通知管理员
  const admins = db.all('SELECT id FROM users WHERE role = "admin"');
  for (const admin of admins) {
    db.run(`
      INSERT INTO notifications (user_id, type, content, post_id)
      VALUES (?, 'sentiment', '发现新的舆情帖子，请及时处理', ?)
    `, [admin.id, postId]);
  }
  saveDatabase();
}

function getHighestSeverity(matches) {
  const severityOrder = ['critical', 'high', 'medium', 'low'];
  for (const s of severityOrder) {
    if (matches.some(m => m.severity === s)) {
      return s;
    }
  }
  return 'medium';
}

// 积分奖励
function awardPoints(userId, actionType, relatedType, relatedId) {
  try {
    const rule = db.get(`
      SELECT * FROM points_rules WHERE action_type = ? AND is_enabled = 1
    `, [actionType]);

    if (!rule) return false;

    // 每日上限检查
    if (rule.daily_limit !== null) {
      const today = new Date().toISOString().split('T')[0];
      const todayTotal = db.get(`
        SELECT SUM(points) as total FROM points_transactions
        WHERE user_id = ? AND action_type = ? AND DATE(created_at) = ?
      `, [userId, actionType, today]);

      if (todayTotal && todayTotal.total >= rule.daily_limit) {
        return false;
      }
    }

    // 获取当前积分
    const account = db.get('SELECT * FROM points_accounts WHERE user_id = ?', [userId]);
    if (!account) {
      db.run('INSERT INTO points_accounts (user_id, total_points, level) VALUES (?, 0, 1)', [userId]);
      saveDatabase();
    }

    const currentPoints = account?.total_points || 0;
    const newPoints = currentPoints + rule.points;

    // 更新积分账户
    db.run(`
      UPDATE points_accounts SET total_points = ?, level = ?, updated_at = CURRENT_TIMESTAMP
      WHERE user_id = ?
    `, [newPoints, calculateLevel(newPoints), userId]);

    // 记录明细
    db.run(`
      INSERT INTO points_transactions (user_id, action_type, points, balance_after, related_type, related_id)
      VALUES (?, ?, ?, ?, ?, ?)
    `, [userId, actionType, rule.points, newPoints, relatedType || null, relatedId || null]);

    // 更新用户表的积分字段
    db.run('UPDATE users SET points = ?, level = ? WHERE id = ?', [newPoints, calculateLevel(newPoints), userId]);

    saveDatabase();
    return true;
  } catch (e) {
    console.error('Award points error:', e);
    return false;
  }
}

// 扣除积分（删帖时）
function revertPoints(userId, actionType, relatedId) {
  try {
    const rule = db.get('SELECT * FROM points_rules WHERE action_type = ? AND is_enabled = 1', [actionType]);
    if (!rule || rule.points <= 0) return false;

    const account = db.get('SELECT * FROM points_accounts WHERE user_id = ?', [userId]);
    if (!account) return false;

    const currentPoints = account.total_points;
    const deductPoints = Math.min(rule.points, currentPoints); // 不扣成负数
    const newPoints = currentPoints - deductPoints;

    db.run('UPDATE points_accounts SET total_points = ?, level = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?', [newPoints, calculateLevel(newPoints), userId]);
    db.run('UPDATE users SET points = ?, level = ? WHERE id = ?', [newPoints, calculateLevel(newPoints), userId]);
    db.run(`
      INSERT INTO points_transactions (user_id, action_type, points, balance_after, related_type, related_id, notes)
      VALUES (?, ?, ?, ?, 'post', ?, '删除帖子扣回积分')
    `, [userId, `revert_${actionType}`, -deductPoints, newPoints, relatedId]);
    saveDatabase();
    return true;
  } catch (e) {
    console.error('Revert points error:', e);
    return false;
  }
}

// 计算等级
function calculateLevel(points) {
  const levels = [
    { level: 7, min: 5000 },
    { level: 6, min: 2000 },
    { level: 5, min: 1000 },
    { level: 4, min: 500 },
    { level: 3, min: 200 },
    { level: 2, min: 50 },
    { level: 1, min: 0 }
  ];
  for (const l of levels) {
    if (points >= l.min) {
      return l.level;
    }
  }
  return 1;
}

module.exports = {
  detectSentiment,
  createSentimentPost,
  awardPoints,
  revertPoints,
  calculateLevel
};