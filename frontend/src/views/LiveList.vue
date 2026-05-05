<template>
  <div class="live-list-container">
    <!-- 页面头部 -->
    <header class="page-header">
      <div class="header-left">
        <button class="btn-back" @click="goHome">← 主页</button>
        <h1>直播列表</h1>
      </div>
      <!-- 桌面端创建按钮 -->
      <button class="btn-primary desktop-only" @click="goToNewLive">创建直播</button>
      <!-- 移动端汉堡菜单 -->
      <MobileNav />
    </header>

    <!-- 搜索和筛选（桌面端） -->
    <div class="filter-bar desktop-only">
      <input
        v-model="keyword"
        type="text"
        placeholder="搜索直播标题"
        class="search-input"
        @keyup.enter="loadLives"
      />
      <select v-model="statusFilter" class="status-select" @change="loadLives">
        <option value="all">全部状态</option>
        <option value="pending">待开始</option>
        <option value="ongoing">进行中</option>
        <option value="ended">已结束</option>
      </select>
    </div>

    <!-- 移动端顶部操作栏 -->
    <div class="mobile-action-bar">
      <input v-model="keyword" placeholder="搜索直播..." @keyup.enter="loadLives" class="mobile-search-input" />
      <button @click="loadLives" class="mobile-search-btn">🔍</button>
    </div>

    <!-- 移动端状态筛选 -->
    <div class="mobile-filter-bar">
      <select v-model="statusFilter" @change="loadLives" class="mobile-status-select">
        <option value="all">全部状态</option>
        <option value="pending">待开始</option>
        <option value="ongoing">进行中</option>
        <option value="ended">已结束</option>
      </select>
    </div>

    <!-- 移动端浮动创建按钮 -->
    <button @click="goToNewLive" class="floating-create-btn">
      <span>+</span>
    </button>

    <!-- 直播列表 -->
    <div class="live-grid">
      <div v-for="live in lives" :key="live.id" class="live-card" @click="goToDetail(live.id)">
        <div class="live-cover">
          <img v-if="live.cover_url" :src="live.cover_url" alt="封面" />
          <div v-else class="cover-placeholder">
            <span class="placeholder-icon">📹</span>
          </div>
          <span class="status-badge" :class="live.status">
            {{ getStatusText(live.status) }}
          </span>
          <span v-if="live.status === 'ongoing'" class="viewer-badge">
            {{ live.current_viewers }} 人观看
          </span>
        </div>
        <div class="live-info">
          <h3 class="live-title">{{ live.title }}</h3>
          <p class="live-desc" v-if="live.description">{{ truncate(live.description, 60) }}</p>
          <div class="live-meta">
            <span class="author">
              <template v-if="live.author_avatar && live.author_avatar !== '/default-avatar.png'">
                <img :src="getAvatarUrl(live.author_avatar)" class="author-avatar" />
              </template>
              <template v-else>
                <span class="author-avatar-placeholder">{{ live.author_name?.[0] || 'U' }}</span>
              </template>
              {{ live.author_name }}
            </span>
            <span class="time">{{ formatTime(live.start_time) }}</span>
          </div>
          <div class="live-stats">
            <span v-if="live.status === 'pending'">
              {{ live.reservation_count }} 人预约
            </span>
            <span v-if="live.status === 'ended' && live.has_recording">
              可观看回放
            </span>
          </div>
        </div>
      </div>
    </div>

    <!-- 空状态 -->
    <div v-if="lives.length === 0 && !loading" class="empty-state">
      <p>暂无直播</p>
    </div>

    <!-- 分页 -->
    <div v-if="total > limit" class="pagination">
      <button :disabled="page <= 1" @click="prevPage">上一页</button>
      <span>第 {{ page }} 页 / 共 {{ totalPages }} 页</span>
      <button :disabled="page >= totalPages" @click="nextPage">下一页</button>
    </div>

    <!-- 加载状态 -->
    <div v-if="loading" class="loading-overlay">
      <span class="spinner"></span>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { liveApi } from '../api';
