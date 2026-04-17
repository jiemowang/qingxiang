<template>
  <div class="alerts-container">
    <!-- 头部导航 -->
    <header class="header">
      <router-link to="/" class="back-link">← 返回首页</router-link>
      <h1>热帖预警</h1>
    </header>

    <!-- 说明 -->
    <div class="info-box">
      <p>当帖子评论数超过 <strong>50</strong> 或浏览数超过 <strong>1000</strong> 时，会自动预警。</p>
      <p>管理员可关注这些帖子，及时处理可能的热点话题。</p>
    </div>

    <!-- 预警列表 -->
    <div class="alerts-list">
      <div v-if="loading" class="loading">加载中...</div>

      <div v-else-if="alerts.length === 0" class="empty">
        暂无预警帖子，当前所有帖子热度正常
      </div>

      <div v-else>
        <div class="alert-count">
          当前有 <strong>{{ alerts.length }}</strong> 个帖子达到预警阈值
        </div>

        <div
          v-for="post in alerts"
          :key="post.id"
          class="alert-item"
          @click="goToPost(post.id)"
        >
          <div class="alert-header">
            <span class="alert-reason">{{ post.alert_reason }}</span>
            <span class="alert-time">{{ formatDate(post.created_at) }}</span>
          </div>
          <div class="alert-title">{{ post.title }}</div>
          <div class="alert-stats">
            <span class="stat">
              <span class="stat-icon">👁</span>
              浏览 {{ post.view_count }}
            </span>
            <span class="stat">
              <span class="stat-icon">💬</span>
              评论 {{ post.comment_count }}
            </span>
          </div>
        </div>
      </div>
    </div>

    <!-- 热帖排行 -->
    <div class="hot-list">
      <h2>热帖排行 TOP 20</h2>
      <div
        v-for="post in hotPosts"
        :key="post.id"
        :class="['hot-item', { hot: post.is_hot }]"
        @click="goToPost(post.id)"
      >
        <span class="hot-title">{{ post.title }}</span>
        <span class="hot-stats">评论{{ post.comment_count }} / 浏览{{ post.view_count }}</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { adminApi } from '../api';
import { userStore } from '../stores/user';

const router = useRouter();
const alerts = ref([]);
const hotPosts = ref([]);
const loading = ref(true);

onMounted(async () => {
  if (!userStore.isAdmin()) {
    router.push('/');
    return;
  }

  await loadData();
});

const loadData = async () => {
  loading.value = true;
  try {
    const [alertsRes, hotRes] = await Promise.all([
      adminApi.getAlerts(),
      adminApi.getHotPosts()
    ]);
    alerts.value = alertsRes.data;
    hotPosts.value = hotRes.data;
  } catch (e) {
    console.error(e);
  }
  loading.value = false;
};

const goToPost = (id) => {
  router.push(`/post/${id}`);
};

const formatDate = (dateStr) => {
  const date = new Date(dateStr);
  return date.toLocaleDateString();
};
</script>

<style scoped>
.alerts-container {
  min-height: 100vh;
  background: #f5f5f5;
}

.header {
  background: white;
  padding: 0 20px;
  height: 60px;
  display: flex;
  align-items: center;
  gap: 20px;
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

.info-box {
  background: white;
  margin: 20px;
  padding: 15px 20px;
  border-radius: 8px;
  border-left: 4px solid #ffa500;
}

.info-box p {
  color: #666;
  margin: 5px 0;
}

.alerts-list {
  background: white;
  margin: 20px;
  padding: 20px;
  border-radius: 8px;
}

.loading, .empty {
  text-align: center;
  padding: 40px;
  color: #666;
}

.alert-count {
  padding: 10px 15px;
  background: #fff3e0;
  border-radius: 6px;
  margin-bottom: 15px;
  color: #e65100;
}

.alert-item {
  padding: 15px;
  border: 1px solid #ffe0b2;
  border-radius: 6px;
  margin-bottom: 10px;
  cursor: pointer;
  transition: all 0.2s;
}

.alert-item:hover {
  background: #fff8e1;
}

.alert-header {
  display: flex;
  justify-content: space-between;
  margin-bottom: 8px;
}

.alert-reason {
  color: #ff6b6b;
  font-weight: 500;
}

.alert-time {
  color: #999;
  font-size: 13px;
}

.alert-title {
  font-weight: 500;
  color: #333;
  margin-bottom: 10px;
}

.alert-stats {
  display: flex;
  gap: 15px;
  font-size: 13px;
  color: #666;
}

.stat-icon {
  margin-right: 4px;
}

.hot-list {
  background: white;
  margin: 20px;
  padding: 20px;
  border-radius: 8px;
}

.hot-list h2 {
  margin-bottom: 15px;
  color: #333;
}

.hot-item {
  display: flex;
  justify-content: space-between;
  padding: 10px 15px;
  border-radius: 4px;
  cursor: pointer;
  margin-bottom: 5px;
}

.hot-item:hover {
  background: #f5f5f5;
}

.hot-item.hot {
  background: #fff3e0;
}

.hot-item.hot:hover {
  background: #ffe0b2;
}

.hot-title {
  color: #333;
  flex: 1;
}

.hot-stats {
  color: #999;
  font-size: 13px;
}
</style>