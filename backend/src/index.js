const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const http = require('http');
const { initDatabase } = require('./database');

// 导入路由
const authRoutes = require('./routes/auth');
const categoryRoutes = require('./routes/categories');
const postRoutes = require('./routes/posts');
const commentRoutes = require('./routes/comments');
const likeRoutes = require('./routes/likes');
const userRoutes = require('./routes/users');
const adminRoutes = require('./routes/admin');
const sensitiveRoutes = require('./routes/sensitive');
const notificationRoutes = require('./routes/notifications');
const favoriteRoutes = require('./routes/favorites');
const sentimentRoutes = require('./routes/sentiment');
const reportsRoutes = require('./routes/reports');
const attachmentsRoutes = require('./routes/attachments');
const pointsRoutes = require('./routes/points');
const statsRoutes = require('./routes/stats');
const knowledgeRoutes = require('./routes/knowledge');
const votesRoutes = require('./routes/votes');
const livesRoutes = require('./routes/lives');

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 3001;

// 中间件
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  credentials: true
}));
app.use(bodyParser.json({ charset: 'utf-8' }));
app.use(bodyParser.urlencoded({ extended: true, charset: 'utf-8' }));

// 设置响应编码为UTF-8
app.use((req, res, next) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  next();
});

// 静态文件服务（上传文件）
app.use('/uploads', express.static(require('path').join(__dirname, '../uploads')));

// 路由
app.use('/api/auth', authRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/comments', commentRoutes);
app.use('/api/likes', likeRoutes);
app.use('/api/users', userRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/sensitive', sensitiveRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/favorites', favoriteRoutes);
app.use('/api/sentiment', sentimentRoutes);
app.use('/api/reports', reportsRoutes);
app.use('/api/attachments', attachmentsRoutes);
app.use('/api/points', pointsRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/knowledge', knowledgeRoutes);
app.use('/api/votes', votesRoutes);
app.use('/api/lives', livesRoutes);

// 健康检查
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: '论坛服务运行正常' });
});

// 错误处理
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: '服务器内部错误' });
});

// 初始化数据库并启动服务
async function startServer() {
  await initDatabase();

  // 初始化 Socket.io
  const { initSocket } = require('./socket');
  const io = initSocket(server);

  const host = process.env.HOST || 'localhost';
  server.listen(PORT, () => {
    console.log(`🚀 论坛后端服务已启动: http://${host}:${PORT}`);
    console.log(`📝 API健康检查: http://${host}:${PORT}/api/health`);
    console.log(`🔌 WebSocket服务已启动`);
  });
}

startServer();