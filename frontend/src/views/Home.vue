<template>
  <div class="home-container">
    <!-- 头部导航 -->
    <header class="header">
      <div class="logo">企业论坛</div>
      <div class="nav desktop-nav">
        <router-link to="/" class="nav-link active">首页</router-link>
        <router-link to="/knowledge" class="nav-link">知识库</router-link>
        <router-link to="/votes" class="nav-link">投票</router-link>
        <router-link to="/lives" class="nav-link">直播</router-link>
        <router-link to="/my-posts" class="nav-link">我的帖子</router-link>
        <router-link to="/favorites" class="nav-link">我的收藏</router-link>
        <router-link to="/points" class="nav-link">积分中心</router-link>
        <router-link v-if="isAdmin" to="/categories" class="nav-link">版块管理</router-link>
        <router-link v-if="isAdmin" to="/users" class="nav-link">用户管理</router-link>
        <router-link v-if="isAdmin" to="/alerts" class="nav-link">热帖预警</router-link>
        <router-link v-if="isAdmin" to="/sentiment" class="nav-link">舆情监控</router-link>
        <router-link v-if="isAdmin" to="/reports" class="nav-link">举报管理</router-link>
        <router-link v-if="isAdmin" to="/stats" class="nav-link">数据统计</router-link>
        <router-link v-if="isAdmin" to="/trash" class="nav-link">回收站</router-link>
        <router-link v-if="isAdmin" to="/sensitive" class="nav-link">敏感词</router-link>
        <router-link v-if="isAdmin" to="/broadcast" class="nav-link">发布公告</router-link>
      </div>
      <div class="user-info">
        <!-- 移动端汉堡菜单 -->
        <MobileNav :unreadCount="unreadCount" />
        <!-- 桌面端通知和头像 -->
        <router-link to="/notifications" class="notification-bell desktop-only">
          <span class="bell-icon">🔔</span>
          <span v-if="unreadCount > 0" class="unread-badge">
            {{ unreadCount > 99 ? '99+' : unreadCount }}
          </span>
        </router-link>
        <router-link to="/profile" class="user-avatar-link desktop-only">
          <img v-if="user?.avatar && user.avatar !== '/default-avatar.png'" :src="user.avatar" class="header-avatar-img" />
          <div v-else class="header-avatar">{{ user?.nickname?.[0] }}</div>
        </router-link>
        <button class="desktop-only" @click="logout">退出</button>
      </div>
    </header>

    <!-- 搜索框（桌面端） -->
    <div class="search-bar desktop-only">
      <input
        v-model="searchKeyword"
        placeholder="搜索帖子标题或内容..."
        @keyup.enter="doSearch"
      />
      <button @click="doSearch">搜索</button>
      <button v-if="searchKeyword" @click="clearSearch" class="clear-btn">清除</button>
    </div>

    <!-- 移动端顶部操作栏 -->
    <div class="mobile-action-bar">
      <input
        v-model="searchKeyword"
        placeholder="搜索..."
        @keyup.enter="doSearch"
        class="mobile-search-input"
      />
      <button @click="doSearch" class="mobile-search-btn">🔍</button>
    </div>

    <!-- 版块筛选（桌面端） -->
    <div class="filter-bar desktop-only">
      <div class="categories">
        <span
          :class="['cat-item', { active: currentCategory === null }]"
          @click="currentCategory = null"
        >全部</span>
        <span
          v-for="cat in categories"
          :key="cat.id"
          :class="['cat-item', { active: currentCategory === cat.id }]"
          @click="currentCategory = cat.id"
        >{{ cat.name }} ({{ cat.post_count }})</span>
      </div>
      <router-link to="/new-post" class="new-post-btn">发帖</router-link>
    </div>

    <!-- 移动端分类选择器 -->
    <div class="mobile-filter-bar">
      <select v-model="currentCategory" class="mobile-category-select">
        <option :value="null">全部帖子</option>
        <option v-for="cat in categories" :key="cat.id" :value="cat.id">
          {{ cat.name }} ({{ cat.post_count }})
        </option>
      </select>
    </div>

    <!-- 移动端浮动发帖按钮 -->
    <router-link to="/new-post" class="floating-new-post-btn">
      <span>+</span>
    </router-link>

    <!-- 帖子列表 -->
    <div class="post-list">
      <!-- 搜索结果提示 -->
      <div v-if="isSearching && !loading && posts.length > 0" class="search-result-info">
        搜索 "{{ searchKeyword }}" 找到 {{ total }} 个帖子
      </div>

      <div v-if="loading" class="loading">加载中...</div>

      <div v-else-if="posts.length === 0" class="empty">
        <span v-if="isSearching">未找到包含 "{{ searchKeyword }}" 的帖子</span>
        <span v-else>暂无帖子，快来发第一帖吧！</span>
      </div>

      <div
        v-else
        v-for="post in posts"
        :key="post.id"
        class="post-item"
        @click="goToPost(post.id)"
      >
        <img v-if="post.author_avatar && post.author_avatar !== '/default-avatar.png'" :src="post.author_avatar" class="post-avatar-img" />
        <div v-else class="post-avatar">{{ post.author_name[0] }}</div>
        <div class="post-content">
          <div class="post-title">
            <span v-if="post.is_top" class="top-tag">置顶</span>
            <span v-if="post.is_featured" class="featured-tag">精华</span>
            {{ post.title }}
          </div>
          <div class="post-meta">
            <span>{{ post.category_name }}</span>
            <span>{{ post.author_name }}</span>
            <span>{{ formatDate(post.created_at) }}</span>
          </div>
          <div class="post-stats">
            <span>浏览 {{ post.view_count }}</span>
            <span>评论 {{ post.comment_count }}</span>
            <span>点赞 {{ post.like_count }}</span>
          </div>
        </div>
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
import { postApi, categoryApi, notificationApi } from '../api';
import { userStore } from '../stores/user';
import MobileNav from '../components/MobileNav.vue';

