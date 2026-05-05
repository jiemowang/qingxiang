<template>
  <div class="vote-list-container">
    <!-- 头部导航 -->
    <header class="header">
      <div class="logo">投票</div>
      <div class="nav desktop-nav">
        <router-link to="/" class="nav-link">返回论坛</router-link>
        <router-link to="/knowledge" class="nav-link">知识库</router-link>
      </div>
      <div class="user-info">
        <MobileNav />
        <router-link to="/profile" class="user-avatar-link desktop-only">
          <img v-if="user?.avatar && user.avatar !== '/default-avatar.png'" :src="user.avatar" class="header-avatar-img" />
          <div v-else class="header-avatar">{{ user?.nickname?.[0] }}</div>
        </router-link>
        <button class="desktop-only" @click="logout">退出</button>
      </div>
    </header>

    <div class="content">
      <!-- 搜索和筛选（桌面端） -->
    <div class="filter-bar desktop-only">
      <input v-model="keyword" placeholder="搜索投票标题..." @keyup.enter="loadVotes" class="search-input" />
      <select v-model="statusFilter" @change="loadVotes" class="status-select">
        <option value="active">进行中</option>
        <option value="closed">已截止</option>
        <option value="all">全部</option>
      </select>
      <router-link to="/votes/new" class="create-btn">创建投票</router-link>
    </div>

    <!-- 移动端顶部操作栏 -->
    <div class="mobile-action-bar">
      <input v-model="keyword" placeholder="搜索投票..." @keyup.enter="loadVotes" class="mobile-search-input" />
      <button @click="loadVotes" class="mobile-search-btn">🔍</button>
    </div>

    <!-- 移动端状态筛选 -->
    <div class="mobile-filter-bar">
      <select v-model="statusFilter" @change="loadVotes" class="mobile-status-select">
        <option value="active">进行中</option>
        <option value="closed">已截止</option>
        <option value="all">全部投票</option>
      </select>
    </div>

    <!-- 移动端浮动创建按钮 -->
    <router-link to="/votes/new" class="floating-create-btn">
      <span>+</span>
    </router-link>

      <!-- 投票列表 -->
      <div v-if="loading" class="loading">加载中...</div>
      <div v-else-if="votes.length === 0" class="no-votes">暂无投票</div>
      <div v-else class="vote-list">
        <div v-for="vote in votes" :key="vote.id" class="vote-card" @click="goToVote(vote.id)">
          <div class="vote-header">
            <span :class="['status-tag', { closed: vote.is_closed }]">{{ vote.is_closed ? '已截止' : '进行中' }}</span>
            <h3 class="vote-title">{{ vote.title }}</h3>
          </div>
          <div class="vote-meta">
            <span class="author">{{ vote.author_name }}</span>
            <span class="date">{{ formatDate(vote.created_at) }}</span>
          </div>
          <div class="vote-stats">
            <span class="type-tag">{{ vote.vote_type === 'single' ? '单选' : '多选' }}</span>
            <span v-if="vote.is_anonymous" class="anon-tag">匿名</span>
            <span class="votes-count">{{ vote.total_votes }}人已投票</span>
          </div>
          <div v-if="vote.is_voted" class="voted-badge">已投票</div>
        </div>
      </div>

      <!-- 分页 -->
      <div v-if="total > limit" class="pagination">
        <button :disabled="page === 1" @click="prevPage">上一页</button>
        <span>第 {{ page }} 页 / 共 {{ Math.ceil(total / limit) }} 页</span>
        <button :disabled="page >= Math.ceil(total / limit)" @click="nextPage">下一页</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue';
import { useRouter } from 'vue-router';
import { voteApi } from '../api';
import { userStore } from '../stores/user';
import MobileNav from '../components/MobileNav.vue';

const router = useRouter();
const user = computed(() => userStore.state.user);

const votes = ref([]);
const loading = ref(true);
const keyword = ref('');
const statusFilter = ref('active');
const page = ref(1);
const limit = ref(10);
const total = ref(0);

