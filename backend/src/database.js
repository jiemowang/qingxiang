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

  // users表添加禁言字段
  try {
    db.run(`ALTER TABLE users ADD COLUMN is_banned INTEGER DEFAULT 0`);
  } catch (e) {
    // 字段已存在，忽略错误
  }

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

  // comments表添加匿名字段
  try {
    db.run(`ALTER TABLE comments ADD COLUMN is_anonymous INTEGER DEFAULT 0`);
  } catch (e) {
    // 字段已存在，忽略错误
  }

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
      content TEXT NOT NULL,
      post_id INTEGER NOT NULL,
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
}

function insertDefaultData() {
  // 检查是否已有用户
  const result = db.exec('SELECT COUNT(*) as count FROM users');
  if (result[0]?.values[0]?.[0] > 0) return;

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
    }
  },
  saveDatabase,
  checkSensitiveWords
};