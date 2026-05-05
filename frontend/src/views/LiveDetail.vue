<template>
  <div class="live-detail-container">
    <!-- 加载状态 -->
    <div v-if="loading" class="loading-state">
      <span class="spinner"></span>
    </div>

    <!-- 直播不存在 -->
    <div v-else-if="error === '直播不存在'" class="not-found">
      <p>直播不存在或已删除</p>
      <button class="btn-primary" @click="goBack">返回列表</button>
    </div>

    <!-- 无权限 -->
    <div v-else-if="error === '无权限观看此直播'" class="no-permission">
      <p>您没有权限观看此直播</p>
      <button class="btn-primary" @click="goBack">返回列表</button>
    </div>

    <!-- 直播详情 -->
    <div v-else-if="live" class="live-content">
      <!-- 顶部导航 -->
      <div class="page-nav">
        <button class="btn-nav" @click="goToList">← 返回列表</button>
        <button class="btn-nav" @click="goHome">主页</button>
      </div>

      <!-- 头部信息 -->
      <div class="live-header">
        <div class="header-left">
          <span class="status-badge" :class="live.status">{{ getStatusText(live.status) }}</span>
          <h1 class="live-title">{{ live.title }}</h1>
        </div>
        <div class="header-actions">
          <button v-if="live.can_edit && live.status === 'pending'" class="btn-edit" @click="goToEdit">
            编辑
          </button>
          <button v-if="live.can_edit && live.status === 'pending'" class="btn-start" @click="handleStartLive">
            开始直播
          </button>
          <button v-if="live.can_edit && live.status === 'ongoing'" class="btn-end" @click="handleEndLive">
            结束直播
          </button>
          <button v-if="live.can_edit" class="btn-stats" @click="goToStats">
            统计
          </button>
          <button v-if="live.can_edit" class="btn-delete" @click="handleDelete">
            删除
          </button>
        </div>
      </div>

      <!-- 直播信息 -->
      <div class="live-info-bar">
        <div class="info-item">
          <template v-if="live.author_avatar && live.author_avatar !== '/default-avatar.png'">
            <img :src="getAvatarUrl(live.author_avatar)" class="author-avatar" />
          </template>
          <template v-else>
            <span class="author-avatar-placeholder">{{ live.author_name?.[0] || 'U' }}</span>
          </template>
          <span class="author-name">{{ live.author_name }}</span>
        </div>
        <div class="info-item">
          <span class="info-label">开始时间:</span>
          <span class="info-value">{{ formatTime(live.start_time) }}</span>
        </div>
        <div v-if="live.end_time" class="info-item">
          <span class="info-label">结束时间:</span>
          <span class="info-value">{{ formatTime(live.end_time) }}</span>
        </div>
        <div v-if="live.status === 'pending'" class="info-item">
          <span class="reservation-count">{{ live.reservation_count }} 人预约</span>
        </div>
      </div>

      <!-- 视频播放器 -->
      <div class="video-section">
        <!-- 主播推流信息 -->
        <div v-if="live.can_edit && live.status === 'ongoing'" class="push-info">
          <h4>📡 推流信息（主播专用）</h4>
          <div class="push-url-box">
            <p><strong>OBS 服务器:</strong> rtmp://47.253.169.120:1935/live</p>
            <p><strong>串流密钥:</strong> <span class="stream-key">{{ liveId }}</span></p>
          </div>
          <p class="push-hint">复制上述信息到 OBS Studio 开始推流</p>
        </div>

        <!-- 回放模式：播放录制视频 -->
        <div v-if="isPlayingRecording && live.recording_url" class="recording-player">
          <div class="player-header">
            <span class="player-title">🎬 观看回放</span>
            <button class="btn-close-player" @click="stopPlayback">返回直播详情</button>
          </div>
          <video
            ref="recordingVideo"
            class="video-element"
            :src="live.recording_url"
            controls
            autoplay
          ></video>
        </div>
        <!-- 直播/待开始/已结束模式 -->
        <VideoPlayer
          v-else
          :liveId="live.id"
          :streamUrl="live.stream_url"
          :status="live.status"
          :startTime="live.start_time"
          :poster="live.cover_url"
          :userId="userId"
        />
      </div>

      <!-- 预约按钮 -->
      <div v-if="live.status === 'pending' && !live.is_reserved" class="reserve-section">
        <button class="btn-reserve" @click="handleReserve">预约直播</button>
      </div>
      <div v-if="live.status === 'pending' && live.is_reserved" class="reserve-section">
        <span class="reserved-badge">已预约</span>
        <button class="btn-cancel-reserve" @click="handleCancelReserve">取消预约</button>
      </div>

      <!-- 回放按钮 -->
      <div v-if="live.status === 'ended' && live.has_recording && !isPlayingRecording" class="playback-section">
        <button class="btn-playback" @click="handlePlayback">🎬 观看回放</button>
      </div>

      <!-- 直播描述 -->
      <div v-if="live.description" class="description-section">
        <h3>直播简介</h3>
        <p>{{ live.description }}</p>
      </div>

      <!-- 聊天区域 -->
      <div v-if="live.status === 'ongoing'" class="chat-section">
        <LiveChat
          :liveId="live.id"
          :userId="userId"
          @send-chat="handleSendChat"
        />
      </div>

      <!-- 非直播状态提示 -->
      <div v-else class="chat-disabled-notice">
        <p v-if="live.status === 'pending'">直播尚未开始，聊天功能将在直播开始后开放</p>
        <p v-else-if="live.status === 'ended'">直播已结束，聊天功能已关闭</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { liveApi } from '../api';
