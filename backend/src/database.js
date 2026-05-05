const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, '../data/forum.db');
let db;
let SQL;

// 初始化数据库
async function initDatabase() {
  SQL = await initSqlJs();

  // 尝试加载已有数据库
  if (fs.existsSync(DB_PATH)) {
    const buffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(buffer);
  } else {
    db = new SQL.Database();
  }

  // 创建表
  createTables();

  // 插入默认数据
  insertDefaultData();

  // 保存数据库
  saveDatabase();

  console.log('✅ 数据库初始化完成');
}

function createTables() {
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      nickname TEXT NOT NULL,
      avatar TEXT DEFAULT '/default-avatar.png',
      role TEXT DEFAULT 'user',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      sort_order INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS posts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      category_id INTEGER NOT NULL,
      author_id INTEGER NOT NULL,
      view_count INTEGER DEFAULT 0,
      is_top INTEGER DEFAULT 0,
      is_featured INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (category_id) REFERENCES categories(id),
      FOREIGN KEY (author_id) REFERENCES users(id)
    )
  `);

  // 如果表已存在，尝试添加新字段
  try {
    db.run(`ALTER TABLE posts ADD COLUMN is_featured INTEGER DEFAULT 0`);
  } catch (e) {
    // 字段已存在，忽略错误
  }
  try {
    db.run(`ALTER TABLE posts ADD COLUMN is_anonymous INTEGER DEFAULT 0`);
  } catch (e) {
    // 字段已存在，忽略错误
  }
  try {
    db.run(`ALTER TABLE posts ADD COLUMN deleted_at DATETIME DEFAULT NULL`);
  } catch (e) {
    // 字段已存在，忽略错误
  }
  try {
    db.run(`ALTER TABLE posts ADD COLUMN status TEXT DEFAULT 'published'`);
  } catch (e) {
    // 字段已存在，忽略错误
  }
  // 图片支持字段
  try {
    db.run(`ALTER TABLE posts ADD COLUMN has_images INTEGER DEFAULT 0`);
  } catch (e) {}
  try {
    db.run(`ALTER TABLE posts ADD COLUMN image_count INTEGER DEFAULT 0`);
  } catch (e) {}
  try {
    db.run(`ALTER TABLE posts ADD COLUMN content_type TEXT DEFAULT 'text'`);
  } catch (e) {}

  // users表添加禁言字段和积分字段
  try {
    db.run(`ALTER TABLE users ADD COLUMN is_banned INTEGER DEFAULT 0`);
  } catch (e) {
    // 字段已存在，忽略错误
  }
  try {
    db.run(`ALTER TABLE users ADD COLUMN points INTEGER DEFAULT 0`);
  } catch (e) {}
  try {
    db.run(`ALTER TABLE users ADD COLUMN level INTEGER DEFAULT 1`);
  } catch (e) {}

  // 创建敏感词表
  db.run(`
    CREATE TABLE IF NOT EXISTS sensitive_words (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      word TEXT NOT NULL UNIQUE,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS comments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      post_id INTEGER NOT NULL,
      content TEXT NOT NULL,
      author_id INTEGER NOT NULL,
      parent_id INTEGER DEFAULT NULL,
      is_anonymous INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (post_id) REFERENCES posts(id),
      FOREIGN KEY (author_id) REFERENCES users(id),
      FOREIGN KEY (parent_id) REFERENCES comments(id)
    )
  `);

  // comments表添加匿名字段和图片字段
  try {
    db.run(`ALTER TABLE comments ADD COLUMN is_anonymous INTEGER DEFAULT 0`);
  } catch (e) {
    // 字段已存在，忽略错误
  }
  try {
    db.run(`ALTER TABLE comments ADD COLUMN has_images INTEGER DEFAULT 0`);
  } catch (e) {}
  try {
    db.run(`ALTER TABLE comments ADD COLUMN image_count INTEGER DEFAULT 0`);
  } catch (e) {}
  try {
    db.run(`ALTER TABLE comments ADD COLUMN content_type TEXT DEFAULT 'text'`);
  } catch (e) {}

  db.run(`
    CREATE TABLE IF NOT EXISTS likes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      target_type TEXT NOT NULL,
      target_id INTEGER NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id),
      UNIQUE(user_id, target_type, target_id)
    )
  `);

  // 创建通知表
  db.run(`
    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      type TEXT NOT NULL,
      title TEXT,
      content TEXT NOT NULL,
      post_id INTEGER,
      comment_id INTEGER,
      trigger_user_id INTEGER,
      trigger_comment_content TEXT,
      is_read INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (post_id) REFERENCES posts(id),
      FOREIGN KEY (comment_id) REFERENCES comments(id),
      FOREIGN KEY (trigger_user_id) REFERENCES users(id)
    )
  `);

  // notifications表添加title字段
  try {
    db.run(`ALTER TABLE notifications ADD COLUMN title TEXT`);
  } catch (e) {}
  // 修改post_id允许NULL（系统通知没有关联帖子）
  try {
    db.run(`ALTER TABLE notifications MODIFY post_id INTEGER`);
  } catch (e) {}

  // 创建通知设置表
  db.run(`
    CREATE TABLE IF NOT EXISTS notification_settings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL UNIQUE,
      enable_mention INTEGER DEFAULT 1,
      enable_reply INTEGER DEFAULT 1,
      enable_like INTEGER DEFAULT 1,
      enable_system INTEGER DEFAULT 1,
      enable_sentiment INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  // 创建舆情预警阈值表
  db.run(`
    CREATE TABLE IF NOT EXISTS sentiment_thresholds (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL UNIQUE,
      threshold INTEGER NOT NULL,
      is_enabled INTEGER DEFAULT 1,
      notify_admin INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // 创建收藏表
  db.run(`
    CREATE TABLE IF NOT EXISTS favorites (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      post_id INTEGER NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (post_id) REFERENCES posts(id),
      UNIQUE(user_id, post_id)
    )
  `);

  // ====== 新增表: 舆情监控 ======
  db.run(`
    CREATE TABLE IF NOT EXISTS sentiment_keywords (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      keyword TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'other',
      severity TEXT NOT NULL DEFAULT 'medium',
      pattern TEXT,
      is_enabled INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      deleted_at DATETIME DEFAULT NULL
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS sentiment_posts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      post_id INTEGER NOT NULL,
      keyword_ids TEXT,
      matched_keywords TEXT,
      severity TEXT NOT NULL DEFAULT 'medium',
      heat_score INTEGER DEFAULT 0,
      status TEXT DEFAULT 'pending',
      reviewed_by INTEGER,
      reviewed_at DATETIME,
      review_notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
      FOREIGN KEY (reviewed_by) REFERENCES users(id)
    )
  `);

  // ====== 新增表: 帖子举报 ======
  db.run(`
    CREATE TABLE IF NOT EXISTS reports (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reporter_id INTEGER NOT NULL,
      target_type TEXT NOT NULL,
      target_id INTEGER NOT NULL,
      reason TEXT NOT NULL,
      notes TEXT,
      status TEXT DEFAULT 'pending',
      handler_id INTEGER,
      handled_at DATETIME,
      handle_result TEXT,
      handle_notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (reporter_id) REFERENCES users(id),
      FOREIGN KEY (handler_id) REFERENCES users(id),
      UNIQUE(reporter_id, target_type, target_id)
    )
  `);

  // ====== 新增表: 文件附件 ======
  db.run(`
    CREATE TABLE IF NOT EXISTS attachments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      filename TEXT NOT NULL,
      stored_name TEXT NOT NULL,
      filepath TEXT NOT NULL,
      filetype TEXT NOT NULL,
      mimetype TEXT NOT NULL,
      filesize INTEGER NOT NULL,
      uploader_id INTEGER NOT NULL,
      related_type TEXT NOT NULL,
      related_id INTEGER NOT NULL,
      download_count INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (uploader_id) REFERENCES users(id),
      FOREIGN KEY (related_id) REFERENCES posts(id) ON DELETE CASCADE
    )
  `);

  // ====== 新增表: 积分系统 ======
  db.run(`
    CREATE TABLE IF NOT EXISTS points_accounts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL UNIQUE,
      total_points INTEGER DEFAULT 0,
      level INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS points_transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      action_type TEXT NOT NULL,
      points INTEGER NOT NULL,
      balance_after INTEGER NOT NULL,
      related_type TEXT,
      related_id INTEGER,
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS user_levels (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      level INTEGER NOT NULL UNIQUE,
      name TEXT NOT NULL,
      min_points INTEGER NOT NULL,
      icon TEXT,
      description TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS points_rules (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      action_type TEXT NOT NULL UNIQUE,
      points INTEGER NOT NULL,
      daily_limit INTEGER,
      description TEXT,
      is_enabled INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // ====== 新增表: 知识库模块 ======
  // 文档分类表（支持多级）
  db.run(`
    CREATE TABLE IF NOT EXISTS knowledge_categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      parent_id INTEGER DEFAULT NULL,
      description TEXT,
      sort_order INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      deleted_at DATETIME DEFAULT NULL,
      FOREIGN KEY (parent_id) REFERENCES knowledge_categories(id)
    )
  `);

  // 文档表
  db.run(`
    CREATE TABLE IF NOT EXISTS knowledge_docs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      category_id INTEGER NOT NULL,
      author_id INTEGER NOT NULL,
      version INTEGER DEFAULT 1,
      status TEXT DEFAULT 'published',
      view_count INTEGER DEFAULT 0,
      like_count INTEGER DEFAULT 0,
      permission_type TEXT DEFAULT 'public',
      is_pinned INTEGER DEFAULT 0,
      tags TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      deleted_at DATETIME DEFAULT NULL,
      FOREIGN KEY (category_id) REFERENCES knowledge_categories(id),
      FOREIGN KEY (author_id) REFERENCES users(id)
    )
  `);

  // 文档版本历史
  db.run(`
    CREATE TABLE IF NOT EXISTS knowledge_versions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      doc_id INTEGER NOT NULL,
      version INTEGER NOT NULL,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      author_id INTEGER NOT NULL,
      change_summary TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (doc_id) REFERENCES knowledge_docs(id) ON DELETE CASCADE,
      FOREIGN KEY (author_id) REFERENCES users(id)
    )
  `);

  // 文档权限（细粒度）
  db.run(`
    CREATE TABLE IF NOT EXISTS knowledge_permissions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      doc_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      permission_type TEXT NOT NULL DEFAULT 'read',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (doc_id) REFERENCES knowledge_docs(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE(doc_id, user_id)
    )
  `);

  // 文档标签
  db.run(`
    CREATE TABLE IF NOT EXISTS knowledge_tags (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // 文档-标签关联
  db.run(`
    CREATE TABLE IF NOT EXISTS knowledge_doc_tags (
      doc_id INTEGER NOT NULL,
      tag_id INTEGER NOT NULL,
      PRIMARY KEY (doc_id, tag_id),
      FOREIGN KEY (doc_id) REFERENCES knowledge_docs(id) ON DELETE CASCADE,
      FOREIGN KEY (tag_id) REFERENCES knowledge_tags(id) ON DELETE CASCADE
    )
  `);

  // 文档收藏
  db.run(`
    CREATE TABLE IF NOT EXISTS knowledge_favorites (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      doc_id INTEGER NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (doc_id) REFERENCES knowledge_docs(id) ON DELETE CASCADE,
      UNIQUE(user_id, doc_id)
    )
  `);

  // 文档评论
  db.run(`
    CREATE TABLE IF NOT EXISTS knowledge_comments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      doc_id INTEGER NOT NULL,
      content TEXT NOT NULL,
      author_id INTEGER NOT NULL,
      parent_id INTEGER DEFAULT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      deleted_at DATETIME DEFAULT NULL,
      FOREIGN KEY (doc_id) REFERENCES knowledge_docs(id) ON DELETE CASCADE,
      FOREIGN KEY (author_id) REFERENCES users(id),
      FOREIGN KEY (parent_id) REFERENCES knowledge_comments(id)
    )
  `);

  // 文档点赞
  db.run(`
    CREATE TABLE IF NOT EXISTS knowledge_likes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      doc_id INTEGER NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (doc_id) REFERENCES knowledge_docs(id) ON DELETE CASCADE,
      UNIQUE(user_id, doc_id)
    )
  `);

  // ====== 新增表: 投票问卷模块 ======
  // 投票主表
  db.run(`
    CREATE TABLE IF NOT EXISTS votes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT,
      vote_type TEXT DEFAULT 'single',
      max_choices INTEGER DEFAULT 1,
      is_anonymous INTEGER DEFAULT 0,
      allow_change INTEGER DEFAULT 0,
      deadline DATETIME,
      is_closed INTEGER DEFAULT 0,
      author_id INTEGER NOT NULL,
      created_at DATETIME DEFAULT (datetime('now', 'localtime')),
      updated_at DATETIME DEFAULT (datetime('now', 'localtime')),
      deleted_at DATETIME DEFAULT NULL,
      FOREIGN KEY (author_id) REFERENCES users(id)
    )
  `);

  // 投票选项表
  db.run(`
    CREATE TABLE IF NOT EXISTS vote_options (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      vote_id INTEGER NOT NULL,
      content TEXT NOT NULL,
      sort_order INTEGER DEFAULT 0,
      vote_count INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT (datetime('now', 'localtime')),
      FOREIGN KEY (vote_id) REFERENCES votes(id) ON DELETE CASCADE
    )
  `);

  // 投票记录表
  db.run(`
    CREATE TABLE IF NOT EXISTS vote_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      vote_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      option_ids TEXT NOT NULL,
      created_at DATETIME DEFAULT (datetime('now', 'localtime')),
      updated_at DATETIME DEFAULT (datetime('now', 'localtime')),
      FOREIGN KEY (vote_id) REFERENCES votes(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id)
    )
  `);

  // 投票索引
  db.run(`CREATE INDEX IF NOT EXISTS idx_votes_author ON votes(author_id)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_votes_deadline ON votes(deadline)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_votes_deleted ON votes(deleted_at)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_options_vote ON vote_options(vote_id)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_records_vote ON vote_records(vote_id)`);
  db.run(`CREATE UNIQUE INDEX IF NOT EXISTS idx_vote_user ON vote_records(vote_id, user_id)`);

  // ====== 新增表: 直播模块 ======
  // 直播主表
  db.run(`
    CREATE TABLE IF NOT EXISTS lives (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT,
      start_time DATETIME NOT NULL,
      end_time DATETIME,
      cover_url TEXT,
      status TEXT DEFAULT 'pending',
      permission_type TEXT DEFAULT 'public',
      stream_url TEXT,
      push_url TEXT,
      has_recording INTEGER DEFAULT 0,
      recording_url TEXT,
      author_id INTEGER NOT NULL,
      created_at DATETIME DEFAULT (datetime('now', 'localtime')),
      updated_at DATETIME DEFAULT (datetime('now', 'localtime')),
      deleted_at DATETIME DEFAULT NULL,
      FOREIGN KEY (author_id) REFERENCES users(id)
    )
  `);

  // 直播预约表
  db.run(`
    CREATE TABLE IF NOT EXISTS live_reservations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      live_id INTEGER NOT NULL,
      reminded INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT (datetime('now', 'localtime')),
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (live_id) REFERENCES lives(id),
      UNIQUE(user_id, live_id)
    )
  `);

  // 直播聊天消息表
  db.run(`
    CREATE TABLE IF NOT EXISTS live_chats (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      live_id INTEGER NOT NULL,
      content TEXT NOT NULL,
      user_name TEXT,
      user_avatar TEXT,
      created_at DATETIME DEFAULT (datetime('now', 'localtime')),
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (live_id) REFERENCES lives(id)
    )
  `);

  // 直播统计表
  db.run(`
    CREATE TABLE IF NOT EXISTS live_stats (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      live_id INTEGER NOT NULL UNIQUE,
      peak_viewers INTEGER DEFAULT 0,
      total_viewers INTEGER DEFAULT 0,
      total_view_time INTEGER DEFAULT 0,
      avg_duration REAL DEFAULT 0,
      updated_at DATETIME DEFAULT (datetime('now', 'localtime')),
      FOREIGN KEY (live_id) REFERENCES lives(id)
    )
  `);

  // 直播观看记录表
  db.run(`
    CREATE TABLE IF NOT EXISTS live_view_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      live_id INTEGER NOT NULL,
      join_time DATETIME NOT NULL,
      leave_time DATETIME,
      duration INTEGER,
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (live_id) REFERENCES lives(id)
    )
  `);

  // 直播索引
  db.run(`CREATE INDEX IF NOT EXISTS idx_lives_status ON lives(status)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_lives_start_time ON lives(start_time)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_lives_author ON lives(author_id)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_lives_deleted ON lives(deleted_at)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_reservations_live ON live_reservations(live_id)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_reservations_reminded ON live_reservations(reminded, live_id)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_chats_live_time ON live_chats(live_id, created_at DESC)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_view_logs_live ON live_view_logs(live_id)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_view_logs_leave ON live_view_logs(leave_time)`);
}

function insertDefaultData() {
  // 检查是否已有用户
  const result = db.exec('SELECT COUNT(*) as count FROM users');
  const hasExistingUsers = result[0]?.values[0]?.[0] > 0;

  if (!hasExistingUsers) {
    // 默认用户
    const users = [
      ['admin', '管理员', 'admin'],
      ['zhangsan', '张三', 'user'],
      ['lisi', '李四', 'user'],
      ['wangwu', '王五', 'user']
    ];
    users.forEach(u => {
      runWithParams('INSERT INTO users (username, nickname, role) VALUES (?, ?, ?)', u);
    });

    // 默认版块
    const categories = [
      ['公告通知', '公司公告发布', 0],
      ['工作交流', '工作相关的话题讨论', 1],
      ['生活分享', '日常生活分享', 2],
      ['技术讨论', '技术问题交流', 3]
    ];
    categories.forEach(c => {
      runWithParams('INSERT INTO categories (name, description, sort_order) VALUES (?, ?, ?)', c);
    });

    // 默认帖子
    const posts = [
      ['欢迎来到论坛！', '这是我们的第一个帖子，欢迎大家积极交流互动！', 1, 1],
      ['新手入职指南', '新入职的同事可以在这里了解公司基本情况和工作流程。', 1, 1],
      ['技术分享：Vue 3 学习笔记', '最近在学习 Vue 3，整理了一些笔记分享给大家。\n\n## 核心特性\n1. Composition API\n2. 更好的 TypeScript 支持\n3. 性能提升', 4, 2]
    ];
    posts.forEach(p => {
      runWithParams('INSERT INTO posts (title, content, category_id, author_id) VALUES (?, ?, ?, ?)', p);
    });

    // 默认评论
    const comments = [
      [1, '感谢管理员，论坛终于开通了！', 2],
      [1, '期待在这里和大家交流', 3],
      [3, '写得很好，学习了！', 4]
    ];
    comments.forEach(c => {
      runWithParams('INSERT INTO comments (post_id, content, author_id) VALUES (?, ?, ?)', c);
    });
  }

  // ====== 新增默认数据（无论是否有用户都插入） ======

  // 默认舆情关键词（检查是否已有）
  const kwCount = db.exec('SELECT COUNT(*) as count FROM sentiment_keywords');
  if (kwCount[0]?.values[0]?.[0] === 0) {
    const sentimentKeywords = [
      ['离职', 'hr', 'high', '离职|quit|辞职'],
      ['裁员', 'hr', 'critical', '裁员|裁员计划|裁员名单'],
      ['投诉', 'complaint', 'medium', '投诉|举报|维权'],
      ['罢工', 'labor', 'critical', '罢工|停工|抗议']
    ];
    sentimentKeywords.forEach(k => {
      runWithParams('INSERT INTO sentiment_keywords (keyword, category, severity, pattern) VALUES (?, ?, ?, ?)', k);
    });
  }

  // 默认用户等级配置（检查是否已有）
  const levelCount = db.exec('SELECT COUNT(*) as count FROM user_levels');
  if (levelCount[0]?.values[0]?.[0] === 0) {
    const userLevels = [
      [1, '新手', 0, 'level-1.png', '刚加入社区的新用户'],
      [2, '见习', 50, 'level-2.png', '开始参与社区互动'],
      [3, '熟练', 200, 'level-3.png', '活跃的社区成员'],
      [4, '精通', 500, 'level-4.png', '资深社区贡献者'],
      [5, '专家', 1000, 'level-5.png', '社区核心用户'],
      [6, '大师', 2000, 'level-6.png', '社区领袖'],
      [7, '钻石', 5000, 'level-7.png', '顶级社区达人']
    ];
    userLevels.forEach(l => {
      runWithParams('INSERT INTO user_levels (level, name, min_points, icon, description) VALUES (?, ?, ?, ?, ?)', l);
    });
  }

  // 默认积分规则（检查是否已有）
  const ruleCount = db.exec('SELECT COUNT(*) as count FROM points_rules');
  if (ruleCount[0]?.values[0]?.[0] === 0) {
    const pointsRules = [
      ['create_post', 5, 20, '发布帖子获得积分', 1],
      ['create_comment', 2, 30, '发表评论获得积分', 1],
      ['receive_like', 1, 50, '帖子或评论被点赞', 1],
      ['marked_essence', 20, null, '帖子被标记为精华', 1]
    ];
    pointsRules.forEach(r => {
      runWithParams('INSERT INTO points_rules (action_type, points, daily_limit, description, is_enabled) VALUES (?, ?, ?, ?, ?)', r);
    });
  }

  // 默认舆情预警阈值（检查是否已有）
  const thresholdCount = db.exec('SELECT COUNT(*) as count FROM sentiment_thresholds');
  if (thresholdCount[0]?.values[0]?.[0] === 0) {
    const thresholds = [
      ['view_count', 1000, 1, 1],  // 浏览数超过1000预警
      ['comment_count', 50, 1, 1], // 评论数超过50预警
      ['like_count', 100, 1, 1]    // 点赞数超过100预警
    ];
    thresholds.forEach(t => {
      runWithParams('INSERT INTO sentiment_thresholds (type, threshold, is_enabled, notify_admin) VALUES (?, ?, ?, ?)', t);
    });
  }

  // 为所有用户创建积分账户
  const userIds = all('SELECT id FROM users');
  userIds.forEach(u => {
    const existing = get('SELECT id FROM points_accounts WHERE user_id = ?', [u.id]);
    if (!existing) {
      runWithParams('INSERT INTO points_accounts (user_id, total_points, level) VALUES (?, 0, 1)', [u.id]);
    }
  });

  // ====== 知识库默认数据 ======
  // 默认知识分类（检查是否已有）
  const kcCount = db.exec('SELECT COUNT(*) as count FROM knowledge_categories');
  if (kcCount[0]?.values[0]?.[0] === 0) {
    const knowledgeCategories = [
      ['公司制度', null, '公司规章制度文档', 0],
      ['操作指南', null, '各类操作指南和教程', 1],
      ['技术文档', null, '技术规范和开发文档', 2],
      ['产品资料', null, '产品介绍和使用说明', 3],
      ['会议纪要', null, '各类会议记录', 4]
    ];
    knowledgeCategories.forEach(c => {
      runWithParams('INSERT INTO knowledge_categories (name, parent_id, description, sort_order) VALUES (?, ?, ?, ?)', c);
    });
  }

  // 默认知识标签（检查是否已有）
  const ktCount = db.exec('SELECT COUNT(*) as count FROM knowledge_tags');
  if (ktCount[0]?.values[0]?.[0] === 0) {
    const knowledgeTags = [
      ['入门指南'],
      ['高级教程'],
      ['常见问题'],
      ['最佳实践'],
      ['案例分享']
    ];
    knowledgeTags.forEach(t => {
      runWithParams('INSERT INTO knowledge_tags (name) VALUES (?)', t);
    });
  }

  console.log('✅ 默认数据已初始化');
}

function saveDatabase() {
  const data = db.export();
  const buffer = Buffer.from(data);
  const dir = path.dirname(DB_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(DB_PATH, buffer);
}

// 正确的带参数执行方式
function runWithParams(sql, params) {
  try {
    const stmt = db.prepare(sql);
    stmt.bind(params);
    stmt.step();  // 执行
    stmt.free();
    saveDatabase();
    return { success: true };
  } catch (e) {
    console.error('SQL error:', e, sql, params);
    return { success: false };
  }
}

function get(sql, params = []) {
  try {
    const stmt = db.prepare(sql);
    stmt.bind(params);
    if (stmt.step()) {
      const row = stmt.getAsObject();
      stmt.free();
      return row;
    }
    stmt.free();
    return null;
  } catch (e) {
    console.error('SQL get error:', e);
    return null;
  }
}

function all(sql, params = []) {
  try {
    const stmt = db.prepare(sql);
    stmt.bind(params);
    const results = [];
    while (stmt.step()) {
      results.push(stmt.getAsObject());
    }
    stmt.free();
    return results;
  } catch (e) {
    console.error('SQL all error:', e);
    return [];
  }
}

// 检查内容是否包含敏感词
function checkSensitiveWords(content) {
  try {
    const words = all('SELECT word FROM sensitive_words');
    const foundWords = [];

    for (const w of words) {
      if (content.toLowerCase().includes(w.word.toLowerCase())) {
        foundWords.push(w.word);
      }
    }

    return foundWords;
  } catch (e) {
    return [];
  }
}

module.exports = {
  initDatabase,
  db: {
    run: runWithParams,
    get: get,
    all: all,
    exec: (sql) => {
      db.exec(sql);
      saveDatabase();
    },
    get _db() { return db; }  // getter 确保获取初始化后的 db
  },
  saveDatabase,
  checkSensitiveWords
};