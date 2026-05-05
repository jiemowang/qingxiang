<template>
  <div class="video-player-container">
    <!-- 视频容器 -->
    <div ref="videoContainer" class="video-wrapper">
      <video
        ref="videoElement"
        class="video-element"
        :poster="poster"
        :src="status === 'ongoing' ? streamUrl : ''"
        autoplay
        controls
      ></video>

      <!-- 直播状态提示 -->
      <div v-if="status === 'pending'" class="status-overlay">
        <span class="status-text">直播尚未开始</span>
        <span class="status-time">预计开始: {{ formatTime(startTime) }}</span>
      </div>

      <!-- 直播已结束提示 -->
      <div v-if="status === 'ended'" class="status-overlay ended">
        <span class="status-text">直播已结束</span>
        <span class="status-time">请点击下方"观看回放"按钮</span>
      </div>

      <!-- 加载状态 -->
      <div v-if="loading" class="loading-overlay">
        <span class="spinner"></span>
      </div>

      <!-- 错误提示 -->
      <div v-if="error" class="error-overlay">
        <span class="error-text">{{ error }}</span>
        <button class="retry-btn" @click="retryConnect">重试</button>
      </div>
    </div>

    <!-- 观看人数 -->
    <div class="viewer-info">
      <span class="viewer-icon">👥</span>
      <span class="viewer-count">{{ viewerCount }} 人观看</span>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, watch, defineProps } from 'vue';
import io from 'socket.io-client';
import flvjs from 'flv.js';

const props = defineProps({
  liveId: {
    type: Number,
    required: true
  },
  streamUrl: {
    type: String,
    default: ''
  },
  status: {
    type: String,
    default: 'pending' // pending, ongoing, ended
  },
  startTime: {
    type: String,
    default: ''
  },
  poster: {
    type: String,
    default: ''
  },
  userId: {
    type: Number,
    default: null
  }
});

const videoElement = ref(null);
const videoContainer = ref(null);
const loading = ref(false);
const error = ref('');
const viewerCount = ref(0);

let socket = null;
let flvPlayer = null;

const formatTime = (time) => {
  if (!time) return '';
  const date = new Date(time);
  return date.toLocaleString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
};

const connectWebSocket = () => {
  if (!props.liveId || !props.userId) return;

  socket = io('http://localhost:3001', {
    transports: ['websocket']
  });

  socket.on('connect', () => {
    console.log('WebSocket 已连接');
    // 加入直播间
    socket.emit('join_live', {
      live_id: props.liveId,
      user_id: props.userId
    });
  });

  // 监听观看人数更新
  socket.on('viewer_count', (data) => {
    if (data.live_id === props.liveId) {
      viewerCount.value = data.count;
    }
  });

  // 监听直播开始通知
  socket.on('live_started', (data) => {
    if (data.live_id === props.liveId) {
      // 直播开始，刷新页面获取最新状态
      window.location.reload();
    }
  });

  // 监听直播结束通知
  socket.on('live_ended', (data) => {
    if (data.live_id === props.liveId) {
      // 直播结束，刷新页面
      window.location.reload();
    }
  });

  socket.on('disconnect', () => {
    console.log('WebSocket 断开连接');
  });
};

const disconnectWebSocket = () => {
  if (socket) {
    socket.emit('leave_live', { live_id: props.liveId });
    socket.disconnect();
    socket = null;
  }
};

const retryConnect = () => {
  error.value = '';
  loading.value = true;
  initPlayer();
};

const initPlayer = async () => {
  if (props.status !== 'ongoing') return;
  if (!props.streamUrl) {
    error.value = '直播地址无效';
    return;
  }

  loading.value = true;
  error.value = '';

  try {
    if (videoElement.value) {
      // 检查是否是 HTTP-FLV 流（真实直播）
      if (props.streamUrl.includes('.flv') && flvjs.isSupported()) {
        // 使用 flv.js 播放 HTTP-FLV 直播流
        if (flvPlayer) {
          flvPlayer.destroy();
          flvPlayer = null;
        }

        flvPlayer = flvjs.createPlayer({
          type: 'flv',
          url: props.streamUrl,
          isLive: true,
          hasAudio: true,
          hasVideo: true,
          cors: true
        }, {
          enableWorker: true,
          enableStashBufferForFlv: false,
          stashInitialSize: 128,
          lazyLoad: false,
          lazyLoadMaxDuration: 3 * 60,
          lazyLoadRecoverDuration: 30,
          deferLoadAfterSourceOpen: false
        });

        flvPlayer.attachMediaElement(videoElement.value);
        flvPlayer.load();

        try {
          await flvPlayer.play();
          console.log('直播流播放成功:', props.streamUrl);
        } catch (playErr) {
          console.log('自动播放被阻止，请点击播放按钮:', playErr);
        }

        // 监听错误
        flvPlayer.on(flvjs.Events.ERROR, (errType, errDetail) => {
          console.error('FLV播放错误:', errType, errDetail);
          error.value = '直播连接失败，请稍后重试';
        });

      } else {
        // 普通视频文件（演示模式）
        videoElement.value.src = props.streamUrl;
        videoElement.value.load();
        try {
          await videoElement.value.play();
          console.log('视频播放成功');
        } catch (playErr) {
          console.log('自动播放被阻止，请点击播放按钮:', playErr);
        }
      }
    }
  } catch (err) {
    console.error('播放器初始化失败:', err);
    error.value = '播放器初始化失败，请点击重试';
  } finally {
    loading.value = false;
  }
};

// 监听状态变化
watch(() => props.status, (newStatus) => {
  if (newStatus === 'ongoing') {
    initPlayer();
  }
});

onMounted(() => {
  connectWebSocket();
  if (props.status === 'ongoing') {
    initPlayer();
  }
});

onUnmounted(() => {
  disconnectWebSocket();
  // 清理 flv.js 播放器
  if (flvPlayer) {
    flvPlayer.destroy();
    flvPlayer = null;
  }
});
</script>

<style scoped>
.video-player-container {
  position: relative;
  width: 100%;
  background: #000;
}

.video-wrapper {
  position: relative;
  width: 100%;
  height: 360px;
  background: #1a1a1a;
}

.video-element {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.status-overlay {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.7);
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  color: white;
}

.status-overlay.ended {
  background: rgba(0, 0, 0, 0.8);
}

.status-text {
  font-size: 18px;
  margin-bottom: 10px;
}

.status-time {
  font-size: 14px;
  color: #ccc;
}

.loading-overlay {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  justify-content: center;
  align-items: center;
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

.error-overlay {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.8);
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  color: white;
}

.error-text {
  font-size: 14px;
  margin-bottom: 15px;
  color: #f5222d;
}

.retry-btn {
  padding: 8px 16px;
  background: #1890ff;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.retry-btn:hover {
  background: #40a9ff;
}

.viewer-info {
  position: absolute;
  top: 10px;
  right: 10px;
  background: rgba(0, 0, 0, 0.6);
  padding: 5px 10px;
  border-radius: 4px;
  color: white;
  font-size: 14px;
  display: flex;
  align-items: center;
  gap: 5px;
}

.viewer-icon {
  font-size: 16px;
}
</style>