<template>
  <div class="stats-container">
    <header class="header">
      <router-link to="/" class="back-link">返回首页</router-link>
      <h1>数据统计</h1>
      <div class="user-info">
        <span>{{ user?.nickname }}</span>
      </div>
    </header>

    <!-- 核心指标 -->
    <div class="overview-section">
      <div class="stat-card">
        <h3>用户总数</h3>
        <p class="number">{{ overview.total_users }}</p>
      </div>
      <div class="stat-card">
        <h3>帖子总数</h3>
        <p class="number">{{ overview.total_posts }}</p>
      </div>
      <div class="stat-card">
        <h3>评论总数</h3>
        <p class="number">{{ overview.total_comments }}</p>
      </div>
      <div class="stat-card">
        <h3>点赞总数</h3>
        <p class="number">{{ overview.total_likes }}</p>
      </div>
    </div>

    <div class="overview-row">
      <div class="stat-card small">
        <h3>今日活跃</h3>
        <p class="number">{{ overview.active_users_today }}</p>
      </div>
      <div class="stat-card small">
        <h3>本周活跃</h3>
        <p class="number">{{ overview.active_users_week }}</p>
      </div>
      <div class="stat-card small">
        <h3>今日新帖</h3>
        <p class="number">{{ overview.new_posts_today }}</p>
      </div>
      <div class="stat-card small">
        <h3>今日评论</h3>
        <p class="number">{{ overview.new_comments_today }}</p>
      </div>
    </div>

    <!-- 热门排行 -->
    <div class="rankings-section">
      <h2>热门帖子</h2>
      <div class="ranking-list">
        <div v-for="(post, index) in popularPosts" :key="post.id" class="ranking-item" @click="goToPost(post.id)">
          <span class="rank">{{ index + 1 }}</span>
          <span class="title">{{ post.title }}</span>
          <span class="stats">{{ post.view_count }} 浏览 · {{ post.comment_count }} 评论 · {{ post.like_count }} 点赞</span>
        </div>
      </div>
    </div>

    <div class="rankings-section">
      <h2>活跃用户</h2>
      <div class="ranking-list">
        <div v-for="(u, index) in activeUsers" :key="u.id" class="ranking-item">
          <span class="rank">{{ index + 1 }}</span>
          <span class="name">{{ u.nickname }}</span>
          <span class="stats">{{ u.posts_count }} 帖子 · {{ u.comments_count }} 评论 · {{ u.likes_received }} 获赞</span>
        </div>
      </div>
    </div>

    <!-- 版块统计 -->
    <div class="categories-section">
      <h2>版块统计</h2>
      <div class="category-list">
        <div v-for="cat in categories" :key="cat.id" class="category-item">
          <span class="name">{{ cat.name }}</span>
          <span class="stats">{{ cat.posts_count }} 帖子 · {{ cat.comments_count }} 评论 · {{ cat.active_users }} 活跃用户</span>
        </div>
      </div>
    </div>

    <!-- 导出 -->
    <div class="export-section">
      <button @click="exportData">导出数据 (CSV)</button>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { statsApi } from '../api';
import { userStore } from '../stores/user';

const router = useRouter();
const user = userStore.state.user;

const overview = ref({});
const popularPosts = ref([]);
const activeUsers = ref([]);
const categories = ref([]);

onMounted(async () => {
  await loadOverview();
  await loadPopularPosts();
  await loadActiveUsers();
  await loadCategories();
});

const loadOverview = async () => {
  try {
    const res = await statsApi.getOverview();
    overview.value = res.data.data;
  } catch (e) {
    console.error(e);
  }
};

const loadPopularPosts = async () => {
  try {
    const res = await statsApi.getPopularPosts({ type: 'views', limit: 5 });
    popularPosts.value = res.data.data.posts;
  } catch (e) {
    console.error(e);
  }
};

const loadActiveUsers = async () => {
  try {
    const res = await statsApi.getActiveUsers({ type: 'posts', limit: 5 });
    activeUsers.value = res.data.data.users;
  } catch (e) {
    console.error(e);
  }
};

const loadCategories = async () => {
  try {
    const res = await statsApi.getCategories();
    categories.value = res.data.data.categories;
  } catch (e) {
    console.error(e);
  }
};

const goToPost = (id) => {
  router.push(`/post/${id}`);
};

const exportData = async () => {
  try {
    const res = await statsApi.export();
    // res.data 已经是 Blob（因为 responseType: 'blob'）
    const url = URL.createObjectURL(res.data);
    const a = document.createElement('a');
    a.href = url;
    a.download = `stats_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  } catch (e) {
    console.error(e);
  }
};
</script>

<style scoped>
.stats-container {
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
}

.back-link {
  color: #667eea;
  text-decoration: none;
}

.overview-section {
  display: flex;
  gap: 15px;
  padding: 20px;
}

.stat-card {
  background: white;
  padding: 20px;
  border-radius: 8px;
  flex: 1;
}

.stat-card h3 {
  margin: 0;
  font-size: 12px;
  color: #666;
}

.stat-card .number {
  font-size: 28px;
  font-weight: bold;
  color: #333;
  margin: 10px 0 0;
}

.overview-row {
  display: flex;
  gap: 15px;
  padding: 0 20px 20px;
}

.stat-card.small {
  padding: 15px;
}

.stat-card.small .number {
  font-size: 20px;
}

.rankings-section {
  margin: 20px;
  background: white;
  padding: 15px;
  border-radius: 8px;
}

.rankings-section h2 {
  margin: 0 0 15px;
  font-size: 16px;
}

.ranking-list {
  padding: 0;
}

.ranking-item {
  display: flex;
  gap: 15px;
  padding: 10px;
  border-bottom: 1px solid #f0f0f0;
  cursor: pointer;
}

.ranking-item:hover {
  background: #f5f5f5;
}

.ranking-item:last-child {
  border-bottom: none;
}

.rank {
  width: 30px;
  font-weight: bold;
  color: #667eea;
}

.title {
  flex: 1;
}

.stats {
  font-size: 12px;
  color: #999;
}

.categories-section {
  margin: 20px;
  background: white;
  padding: 15px;
  border-radius: 8px;
}

.categories-section h2 {
  margin: 0 0 15px;
  font-size: 16px;
}

.category-item {
  display: flex;
  gap: 15px;
  padding: 10px;
  border-bottom: 1px solid #f0f0f0;
}

.category-item:last-child {
  border-bottom: none;
}

.category-item .name {
  font-weight: 500;
  flex: 1;
}

.category-item .stats {
  font-size: 12px;
  color: #999;
}

.export-section {
  padding: 20px;
  display: flex;
  justify-content: center;
}

.export-section button {
  padding: 10px 20px;
  background: #667eea;
  color: white;
  border: none;
  border-radius: 8px;
  cursor: pointer;
}
</style>