const router = useRouter();
const user = computed(() => userStore.state.user);
const isAdmin = computed(() => userStore.isAdmin());

const categories = ref([]);
const posts = ref([]);
const loading = ref(true);
const currentCategory = ref(null);
const page = ref(1);
const limit = ref(10);
const total = ref(0);
const searchKeyword = ref('');
const isSearching = ref(false);  // 标记是否正在搜索状态
const unreadCount = ref(0);

onMounted(async () => {
  await loadCategories();
  await loadPosts();
  await loadUnreadCount();
});

watch([currentCategory, page], () => {
  loadPosts();
});

const loadCategories = async () => {
  const res = await categoryApi.getAll();
  categories.value = res.data;
};

const loadPosts = async () => {
  loading.value = true;
  const params = { page: page.value, limit: limit.value };
  if (currentCategory.value) {
    params.category_id = currentCategory.value;
  }
  if (searchKeyword.value && searchKeyword.value.trim()) {
    params.keyword = searchKeyword.value.trim();
  }
  const res = await postApi.getList(params);
  posts.value = res.data.posts;
  total.value = res.data.total;
  loading.value = false;
};

const doSearch = () => {
  if (!searchKeyword.value.trim()) return;  // 空关键词不搜索
  page.value = 1;
  isSearching.value = true;
  loadPosts();
};

const clearSearch = () => {
  searchKeyword.value = '';
  isSearching.value = false;
  page.value = 1;
  loadPosts();
};

const loadUnreadCount = async () => {
  try {
    const res = await notificationApi.getUnreadCount();
    unreadCount.value = res.data.count;
  } catch (e) {
    console.error('Load unread count error:', e);
  }
};