onMounted(async () => {
  await loadVotes();
});

const loadVotes = async () => {
  loading.value = true;
  try {
    const res = await voteApi.getVotes({
      page: page.value,
      limit: limit.value,
      status: statusFilter.value,
      keyword: keyword.value
    });
    votes.value = res.data.votes;
    total.value = res.data.total;
  } catch (e) {
    console.error('Load votes error:', e);
  }
  loading.value = false;
};

const goToVote = (id) => {
  router.push(`/votes/${id}`);
};

const prevPage = () => {
  if (page.value > 1) {
    page.value--;
    loadVotes();
  }
};

const nextPage = () => {
  if (page.value < Math.ceil(total.value / limit.value)) {
    page.value++;
    loadVotes();
  }
};

const formatDate = (dateStr) => {
  const date = new Date(dateStr);
  const now = new Date();
  const diff = now - date;
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (hours < 1) return '刚刚';
  if (hours < 24) return `${hours}小时前`;
  if (days < 7) return `${days}天前`;
  return date.toLocaleDateString();
};

const logout = () => {
  userStore.clearUser();
  router.push('/login');
};
</script>

<style scoped>
.vote-list-container {
  min-height: 100vh;
  background: #f5f5f5;
}

.header {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 0 20px;
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.logo {
  font-size: 20px;
  font-weight: bold;
  color: white;
}

.nav {
  display: flex;
  gap: 20px;
}

.nav-link {
  color: rgba(255, 255, 255, 0.8);
  text-decoration: none;
}

.nav-link:hover {
  color: white;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 12px;
}

.header-avatar {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: white;
  color: #667eea;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: bold;
}

.header-avatar-img {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  object-fit: cover;
}

.user-info button {
  padding: 6px 12px;
  background: rgba(255, 255, 255, 0.2);
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.content {
  max-width: 900px;
  margin: 0 auto;
  padding: 20px;
}

.filter-bar {
  display: flex;
  gap: 15px;
  margin-bottom: 20px;
  align-items: center;
}

.search-input {
  padding: 10px 15px;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  flex: 1;
  font-size: 14px;
}

.status-select {
  padding: 10px 15px;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  font-size: 14px;
}

.create-btn {
  padding: 10px 20px;
  background: #667eea;
  color: white;
  border-radius: 6px;
  text-decoration: none;
  font-size: 14px;
}

.loading, .no-votes {
  text-align: center;
  padding: 40px;
  color: #666;
}

.vote-list {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.vote-card {
  background: white;
  padding: 20px;
  border-radius: 8px;
  cursor: pointer;
  transition: box-shadow 0.2s;
  position: relative;
}

.vote-card:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.vote-header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 10px;
}

.status-tag {
  background: #52c41a;
  color: white;
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 12px;
}

.status-tag.closed {
  background: #999;
}

.vote-title {
  font-size: 18px;
  color: #333;
  margin: 0;
}

.vote-meta {
  font-size: 14px;
  color: #666;
  margin-bottom: 10px;
}

.vote-stats {
  display: flex;
  gap: 10px;
  font-size: 13px;
}

.type-tag {
  background: #e8f5e9;
  color: #52c41a;
  padding: 2px 8px;
  border-radius: 4px;
}

.anon-tag {
  background: #fff7e6;
  color: #fa8c16;
  padding: 2px 8px;
  border-radius: 4px;
}

.votes-count {
  color: #666;
}

.voted-badge {
  position: absolute;
  right: 20px;
  top: 50%;
  transform: translateY(-50%);
  background: #667eea;
  color: white;
  padding: 4px 10px;
  border-radius: 4px;
  font-size: 12px;
}

.pagination {
  display: flex;
  justify-content: center;
  gap: 15px;
  margin-top: 20px;
  align-items: center;
}

.pagination button {
  padding: 8px 16px;
  background: #667eea;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.pagination button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* 移动端浮动创建按钮 */
.floating-create-btn {
  display: none;
}

/* 移动端专用元素 - 默认隐藏 */
.mobile-action-bar,
.mobile-filter-bar {
  display: none;
}

/* 移动端适配 - 全面优化 */
@media (max-width: 768px) {
  .vote-list-container {
    overflow-x: hidden;
    padding-bottom: 70px;
  }

  .header {
    height: 56px;
    padding: 0 12px;
    position: sticky;
    top: 0;
    z-index: 100;
  }

  .logo {
    font-size: 18px;
  }

  .nav {
    display: none;
  }

  .user-info .user-avatar-link,
  .user-info button {
    display: none;
  }

  /* 移动端搜索栏 */
  .mobile-action-bar {
    display: flex;
    margin: 8px 12px;
    gap: 8px;
    align-items: center;
  }

  .mobile-search-input {
    flex: 1;
    padding: 10px 12px;
    font-size: 16px;
    border: 1px solid #e0e0e0;
    border-radius: 8px;
    min-height: 44px;
    background: white;
  }

  .mobile-search-btn {
    min-height: 44px;
    min-width: 44px;
    background: #667eea;
    color: white;
    border: none;
    border-radius: 8px;
    font-size: 18px;
    cursor: pointer;
  }

  /* 移动端状态筛选 */
  .mobile-filter-bar {
    display: block;
    margin: 8px 12px;
  }

  .mobile-status-select {
    width: 100%;
    padding: 10px;
    font-size: 16px;
    border: 1px solid #e0e0e0;
    border-radius: 8px;
    min-height: 44px;
    background: white;
    appearance: none;
  }

  /* 隐藏桌面筛选栏 */
  .filter-bar {
    display: none;
  }

  /* 移动端浮动创建按钮 */
  .floating-create-btn {
    display: flex;
    position: fixed;
    right: 20px;
    bottom: 20px;
    width: 56px;
    height: 56px;
    background: #667eea;
    color: white;
    border-radius: 50%;
    align-items: center;
    justify-content: center;
    font-size: 28px;
    font-weight: 300;
    box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
    z-index: 99;
    text-decoration: none;
    transition: transform 0.2s, box-shadow 0.2s;
  }

  .floating-create-btn:active {
    transform: scale(0.9);
    box-shadow: 0 2px 8px rgba(102, 126, 234, 0.3);
  }

  .content {
    padding: 12px;
  }

  .vote-list {
    gap: 12px;
  }

  .vote-card {
    padding: 16px;
    border-radius: 12px;
    touch-action: manipulation;
  }

  .vote-card:active {
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  }

  .vote-header {
    flex-wrap: wrap;
    gap: 12px;
    margin-bottom: 12px;
  }

  .vote-title {
    font-size: 17px;
    line-height: 1.4;
  }

  .status-tag {
    padding: 4px 12px;
    font-size: 12px;
    border-radius: 6px;
  }

  .vote-meta {
    font-size: 14px;
    margin-bottom: 12px;
    gap: 10px;
  }

  .vote-stats {
    flex-wrap: wrap;
    gap: 10px;
  }

  .type-tag, .anon-tag {
    padding: 4px 12px;
    font-size: 13px;
    border-radius: 6px;
  }

  .votes-count {
    font-size: 14px;
  }

  .voted-badge {
    position: static;
    transform: none;
    margin-top: 12px;
    padding: 6px 12px;
    font-size: 13px;
    display: inline-block;
  }

  .pagination {
    flex-wrap: wrap;
    gap: 12px;
    padding: 16px;
  }

  .pagination button {
    min-height: 44px;
    padding: 10px 20px;
    border-radius: 8px;
    font-size: 15px;
  }

  .loading, .no-votes {
    padding: 30px;
    font-size: 15px;
  }
}

/* 超小屏幕 */
@media (max-width: 375px) {
  .content {
    padding: 8px;
  }

  .vote-card {
    padding: 14px;
  }

  .vote-title {
    font-size: 16px;
  }
}
</style>