import { userStore } from '../stores/user';
import VideoPlayer from '../components/VideoPlayer.vue';
import LiveChat from '../components/LiveChat.vue';
import io from 'socket.io-client';

const router = useRouter();
const route = useRoute();

const liveId = parseInt(route.params.id);
const userId = parseInt(localStorage.getItem('userId'));
const live = ref(null);
const loading = ref(true);
const error = ref('');
const isPlayingRecording = ref(false);
const recordingVideo = ref(null);

let socket = null;

const getStatusText = (status) => {
  const map = {
    pending: '待开始',
    ongoing: '进行中',
    ended: '已结束'
  };
  return map[status] || status;
};

const formatTime = (time) => {
  if (!time) return '';
  const date = new Date(time);
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
};

const getAvatarUrl = (avatar) => {
  if (!avatar) return '';
  // 如果是相对路径（以 /uploads 开头），加上后端服务器地址
  if (avatar.startsWith('/uploads')) {
    return 'http://localhost:3001' + avatar;
  }
  return avatar;
};

const loadLive = async () => {
  loading.value = true;
  error.value = '';
  try {
    const res = await liveApi.getLive(liveId);
    live.value = res.data;
  } catch (err) {
    console.error('加载直播详情失败:', err);
    error.value = err.response?.data?.error || '加载失败';
  } finally {
    loading.value = false;
  }
};

const handleReserve = async () => {
  try {
    const res = await liveApi.reserveLive(liveId);
    live.value.is_reserved = true;
    live.value.reservation_count = res.data.reservation_count;
  } catch (err) {
    alert(err.response?.data?.error || '预约失败');
  }
};

const handleCancelReserve = async () => {
  try {
    const res = await liveApi.cancelReserve(liveId);
    live.value.is_reserved = false;
    live.value.reservation_count = res.data.reservation_count;
  } catch (err) {
    alert(err.response?.data?.error || '取消预约失败');
  }
};

const handleStartLive = async () => {
  if (!confirm('确定要开始直播吗？')) return;
  try {
    const res = await liveApi.startLive(liveId);
    live.value.status = 'ongoing';
    // 显示推流地址给主播
    const pushUrl = live.value.push_url || `rtmp://47.253.169.120:1935/live/${liveId}`;
    alert(`直播已开始！\n\n请使用 OBS 推流：\n服务器: rtmp://47.253.169.120:1935/live\n串流密钥: ${liveId}\n\n或直接使用: ${pushUrl}`);
    loadLive(); // 重新加载获取最新状态
  } catch (err) {
    alert(err.response?.data?.error || '开始直播失败');
  }
};

const handleEndLive = async () => {
  if (!confirm('确定要结束直播吗？')) return;
  try {
    const res = await liveApi.endLive(liveId);
    live.value.status = 'ended';
    live.value.has_recording = res.data.has_recording;
    live.value.recording_url = res.data.recording_url;
    alert('直播已结束，回放已生成');
    loadLive();
  } catch (err) {
    alert(err.response?.data?.error || '结束直播失败');
  }
};

const handleDelete = async () => {
  if (!confirm('确定要删除此直播吗？删除后无法恢复。')) return;
  try {
    await liveApi.deleteLive(liveId);
    alert('直播已删除');
    router.push('/lives');
  } catch (err) {
    alert(err.response?.data?.error || '删除失败');
  }
};

const handlePlayback = () => {
  if (live.value.recording_url) {
    isPlayingRecording.value = true;
    // 自动播放回放视频
    setTimeout(() => {
      if (recordingVideo.value) {
        recordingVideo.value.play();
      }
    }, 100);
  }
};

