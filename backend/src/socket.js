const socketIo = require('socket.io');
const { db, saveDatabase } = require('./database');

let io;

// Helper functions
const all = (sql, params = []) => db.all(sql, params);
const get = (sql, params = []) => db.get(sql, params);
const runWithParams = (sql, params) => db.run(sql, params);

// 直播房间连接管理 - 使用user_id去重
const liveRooms = new Map(); // live_id -> Map(socket_id -> user_id)
const liveUserCount = new Map(); // live_id -> Set of unique user_ids
const liveViewerCount = new Map(); // live_id -> current viewer count (unique users)

// 初始化 Socket.io
function initSocket(server) {
  io = socketIo(server, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST']
    }
  });

  io.on('connection', (socket) => {
    console.log(`用户连接: ${socket.id}`);

    // 用户数据
    socket.userId = null;
    socket.currentLiveId = null;

    // ====== US2: 加入/离开直播间 ======

    // 加入直播间
    socket.on('join_live', async ({ live_id, user_id }) => {
      try {
        socket.userId = user_id;
        socket.currentLiveId = live_id;
        socket.join(`live_${live_id}`);

        // 初始化房间数据结构
        if (!liveRooms.has(live_id)) {
          liveRooms.set(live_id, new Map()); // socket_id -> user_id
          liveUserCount.set(live_id, new Set()); // unique user_ids
        }

        const roomSockets = liveRooms.get(live_id);
        const roomUsers = liveUserCount.get(live_id);

        // 记录这个socket连接
        roomSockets.set(socket.id, user_id);

        // 检查是否是新用户（去重）
        const isNewUser = !roomUsers.has(user_id);
        if (isNewUser && user_id) {
          roomUsers.add(user_id);
        }

        // 更新观看人数（唯一用户数）
        const count = roomUsers.size;
        liveViewerCount.set(live_id, count);

        // 广播观看人数更新
        io.to(`live_${live_id}`).emit('viewer_count', { live_id, count });

        // 只对新用户记录观看日志和更新统计
        if (isNewUser && user_id) {
          runWithParams(`
            INSERT INTO live_view_logs (user_id, live_id, join_time)
            VALUES (?, ?, datetime('now', 'localtime'))
          `, [user_id, live_id]);

          // 更新统计：累计观看人数
          const stats = get('SELECT * FROM live_stats WHERE live_id = ?', [live_id]);
          if (stats) {
            runWithParams(`
              UPDATE live_stats SET total_viewers = total_viewers + 1, updated_at = datetime('now', 'localtime')
              WHERE live_id = ?
            `, [live_id]);
          } else {
            runWithParams(`
              INSERT INTO live_stats (live_id, total_viewers, peak_viewers)
              VALUES (?, 1, ?)
            `, [live_id, count]);
          }

          // 更新峰值 (US6)
          const currentStats = get('SELECT peak_viewers FROM live_stats WHERE live_id = ?', [live_id]);
          if (currentStats && count > currentStats.peak_viewers) {
            runWithParams(`UPDATE live_stats SET peak_viewers = ? WHERE live_id = ?`, [count, live_id]);
          }
        }

        console.log(`用户 ${user_id} 加入直播 ${live_id} (socket: ${socket.id}), 当前人数: ${count}`);
      } catch (e) {
        console.error('Join live error:', e);
        socket.emit('error', { message: '加入直播失败' });
      }
    });

    // 离开直播间
    socket.on('leave_live', async ({ live_id }) => {
      try {
        socket.leave(`live_${live_id}`);

        if (liveRooms.has(live_id)) {
          const roomSockets = liveRooms.get(live_id);
          const roomUsers = liveUserCount.get(live_id);
          const userId = socket.userId;

          // 移除这个socket连接
          roomSockets.delete(socket.id);

          // 检查该用户是否还有其他socket连接在房间中
          const hasOtherConnections = Array.from(roomSockets.values()).includes(userId);

          // 只有用户完全离开时才减少计数
          if (!hasOtherConnections && userId) {
            roomUsers.delete(userId);

            // 更新观看日志 (US6)
            const log = get(`
              SELECT id, join_time FROM live_view_logs
              WHERE user_id = ? AND live_id = ? AND leave_time IS NULL
              ORDER BY join_time DESC LIMIT 1
            `, [userId, live_id]);

            if (log) {
              runWithParams(`
                UPDATE live_view_logs SET leave_time = datetime('now', 'localtime'),
                duration = CAST((strftime('%s', 'now', 'localtime') - strftime('%s', join_time)) AS INTEGER)
                WHERE id = ?
              `, [log.id]);
            }
          }

          // 更新观看人数
          const count = roomUsers.size;
          liveViewerCount.set(live_id, count);

          // 广播观看人数更新
          io.to(`live_${live_id}`).emit('viewer_count', { live_id, count });
        }

        socket.currentLiveId = null;
        console.log(`用户 ${socket.userId} 离开直播 ${live_id} (socket: ${socket.id})`);
      } catch (e) {
        console.error('Leave live error:', e);
      }
    });

    // ====== US4: 发送聊天消息 ======

    // 聊天限流：每用户每秒最多5条消息
    const chatRateLimit = new Map(); // socket.id -> { count, lastReset }
    const CHAT_LIMIT = 5;

    socket.on('send_chat', async ({ live_id, content }) => {
      try {
        // 检查直播状态
        const live = get('SELECT status FROM lives WHERE id = ? AND deleted_at IS NULL', [live_id]);
        if (!live || live.status !== 'ongoing') {
          socket.emit('error', { message: '直播已结束，无法发送消息' });
          return;
        }

        // 限流检查
        const now = Date.now();
        const limitData = chatRateLimit.get(socket.id) || { count: 0, lastReset: now };
        if (now - limitData.lastReset > 1000) {
          limitData.count = 0;
          limitData.lastReset = now;
        }
        if (limitData.count >= CHAT_LIMIT) {
          socket.emit('error', { message: '发送消息过快，请稍后再试' });
          return;
        }
        limitData.count++;
        chatRateLimit.set(socket.id, limitData);

        // 获取用户信息
        const user = get('SELECT nickname, avatar FROM users WHERE id = ?', [socket.userId]);
        if (!user) {
          socket.emit('error', { message: '用户不存在' });
          return;
        }

        // 保存聊天消息
        runWithParams(`
          INSERT INTO live_chats (user_id, live_id, content, user_name, user_avatar)
          VALUES (?, ?, ?, ?, ?)
        `, [socket.userId, live_id, content, user.nickname, user.avatar || '/default-avatar.png']);

        // 获取新消息
        const newChat = get(`
          SELECT id, user_id, user_name, user_avatar, content, created_at
          FROM live_chats WHERE live_id = ? ORDER BY id DESC LIMIT 1
        `, [live_id]);

        // 广播聊天消息
        io.to(`live_${live_id}`).emit('chat', newChat);

        console.log(`聊天消息: 直播${live_id}, 用户${socket.userId}: ${content}`);
      } catch (e) {
        console.error('Send chat error:', e);
        socket.emit('error', { message: '发送消息失败' });
      }
    });

    // ====== 断开连接 ======

    socket.on('disconnect', async () => {
      try {
        // 如果用户在直播间，处理离开逻辑
        if (socket.currentLiveId) {
          const live_id = socket.currentLiveId;
          const userId = socket.userId;

          if (liveRooms.has(live_id)) {
            const roomSockets = liveRooms.get(live_id);
            const roomUsers = liveUserCount.get(live_id);

            // 移除这个socket连接
            roomSockets.delete(socket.id);

            // 检查该用户是否还有其他socket连接在房间中
            const hasOtherConnections = Array.from(roomSockets.values()).includes(userId);

            // 只有用户完全离开时才减少计数
            if (!hasOtherConnections && userId) {
              roomUsers.delete(userId);

              // 更新观看日志
              const log = get(`
                SELECT id, join_time FROM live_view_logs
                WHERE user_id = ? AND live_id = ? AND leave_time IS NULL
                ORDER BY join_time DESC LIMIT 1
              `, [userId, live_id]);

              if (log) {
                runWithParams(`
                  UPDATE live_view_logs SET leave_time = datetime('now', 'localtime'),
                  duration = CAST((strftime('%s', 'now', 'localtime') - strftime('%s', join_time)) AS INTEGER)
                  WHERE id = ?
                `, [log.id]);
              }
            }

            // 更新观看人数
            const count = roomUsers.size;
            liveViewerCount.set(live_id, count);

            // 广播观看人数更新
            io.to(`live_${live_id}`).emit('viewer_count', { live_id, count });
          }
        }

        // 清理限流数据
        chatRateLimit.delete(socket.id);

        console.log(`用户断开连接: ${socket.id}`);
      } catch (e) {
        console.error('Disconnect error:', e);
      }
    });
  });

  return io;
}

// 获取当前观看人数
function getViewerCount(live_id) {
  return liveViewerCount.get(live_id) || 0;
}

// 广播直播开始
function broadcastLiveStarted(live_id) {
  io.emit('live_started', { live_id });
}

// 广播直播结束
function broadcastLiveEnded(live_id, has_recording) {
  io.emit('live_ended', { live_id, has_recording });
}

module.exports = {
  initSocket,
  getViewerCount,
  broadcastLiveStarted,
  broadcastLiveEnded,
  getIO: () => io
};