const goToPost = (id) => {
  router.push(`/post/${id}`);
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

const logout = () => {
  userStore.clearUser();
  router.push('/login');
};
</script>

<style scoped>
.home-container {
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

.search-bar {
  background: white;
  padding: 15px 20px;
  margin: 20px;
  border-radius: 8px;
  display: flex;
  gap: 10px;
}

.search-bar input {
  flex: 1;
  padding: 10px 15px;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  outline: none;
  font-size: 14px;
}

.search-bar input:focus {
  border-color: #667eea;
}

.search-bar button {
  padding: 10px 20px;
  background: #667eea;
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
}

.search-bar .clear-btn {
  background: #f0f0f0;
  color: #666;
}

.logo {
  font-size: 20px;
  font-weight: bold;
  color: #333;
}

.nav {
  display: flex;
  gap: 20px;
}

.nav-link {
  color: #666;
  text-decoration: none;
}

.nav-link.active {
  color: #667eea;
  font-weight: 500;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 12px;
}

.notification-bell {
  position: relative;
  display: flex;
  align-items: center;
  text-decoration: none;
}

.bell-icon {
  font-size: 20px;
}

.unread-badge {
  position: absolute;
  top: -8px;
  right: -8px;
  background: #ff6b6b;
  color: white;
  font-size: 11px;
  padding: 2px 5px;
  border-radius: 10px;
  min-width: 18px;
  text-align: center;
}

.user-avatar-link {
  display: flex;
  align-items: center;
  text-decoration: none;
}

.header-avatar {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: #667eea;
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: bold;
  font-size: 14px;
  transition: transform 0.2s;
}

.header-avatar:hover {
  transform: scale(1.1);
}

.header-avatar-img {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  object-fit: cover;
  transition: transform 0.2s;
}

.header-avatar-img:hover {
  transform: scale(1.1);
}

.user-link {
  color: #333;
  text-decoration: none;
}

.user-link:hover {
  color: #667eea;
}

.user-info span {
  color: #333;
}

.user-info button {
  padding: 6px 12px;
  background: #f0f0f0;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.filter-bar {
  background: white;
  padding: 15px 20px;
  margin: 20px;
  border-radius: 8px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.categories {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.cat-item {
  padding: 6px 14px;
  border-radius: 20px;
  background: #f0f0f0;
  cursor: pointer;
  font-size: 14px;
  transition: all 0.2s;
}

.cat-item.active {
  background: #667eea;
  color: white;
}

.cat-item:hover {
  background: #667eea;
  color: white;
}

.new-post-btn {
  padding: 8px 16px;
  background: #667eea;
  color: white;
  border-radius: 6px;
  text-decoration: none;
  font-weight: 500;
}

.post-list {
  margin: 20px;
}

.search-result-info {
  background: white;
  padding: 10px 15px;
  border-radius: 8px;
  margin-bottom: 10px;
  color: #667eea;
  font-size: 14px;
}

.loading, .empty {
  text-align: center;
  padding: 40px;
  color: #666;
}

.post-item {
  background: white;
  padding: 15px;
  border-radius: 8px;
  margin-bottom: 10px;
  display: flex;
  cursor: pointer;
  transition: all 0.2s;
}

.post-item:hover {
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.post-avatar {
  width: 50px;
  height: 50px;
  border-radius: 50%;
  background: #667eea;
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: bold;
  font-size: 18px;
}

.post-avatar-img {
  width: 50px;
  height: 50px;
  border-radius: 50%;
  object-fit: cover;
}

.post-content {
  margin-left: 15px;
  flex: 1;
}

.post-title {
  font-size: 16px;
  font-weight: 500;
  color: #333;
  margin-bottom: 8px;
}

.top-tag {
  background: #ff6b6b;
  color: white;
  padding: 2px 6px;
  border-radius: 4px;
  font-size: 12px;
  margin-right: 6px;
}

.featured-tag {
  background: #ffa500;
  color: white;
  padding: 2px 6px;
  border-radius: 4px;
  font-size: 12px;
  margin-right: 6px;
}

.post-meta {
  font-size: 13px;
  color: #999;
  display: flex;
  gap: 12px;
  margin-bottom: 6px;
}

.post-stats {
  font-size: 12px;
  color: #666;
  display: flex;
  gap: 12px;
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

/* 移动端浮动发帖按钮 */
.floating-new-post-btn {
  display: none;
}

/* 移动端专用操作栏 - 默认隐藏 */
.mobile-action-bar,
.mobile-filter-bar {
  display: none;
}

/* 移动端适配 - 全面优化 */
@media (max-width: 768px) {
  .home-container {
    /* 禁止横向滚动 */
    overflow-x: hidden;
    padding-bottom: 70px; /* 给浮动按钮留空间 */
  }

  .header {
    height: 56px;
    padding: 0 12px;
    /* 固定头部 */
    position: sticky;
    top: 0;
    z-index: 100;
    background: white;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  }

  .logo {
    font-size: 18px;
    font-weight: 600;
  }

  .desktop-nav {
    display: none;
  }

  .user-info {
    gap: 8px;
  }

  /* 移动端搜索栏 - 紧凑型 */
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

  /* 移动端分类选择器 - 下拉列表替代标签 */
  .mobile-filter-bar {
    display: block;
    margin: 8px 12px;
  }

  .mobile-category-select {
    width: 100%;
    padding: 12px;
    font-size: 16px;
    border: 1px solid #e0e0e0;
    border-radius: 8px;
    min-height: 44px;
    background: white;
    appearance: none;
    cursor: pointer;
  }

  /* 隐藏桌面端的搜索栏和筛选栏 */
  .search-bar,
  .filter-bar {
    display: none;
  }

  /* 移动端浮动发帖按钮 */
  .floating-new-post-btn {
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

  .floating-new-post-btn:active {
    transform: scale(0.9);
    box-shadow: 0 2px 8px rgba(102, 126, 234, 0.3);
  }

  .post-list {
    margin: 12px;
  }

  .search-result-info {
    margin-bottom: 12px;
    padding: 12px;
    border-radius: 8px;
    font-size: 14px;
  }

  .post-item {
    padding: 14px;
    border-radius: 12px;
    margin-bottom: 12px;
    /* 触摸反馈 */
    touch-action: manipulation;
    -webkit-tap-highlight-color: rgba(102, 126, 234, 0.1);
  }

  .post-item:active {
    background: #f8f8f8;
  }

  .post-avatar, .post-avatar-img {
    width: 44px;
    height: 44px;
    font-size: 16px;
    border-radius: 50%;
  }

  .post-content {
    margin-left: 12px;
  }

  .post-title {
    font-size: 16px;
    font-weight: 500;
    margin-bottom: 10px;
    line-height: 1.4;
  }

  .top-tag, .featured-tag {
    padding: 3px 8px;
    font-size: 11px;
    border-radius: 4px;
  }

  .post-meta {
    font-size: 13px;
    flex-wrap: wrap;
    gap: 8px;
    margin-bottom: 8px;
  }

  .post-stats {
    font-size: 12px;
    gap: 10px;
    color: #888;
  }

  .pagination {
    padding: 16px;
    gap: 12px;
    flex-wrap: wrap;
    justify-content: center;
  }

  .pagination button {
    padding: 10px 20px;
    min-height: 44px;
    border-radius: 8px;
    font-size: 15px;
  }

  .pagination span {
    font-size: 14px;
    padding: 8px;
  }

  .loading, .empty {
    padding: 30px;
    font-size: 15px;
  }
}

/* 超小屏幕（iPhone SE 等） */
@media (max-width: 375px) {
  .header {
    height: 52px;
    padding: 0 8px;
  }

  .logo {
    font-size: 16px;
  }

  .search-bar, .filter-bar, .post-list {
    margin: 8px;
    padding: 10px;
  }

  .cat-item {
    padding: 6px 10px;
    font-size: 13px;
  }

  .post-title {
    font-size: 15px;
  }
}
</style>