const stopPlayback = () => {
  isPlayingRecording.value = false;
  if (recordingVideo.value) {
    recordingVideo.value.pause();
    recordingVideo.value.currentTime = 0;
  }
};

const goToEdit = () => {
  router.push(`/lives/edit/${liveId}`);
};

const goToStats = () => {
  router.push(`/lives/${liveId}/stats`);
};

const goBack = () => {
  router.push('/lives');
};

const goToList = () => {
  router.push('/lives');
};

const goHome = () => {
  router.push('/');
};

const handleSendChat = (content) => {
  if (socket && content) {
    socket.emit('send_chat', {
      live_id: liveId,
      content: content
    });
  }
};

// 连接 WebSocket
const connectWebSocket = () => {
  if (!live.value || live.value.status !== 'ongoing') return;

  socket = io('http://localhost:3001', {
    transports: ['websocket']
  });

  socket.on('connect', () => {
    console.log('聊天 WebSocket 已连接');
    socket.emit('join_live', {
      live_id: liveId,
      user_id: userId
    });
  });

  socket.on('live_ended', (data) => {
    if (data.live_id === liveId) {
      loadLive();
    }
  });

  socket.on('error', (data) => {
    console.error('WebSocket 错误:', data.message);
  });
};

onMounted(() => {
  loadLive();
});

onUnmounted(() => {
  if (socket) {
    socket.emit('leave_live', { live_id: liveId });
    socket.disconnect();
    socket = null;
  }
});
</script>

<style scoped>
.live-detail-container {
  max-width: 900px;
  margin: 0 auto;
  padding: 20px;
}

.loading-state {
  display: flex;
  justify-content: center;
  padding: 100px;
}

.spinner {
  width: 40px;
  height: 40px;
  border: 3px solid #f3f3f3;
  border-top: 3px solid #1890ff;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.not-found,
.no-permission {
  text-align: center;
  padding: 50px;
  background: white;
  border-radius: 8px;
}

.not-found p,
.no-permission p {
  font-size: 16px;
  color: #666;
  margin-bottom: 20px;
}

.btn-primary {
  padding: 10px 20px;
  background: #1890ff;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.live-content {
  background: white;
  border-radius: 8px;
  overflow: hidden;
}

.page-nav {
  display: flex;
  justify-content: space-between;
  padding: 15px 20px;
  background: #f5f5f5;
  border-bottom: 1px solid #e8e8e8;
}

.btn-nav {
  padding: 8px 16px;
  background: white;
  border: 1px solid #d9d9d9;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  color: #333;
}

.btn-nav:hover {
  border-color: #1890ff;
  color: #1890ff;
}

.live-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  padding: 20px;
  border-bottom: 1px solid #e8e8e8;
}

.header-left {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.status-badge {
  padding: 4px 12px;
  border-radius: 4px;
  font-size: 12px;
  color: white;
}

.status-badge.pending {
  background: #faad14;
}

.status-badge.ongoing {
  background: #52c41a;
}

.status-badge.ended {
  background: #8c8c8c;
}

.live-title {
  font-size: 20px;
  color: #333;
  margin: 0;
}

.header-actions {
  display: flex;
  gap: 10px;
}

.btn-edit,
.btn-start,
.btn-end,
.btn-stats,
.btn-delete {
  padding: 8px 16px;
  border-radius: 4px;
  font-size: 14px;
  cursor: pointer;
}

.btn-edit {
  background: white;
  border: 1px solid #d9d9d9;
  color: #333;
}

.btn-edit:hover {
  border-color: #1890ff;
  color: #1890ff;
}

.btn-start {
  background: #52c41a;
  border: none;
  color: white;
}

.btn-end {
  background: #f5222d;
  border: none;
  color: white;
}

.btn-stats {
  background: #722ed1;
  border: none;
  color: white;
}

.btn-delete {
  background: white;
  border: 1px solid #f5222d;
  color: #f5222d;
}

.live-info-bar {
  display: flex;
  align-items: center;
  gap: 20px;
  padding: 15px 20px;
  background: #fafafa;
  font-size: 14px;
}

.info-item {
  display: flex;
  align-items: center;
  gap: 8px;
}

.author-avatar {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  object-fit: cover;
}

.author-avatar-placeholder {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: #1890ff;
  color: white;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: bold;
}

.author-name {
  color: #333;
}

.info-label {
  color: #999;
}

.info-value {
  color: #333;
}

.reservation-count {
  color: #1890ff;
}

.video-section {
  position: relative;
}

.push-info {
  background: #f6ffed;
  border: 1px solid #b7eb8f;
  border-radius: 8px;
  padding: 15px 20px;
  margin-bottom: 15px;
}

.push-info h4 {
  color: #52c41a;
  margin: 0 0 10px 0;
  font-size: 16px;
}

.push-url-box {
  background: white;
  padding: 10px 15px;
  border-radius: 4px;
  margin-bottom: 10px;
}

.push-url-box p {
  margin: 5px 0;
  font-size: 14px;
  color: #333;
}

.stream-key {
  background: #1890ff;
  color: white;
  padding: 2px 8px;
  border-radius: 4px;
  font-weight: bold;
}

.push-hint {
  font-size: 12px;
  color: #999;
  margin: 0;
}

.recording-player {
  background: #1a1a1a;
}

.player-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 15px;
  background: #333;
  color: white;
}

