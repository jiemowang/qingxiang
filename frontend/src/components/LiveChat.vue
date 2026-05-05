<template>
  <div class="live-chat-container">
    <div class="chat-header">
      <h3>实时聊天</h3>
      <span class="viewer-count">{{ viewerCount }} 人在线</span>
    </div>

    <!-- 聊天消息列表 -->
    <div class="chat-messages" ref="messagesContainer">
      <div v-for="chat in chats" :key="chat.id" class="chat-message">
        <template v-if="chat.user_avatar && chat.user_avatar !== '/default-avatar.png'">
          <img :src="getAvatarUrl(chat.user_avatar)" class="user-avatar" />
        </template>
        <template v-else>
          <span class="user-avatar-placeholder">{{ chat.user_name?.[0] || 'U' }}</span>
        </template>
        <div class="message-content">
          <span class="user-name">{{ chat.user_name }}</span>
          <span class="message-time">{{ formatTime(chat.created_at) }}</span>
          <p class="message-text">{{ chat.content }}</p>
        </div>
      </div>

      <div v-if="chats.length === 0" class="empty-chat">
        <p>暂无聊天消息</p>
      </div>
    </div>

    <!-- 发送消息 -->
    <div class="chat-input-area">
      <div v-if="connectionError" class="connection-status error">
        <span class="status-icon">⚠️</span>
        <span class="status-text">{{ connectionError }}</span>
      </div>
      <div v-else-if="!isConnected" class="connection-status">
        <span class="status-icon">🔄</span>
        <span class="status-text">连接中...</span>
      </div>
      <template v-else>
        <input
          v-model="inputMessage"
          type="text"
          placeholder="输入消息..."
          class="chat-input"
          @keyup.enter="sendMessage"
        />
        <button class="send-btn" :disabled="!inputMessage.trim()" @click="sendMessage">
          发送
        </button>
      </template>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, watch, nextTick, defineProps, defineEmits } from 'vue';
import { liveApi } from '../api';
import io from 'socket.io-client';

const props = defineProps({
  liveId: {
    type: Number,
    required: true
  },
  userId: {
    type: Number,
    required: true
  }
});

const emit = defineEmits(['send-chat']);

const chats = ref([]);
const inputMessage = ref('');
const viewerCount = ref(0);
const messagesContainer = ref(null);
const isConnected = ref(false);
const connectionError = ref('');

let socket = null;

const formatTime = (time) => {
  if (!time) return '';
  const date = new Date(time);
  return date.toLocaleTimeString('zh-CN', {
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

const loadChatHistory = async () => {
  try {
    const res = await liveApi.getChats(props.liveId, { page: 1, limit: 50 });
    chats.value = res.data.chats || [];
    scrollToBottom();
  } catch (err) {
    console.error('加载聊天历史失败:', err);
  }
};

const scrollToBottom = () => {
  nextTick(() => {
    if (messagesContainer.value) {
      messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight;
    }
  });
};

const sendMessage = () => {
  const content = inputMessage.value.trim();
  if (!content || !socket) return;

  socket.emit('send_chat', {
    live_id: props.liveId,
    content: content
  });

  inputMessage.value = '';
};

const connectWebSocket = () => {
  connectionError.value = '';

  socket = io('http://localhost:3001', {
    transports: ['websocket'],
    timeout: 10000 // 10秒超时
  });

  socket.on('connect', () => {
    console.log('聊天 WebSocket 已连接');
    connectionError.value = '';
    isConnected.value = true;
    socket.emit('join_live', {
      live_id: props.liveId,
      user_id: props.userId
    });
  });

  socket.on('connect_error', (err) => {
    console.error('WebSocket 连接失败:', err);
    connectionError.value = '连接失败，请检查网络';
    isConnected.value = false;
  });

  socket.on('chat', (chat) => {
    chats.value.push(chat);
    scrollToBottom();
  });

  socket.on('viewer_count', (data) => {
    if (data.live_id === props.liveId) {
      viewerCount.value = data.count;
    }
  });

  socket.on('error', (data) => {
    console.error('聊天错误:', data.message);
    if (data.message) {
      alert(data.message);
    }
  });

  socket.on('disconnect', () => {
    console.log('聊天 WebSocket 断开');
    isConnected.value = false;
    connectionError.value = '连接已断开';
  });
};

const disconnectWebSocket = () => {
  if (socket) {
    socket.emit('leave_live', { live_id: props.liveId });
    socket.disconnect();
    socket = null;
    isConnected.value = false;
  }
};

onMounted(() => {
  loadChatHistory();
  connectWebSocket();
});

onUnmounted(() => {
  disconnectWebSocket();
});
</script>

<style scoped>
.live-chat-container {
  display: flex;
  flex-direction: column;
  height: 400px;
  border: 1px solid #e8e8e8;
  border-radius: 8px;
  background: white;
}

.chat-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 15px;
  border-bottom: 1px solid #e8e8e8;
}

.chat-header h3 {
  font-size: 16px;
  color: #333;
  margin: 0;
}

.viewer-count {
  font-size: 12px;
  color: #999;
}

.chat-messages {
  flex: 1;
  overflow-y: auto;
  padding: 15px;
}

.chat-message {
  display: flex;
  gap: 10px;
  margin-bottom: 15px;
}

.user-avatar {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  object-fit: cover;
}

.user-avatar-placeholder {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: #1890ff;
  color: white;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  font-weight: bold;
}

.message-content {
  flex: 1;
}

.user-name {
  font-size: 14px;
  color: #1890ff;
  font-weight: 500;
}

.message-time {
  font-size: 12px;
  color: #999;
  margin-left: 8px;
}

.message-text {
  font-size: 14px;
  color: #333;
  margin: 5px 0 0 0;
  line-height: 1.4;
}

.empty-chat {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 100%;
  color: #999;
}

.chat-input-area {
  display: flex;
  gap: 10px;
  padding: 15px;
  border-top: 1px solid #e8e8e8;
}

.connection-status {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  padding: 10px;
  background: #f5f5f5;
  border-radius: 4px;
  color: #999;
  font-size: 14px;
}

.status-icon {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.status-text {
  color: #666;
}

.connection-status.error {
  background: #fff2f0;
  border: 1px solid #ffccc7;
}

.connection-status.error .status-text {
  color: #f5222d;
}

.chat-input {
  flex: 1;
  padding: 10px 15px;
  border: 1px solid #d9d9d9;
  border-radius: 4px;
  font-size: 14px;
}

.chat-input:focus {
  border-color: #1890ff;
  outline: none;
}

.chat-input:disabled {
  background: #f5f5f5;
  color: #999;
}

.send-btn {
  padding: 10px 20px;
  background: #1890ff;
  color: white;
  border: none;
  border-radius: 4px;
  font-size: 14px;
  cursor: pointer;
}

.send-btn:hover {
  background: #40a9ff;
}

.send-btn:disabled {
  background: #d9d9d9;
  cursor: not-allowed;
}
</style>