import MobileNav from '../components/MobileNav.vue';

const router = useRouter();

const lives = ref([]);
const loading = ref(false);
const page = ref(1);
const limit = ref(10);
const total = ref(0);
const keyword = ref('');
const statusFilter = ref('all');

const totalPages = computed(() => Math.ceil(total.value / limit.value));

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

const truncate = (text, length) => {
  if (text.length <= length) return text;
  return text.substring(0, length) + '...';
};

const getAvatarUrl = (avatar) => {
  if (!avatar) return '';
  // 如果是相对路径（以 /uploads 开头），加上后端服务器地址
  if (avatar.startsWith('/uploads')) {
    return 'http://localhost:3001' + avatar;
  }
  return avatar;
};

const loadLives = async () => {
  loading.value = true;
  try {
    const params = {
      page: page.value,
      limit: limit.value,
      status: statusFilter.value,
      keyword: keyword.value
    };
    const res = await liveApi.getLives(params);
    lives.value = res.data.lives;
    total.value = res.data.total;
  } catch (err) {
    console.error('加载直播列表失败:', err);
  } finally {
    loading.value = false;
  }
};

const goToDetail = (id) => {
  router.push(`/lives/${id}`);
};

const goToNewLive = () => {
  router.push('/lives/new');
};

const goHome = () => {
  router.push('/');
};

const prevPage = () => {
  if (page.value > 1) {
    page.value--;
    loadLives();
  }
};

const nextPage = () => {
  if (page.value < totalPages.value) {
    page.value++;
    loadLives();
  }
};

onMounted(() => {
  loadLives();
});
</script>

<style scoped>
.live-list-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 15px;
}

.page-header h1 {
  font-size: 24px;
  color: #333;
}

.btn-back {
  padding: 8px 16px;
  background: white;
  border: 1px solid #d9d9d9;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  color: #333;
}

.btn-back:hover {
  border-color: #1890ff;
  color: #1890ff;
}

.btn-primary {
  padding: 10px 20px;
  background: #1890ff;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
}

.btn-primary:hover {
  background: #40a9ff;
}

.filter-bar {
  display: flex;
  gap: 15px;
  margin-bottom: 20px;
}

.search-input {
  flex: 1;
  padding: 10px 15px;
  border: 1px solid #d9d9d9;
  border-radius: 4px;
  font-size: 14px;
}

.status-select {
  padding: 10px 15px;
  border: 1px solid #d9d9d9;
  border-radius: 4px;
  font-size: 14px;
  background: white;
}

.live-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 20px;
}

.live-card {
  border: 1px solid #e8e8e8;
  border-radius: 8px;
  overflow: hidden;
  cursor: pointer;
  transition: all 0.3s;
}

.live-card:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  transform: translateY(-2px);
}

.live-cover {
  position: relative;
  height: 160px;
  background: #f5f5f5;
}

.live-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.cover-placeholder {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 100%;
}

.placeholder-icon {
  font-size: 48px;
  color: #999;
}