.player-title {
  font-size: 14px;
  font-weight: 500;
}

.btn-close-player {
  padding: 6px 12px;
  background: #f5222d;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
}

.video-element {
  width: 100%;
  height: 360px;
  object-fit: contain;
}

.reserve-section {
  display: flex;
  justify-content: center;
  gap: 15px;
  padding: 20px;
}

.btn-reserve {
  padding: 12px 40px;
  background: #1890ff;
  color: white;
  border: none;
  border-radius: 4px;
  font-size: 16px;
  cursor: pointer;
}

.btn-reserve:hover {
  background: #40a9ff;
}

.reserved-badge {
  padding: 8px 16px;
  background: #f6ffed;
  border: 1px solid #b7eb8f;
  border-radius: 4px;
  color: #52c41a;
  font-size: 14px;
}

.btn-cancel-reserve {
  padding: 8px 16px;
  background: white;
  border: 1px solid #d9d9d9;
  border-radius: 4px;
  cursor: pointer;
}

.playback-section {
  display: flex;
  justify-content: center;
  padding: 20px;
}

.btn-playback {
  padding: 12px 40px;
  background: #722ed1;
  color: white;
  border: none;
  border-radius: 4px;
  font-size: 16px;
  cursor: pointer;
}

.description-section {
  padding: 20px;
  border-top: 1px solid #e8e8e8;
}

.description-section h3 {
  font-size: 16px;
  color: #333;
  margin: 0 0 10px 0;
}

.description-section p {
  font-size: 14px;
  color: #666;
  line-height: 1.6;
}

.chat-section {
  padding: 20px;
  border-top: 1px solid #e8e8e8;
}

.chat-disabled-notice {
  padding: 20px;
  border-top: 1px solid #e8e8e8;
  text-align: center;
}

.chat-disabled-notice p {
  color: #999;
  font-size: 14px;
  background: #f5f5f5;
  padding: 15px 20px;
  border-radius: 4px;
}

/* 移动端适配 */
@media (max-width: 768px) {
  .live-detail-container {
    padding: 10px;
  }

  .page-nav {
    flex-wrap: wrap;
    gap: 10px;
  }

  .btn-nav {
    padding: 6px 12px;
    font-size: 13px;
  }

  .live-header {
    flex-wrap: wrap;
    gap: 15px;
    padding: 15px;
  }

  .header-left {
    width: 100%;
  }

  .live-title {
    font-size: 18px;
  }

  .header-actions {
    width: 100%;
    flex-wrap: wrap;
    gap: 8px;
  }

  .btn-edit, .btn-start, .btn-end, .btn-stats, .btn-delete {
    padding: 6px 12px;
    font-size: 13px;
  }

  .live-info-bar {
    flex-wrap: wrap;
    gap: 10px;
    padding: 10px 15px;
    font-size: 13px;
  }

  .push-info {
    padding: 10px 15px;
    margin-bottom: 10px;
  }

  .push-info h4 {
    font-size: 14px;
  }

  .push-url-box {
    padding: 8px 10px;
  }

  .push-url-box p {
    font-size: 12px;
  }

  .video-element {
    height: 240px;
  }

  .reserve-section {
    flex-wrap: wrap;
    padding: 15px;
    gap: 10px;
  }

  .btn-reserve, .btn-playback {
    width: 100%;
    padding: 10px 20px;
  }

  .description-section {
    padding: 15px;
  }

  .description-section h3 {
    font-size: 14px;
  }

  .description-section p {
    font-size: 13px;
  }

  .chat-section {
    padding: 15px;
  }

  .chat-disabled-notice {
    padding: 15px;
  }
}
</style>