<template>
  <div class="notifications-container">
    <!-- 头部导航 -->
    <header class="header">
      <router-link to="/" class="back-link">返回首页</router-link>
      <h1>通知中心</h1>
      <div class="user-info">
        <span>{{ user?.nickname }}</span>
      </div>
    </header>

    <!-- 操作栏 -->
    <div class="action-bar">
      <router-link to="/notification-settings" class="settings-link">通知设置</router-link>
      <button @click="markAllAsRead" :disabled="unreadTotal === 0">
        全部标记已读
      </button>
    </div>

    <!-- 通知列表 -->
    <div class="notification-list">
      <div v-if="loading" class="loading">加载中...</div>

      <div v-else-if="notifications.length === 0" class="empty">
        暂无通知
      </div>

      <div
        v-else
        v-for="notification in notifications"
        :key="notification.id"
        :class="['notification-item', { unread: notification.is_read === 0 }]"
        @click="handleNotificationClick(notification)"
      >
        <div class="notification-icon">
          <span v-if="notification.type === 'mention'" class="icon mention-icon">@</span>
          <span v-else-if="notification.type === 'comment_reply' || notification.type === 'reply_reply' || notification.type === 'reply'" class="icon reply-icon">💬</span>
          <span v-else-if="notification.type === 'like'" class="icon like-icon">👍</span>
          <span v-else-if="notification.type === 'system'" class="icon system-icon">📢</span>
          <span v-else-if="notification.type === 'sentiment'" class="icon sentiment-icon">⚠️</span>
        </div>
        <div class="notification-content">
          <div class="notification-title">
            <strong v-if="notification.type !== 'system'">{{ notification.trigger_user_name }}</strong>
            <strong v-else>{{ notification.title || '系统公告' }}</strong>
            {{ notification.type === 'system' ? '' : notification.content }}
          </div>
          <div v-if="notification.type === 'system'" class="system-content">
            {{ notification.content }}
          </div>
          <div v-if="notification.post_title" class="notification-meta">
            <span class="post-title">帖子：{{ notification.post_title }}</span>
            <span class="time">{{ formatDate(notification.created_at) }}</span>
          </div>
          <div v-else class="notification-meta">
            <span class="time">{{ formatDate(notification.created_at) }}</span>
          </div>
          <div v-if="notification.trigger_comment_content" class="notification-excerpt">
            "{{ notification.trigger_comment_content }}..."
          </div>
        </div>
        <div v-if="notification.is_read === 0" class="unread-dot"></div>
      </div>

      <!-- 分页 -->
      <div v-if="total > limit" class="pagination">
        <button :disabled="page === 1" @click="page--">上一页</button>
        <span>第 {{ page }} 页</span>
        <button :disabled="page * limit >= total" @click="page++">下一页</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, watch, computed } from 'vue';
import { useRouter } from 'vue-router';
import { notificationApi } from '../api';
import { userStore } from '../stores/user';

const router = useRouter();
const user = computed(() => userStore.state.user);

const notifications = ref([]);
const loading = ref(true);
const page = ref(1);
const limit = ref(20);
const total = ref(0);
const unreadTotal = ref(0);

onMounted(async () => {
  await loadNotifications();
  await loadUnreadTotal();
});

watch(page, () => {
  loadNotifications();
});

const loadNotifications = async () => {
  loading.value = true;
  try {
    const res = await notificationApi.getList({ page: page.value, limit: limit.value });
    notifications.value = res.data.notifications;
    total.value = res.data.total;
  } catch (e) {
    console.error('Load notifications error:', e);
  }
  loading.value = false;
};

const loadUnreadTotal = async () => {
  try {
    const res = await notificationApi.getUnreadCount();
    unreadTotal.value = res.data.count;
  } catch (e) {
    console.error('Load unread total error:', e);
  }
};

const handleNotificationClick = async (notification) => {
  // 标记已读
  if (notification.is_read === 0) {
    try {
      await notificationApi.markAsRead(notification.id);
      notification.is_read = 1;
      unreadTotal.value--;
    } catch (e) {
      console.error('Mark as read error:', e);
    }
  }

  // 系统通知不需要跳转
  if (notification.type === 'system') {
    return;
  }

  // 跳转到帖子详情
  if (notification.post_id) {
    router.push(`/post/${notification.post_id}`);
  }
};

const markAllAsRead = async () => {
  try {
    await notificationApi.markAllAsRead();
    notifications.value.forEach(n => n.is_read = 1);
    unreadTotal.value = 0;
  } catch (e) {
    console.error('Mark all as read error:', e);
  }
};

const formatDate = (dateStr) => {
  const date = new Date(dateStr);
  const now = new Date();
  const diff = now - date;
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return '刚刚';
  if (minutes < 60) return `${minutes}分钟前`;
  if (hours < 24) return `${hours}小时前`;
  if (days < 7) return `${days}天前`;
  return date.toLocaleDateString();
};
</script>

<style scoped>
.notifications-container {
  min-height: 100vh;
  background: #f5f5f5;
}

.header {
  background: white;
  padding: 0 20px;
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.header h1 {
  font-size: 18px;
  color: #333;
}

.back-link {
  color: #667eea;
  text-decoration: none;
  font-weight: 500;
}

.user-info span {
  color: #333;
}

.action-bar {
  background: white;
  padding: 15px 20px;
  margin: 20px;
  border-radius: 8px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.settings-link {
  color: #667eea;
  text-decoration: none;
  font-size: 14px;
}

.settings-link:hover {
  text-decoration: underline;
}

.action-bar button {
  padding: 8px 16px;
  background: #667eea;
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
}

.action-bar button:disabled {
  background: #ccc;
  cursor: not-allowed;
}

.notification-list {
  margin: 20px;
}

.loading, .empty {
  text-align: center;
  padding: 40px;
  color: #666;
  background: white;
  border-radius: 8px;
}

.notification-item {
  background: white;
  padding: 15px;
  border-radius: 8px;
  margin-bottom: 10px;
  display: flex;
  cursor: pointer;
  transition: all 0.2s;
}

.notification-item:hover {
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.notification-item.unread {
  background: #f0f7ff;
  border-left: 3px solid #667eea;
}

.notification-icon {
  width: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.icon {
  font-size: 20px;
  font-weight: bold;
}

.mention-icon {
  color: #667eea;
}

.reply-icon, .reply-reply-icon {
  font-size: 18px;
}

.like-icon {
  color: #ff6b6b;
}

.system-icon {
  color: #ffa500;
}

.sentiment-icon {
  color: #ff4444;
}

.notification-content {
  flex: 1;
  margin-left: 10px;
}

.system-content {
  font-size: 14px;
  color: #333;
  margin-top: 8px;
  line-height: 1.5;
}

.notification-title {
  font-size: 14px;
  color: #333;
  margin-bottom: 6px;
}

.notification-meta {
  font-size: 12px;
  color: #999;
  display: flex;
  gap: 15px;
}

.post-title {
  color: #667eea;
}

.notification-excerpt {
  font-size: 12px;
  color: #666;
  margin-top: 8px;
  background: #f5f5f5;
  padding: 8px;
  border-radius: 4px;
}

.unread-dot {
  width: 10px;
  height: 10px;
  background: #667eea;
  border-radius: 50%;
  margin-left: 10px;
}

.pagination {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 20px;
  padding: 20px;
}

.pagination button {
  padding: 8px 16px;
  background: white;
  border: 1px solid #e0e0e0;
  border-radius: 4px;
  cursor: pointer;
}

.pagination button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
</style>