.status-badge {
  position: absolute;
  top: 10px;
  right: 10px;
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

.viewer-badge {
  position: absolute;
  top: 10px;
  left: 10px;
  padding: 4px 12px;
  background: rgba(0, 0, 0, 0.6);
  border-radius: 4px;
  font-size: 12px;
  color: white;
}

.live-info {
  padding: 15px;
}

.live-title {
  font-size: 16px;
  color: #333;
  margin: 0 0 8px 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.live-desc {
  font-size: 13px;
  color: #666;
  margin: 0 0 10px 0;
  line-height: 1.4;
}

.live-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 12px;
  color: #999;
}

.author {
  display: flex;
  align-items: center;
  gap: 5px;
}

.author-avatar {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  object-fit: cover;
}

.author-avatar-placeholder {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: #1890ff;
  color: white;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: bold;
}

.live-stats {
  margin-top: 10px;
  font-size: 12px;
  color: #1890ff;
}

.empty-state {
  text-align: center;
  padding: 50px;
  color: #999;
}

.pagination {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 15px;
  margin-top: 30px;
}

.pagination button {
  padding: 8px 16px;
  border: 1px solid #d9d9d9;
  background: white;
  border-radius: 4px;
  cursor: pointer;
}

.pagination button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.pagination button:not(:disabled):hover {
  border-color: #1890ff;
  color: #1890ff;
}

.loading-overlay {
  display: flex;
  justify-content: center;
  padding: 50px;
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
  .live-list-container {
    padding: 12px;
    overflow-x: hidden;
    padding-bottom: 70px;
  }

  .page-header {
    flex-wrap: wrap;
    gap: 12px;
    margin-bottom: 16px;
    align-items: center;
  }

  .header-left {
    width: auto;
    gap: 12px;
  }

  .page-header h1 {
    font-size: 20px;
  }

  .btn-back {
    min-height: 44px;
    padding: 10px 14px;
    font-size: 15px;
    border-radius: 8px;
  }

  .btn-primary {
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
    border: 1px solid #d9d9d9;
    border-radius: 8px;
    min-height: 44px;
    background: white;
  }

  .mobile-search-btn {
    min-height: 44px;
    min-width: 44px;
    background: #1890ff;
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
    border: 1px solid #d9d9d9;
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
    background: #1890ff;
    color: white;
    border-radius: 50%;
    align-items: center;
    justify-content: center;
    font-size: 28px;
    font-weight: 300;
    box-shadow: 0 4px 12px rgba(24, 144, 255, 0.4);
    z-index: 99;
    border: none;
    cursor: pointer;
    transition: transform 0.2s, box-shadow 0.2s;
  }

  .floating-create-btn:active {
    transform: scale(0.9);
    box-shadow: 0 2px 8px rgba(24, 144, 255, 0.3);
  }

  .live-grid {
    grid-template-columns: 1fr;
    gap: 16px;
  }

  .live-card {
    border-radius: 12px;
    touch-action: manipulation;
  }

  .live-card:active {
    transform: translateY(-2px);
    box-shadow: 0 6px 16px rgba(0, 0, 0, 0.18);
  }

  .live-cover {
    height: 180px;
  }

  .placeholder-icon {
    font-size: 56px;
  }

  .status-badge {
    padding: 5px 14px;
    font-size: 13px;
    border-radius: 6px;
    top: 12px;
    right: 12px;
  }

  .viewer-badge {
    top: 12px;
    left: 12px;
    padding: 5px 14px;
    font-size: 13px;
  }

  .live-info {
    padding: 14px;
  }

  .live-title {
    font-size: 17px;
    margin-bottom: 10px;
    line-height: 1.3;
  }

  .live-desc {
    font-size: 14px;
    line-height: 1.5;
    margin-bottom: 12px;
  }

  .live-meta {
    font-size: 13px;
    gap: 8px;
  }

  .author-avatar {
    width: 22px;
    height: 22px;
  }

  .author-avatar-placeholder {
    width: 22px;
    height: 22px;
    font-size: 13px;
  }

  .live-stats {
    margin-top: 12px;
    font-size: 13px;
  }

  .empty-state {
    padding: 40px;
    font-size: 16px;
  }

  .pagination {
    flex-wrap: wrap;
    gap: 12px;
    margin-top: 24px;
    padding: 16px;
  }

  .pagination button {
    min-height: 44px;
    padding: 10px 20px;
    font-size: 15px;
    border-radius: 8px;
  }

  .loading-overlay {
    padding: 40px;
  }

  .spinner {
    width: 48px;
    height: 48px;
  }
}

/* 超小屏幕 */
@media (max-width: 375px) {
  .live-list-container {
    padding: 8px;
  }

  .page-header h1 {
    font-size: 20px;
  }

  .live-cover {
    height: 160px;
  }

  .live-title {
    font-size: 16px;
  }

  .live-info {
    padding: 12px;
  }
}
</style>