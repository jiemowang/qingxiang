<template>
  <div class="knowledge-container">
    <!-- 头部导航 -->
    <header class="header">
      <div class="logo">知识库</div>
      <div class="nav desktop-nav">
        <router-link to="/knowledge" class="nav-link active">文档列表</router-link>
        <router-link to="/knowledge/favorites" class="nav-link">我的收藏</router-link>
        <router-link v-if="isAdmin" to="/knowledge/categories" class="nav-link">分类管理</router-link>
        <router-link to="/" class="nav-link">返回论坛</router-link>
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

    <!-- 搜索和筛选（桌面端） -->
    <div class="search-bar desktop-only">
      <input
        v-model="searchKeyword"
        placeholder="搜索文档标题或内容..."
        @keyup.enter="doSearch"
      />
      <button @click="doSearch">搜索</button>
      <button v-if="searchKeyword" @click="clearSearch" class="clear-btn">清除</button>
      <router-link to="/knowledge/new" class="new-doc-btn">新建文档</router-link>
    </div>

    <!-- 移动端顶部操作栏 -->
    <div class="mobile-action-bar">
      <input
        v-model="searchKeyword"
        placeholder="搜索文档..."
        @keyup.enter="doSearch"
        class="mobile-search-input"
      />
      <button @click="doSearch" class="mobile-search-btn">🔍</button>
    </div>

    <!-- 分类筛选（桌面端） -->
    <div class="filter-bar desktop-only">
      <div class="categories">
        <span
          :class="['cat-item', { active: currentCategory === null }]"
          @click="currentCategory = null"
        >全部</span>
        <template v-for="cat in categories" :key="cat.id">
          <span
            :class="['cat-item', { active: currentCategory === cat.id }]"
            @click="currentCategory = cat.id"
          >{{ cat.name }} ({{ cat.doc_count }})</span>
          <span
            v-for="child in cat.children"
            :key="child.id"
            :class="['cat-item', 'child-cat', { active: currentCategory === child.id }]"
            @click="currentCategory = child.id"
          >{{ child.name }} ({{ child.doc_count }})</span>
        </template>
      </div>
      <div class="sort-select">
        <select v-model="sortBy" @change="loadDocs">
          <option value="created_at">按创建时间</option>
          <option value="updated_at">按更新时间</option>
          <option value="view_count">按浏览量</option>
          <option value="like_count">按点赞数</option>
        </select>
      </div>
    </div>

    <!-- 移动端分类和排序选择器 -->
    <div class="mobile-filter-bar">
      <select v-model="currentCategory" class="mobile-category-select">
        <option :value="null">全部分类</option>
        <template v-for="cat in categories" :key="cat.id">
          <option :value="cat.id">{{ cat.name }} ({{ cat.doc_count }})</option>
          <option v-for="child in cat.children" :key="child.id" :value="child.id">
            -- {{ child.name }} ({{ child.doc_count }})
          </option>
        </template>
      </select>
      <select v-model="sortBy" @change="loadDocs" class="mobile-sort-select">
        <option value="created_at">创建时间</option>
        <option value="updated_at">更新时间</option>
        <option value="view_count">浏览量</option>
        <option value="like_count">点赞数</option>
      </select>
    </div>

    <!-- 标签筛选（桌面端） -->
    <div v-if="tags.length > 0" class="tag-bar desktop-only">
      <span class="tag-label">标签:</span>
      <span
        :class="['tag-item', { active: currentTag === null }]"
        @click="currentTag = null"
      >全部</span>
      <span
        v-for="tag in tags"
        :key="tag.id"
        :class="['tag-item', { active: currentTag === tag.name }]"
        @click="currentTag = tag.name"
      >{{ tag.name }} ({{ tag.doc_count }})</span>
    </div>

    <!-- 移动端标签选择器 -->
    <div v-if="tags.length > 0" class="mobile-tag-bar">
      <select v-model="currentTag" @change="loadDocs" class="mobile-tag-select">
        <option :value="null">全部标签</option>
        <option v-for="tag in tags" :key="tag.id" :value="tag.name">
          {{ tag.name }} ({{ tag.doc_count }})
        </option>
      </select>
    </div>

    <!-- 移动端浮动新建按钮 -->
    <router-link to="/knowledge/new" class="floating-new-btn">
      <span>+</span>
    </router-link>

    <!-- 文档列表 -->
    <div class="doc-list">
      <!-- 搜索结果提示 -->
      <div v-if="isSearching && !loading && docs.length > 0" class="search-result-info">
        搜索 "{{ searchKeyword }}" 找到 {{ total }} 个文档
      </div>

      <div v-if="loading" class="loading">加载中...</div>

      <div v-else-if="docs.length === 0" class="empty">
        <span v-if="isSearching">未找到包含 "{{ searchKeyword }}" 的文档</span>
        <span v-else>暂无文档，快来创建第一篇文档吧！</span>
      </div>

      <div
        v-else
        v-for="doc in docs"
        :key="doc.id"
        class="doc-item"
        @click="goToDoc(doc.id)"
      >
        <div class="doc-content">
          <div class="doc-title">
            <span v-if="doc.is_pinned" class="pinned-tag">置顶</span>
            {{ doc.title }}
          </div>
          <div class="doc-meta">
            <span class="category-name">{{ doc.category_name }}</span>
            <span>{{ doc.author_name }}</span>
            <span>{{ formatDate(doc.updated_at || doc.created_at) }}</span>
          </div>
          <div class="doc-tags">
            <span v-for="tag in doc.tags_list" :key="tag" class="doc-tag">{{ tag }}</span>
          </div>
          <div class="doc-stats">
            <span>浏览 {{ doc.view_count }}</span>
            <span>点赞 {{ doc.like_count }}</span>
            <span>评论 {{ doc.comment_count }}</span>
            <span>版本 v{{ doc.version }}</span>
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
import { knowledgeApi } from '../api';
import { userStore } from '../stores/user';
import MobileNav from '../components/MobileNav.vue';

const router = useRouter();
const user = computed(() => userStore.state.user);
const isAdmin = computed(() => userStore.isAdmin());

const categories = ref([]);
const tags = ref([]);
const docs = ref([]);
const loading = ref(true);
const currentCategory = ref(null);
const currentTag = ref(null);
const sortBy = ref('created_at');
const page = ref(1);
const limit = ref(10);
const total = ref(0);
const searchKeyword = ref('');
const isSearching = ref(false);

onMounted(async () => {
  await loadCategories();
  await loadTags();
  await loadDocs();
});

watch([currentCategory, currentTag, page], () => {
  loadDocs();
});

const loadCategories = async () => {
  const res = await knowledgeApi.getCategories();
  categories.value = res.data;
};

const loadTags = async () => {
  const res = await knowledgeApi.getTags();
  tags.value = res.data;
};

const loadDocs = async () => {
  loading.value = true;
  const params = { page: page.value, limit: limit.value, sort: sortBy.value };
  if (currentCategory.value) {
    params.category_id = currentCategory.value;
  }
  if (currentTag.value) {
    params.tag = currentTag.value;
  }
  if (searchKeyword.value && searchKeyword.value.trim()) {
    params.keyword = searchKeyword.value.trim();
  }
  const res = await knowledgeApi.getDocs(params);
  docs.value = res.data.docs;
  total.value = res.data.total;
  loading.value = false;
};

const doSearch = () => {
  if (!searchKeyword.value.trim()) return;
  page.value = 1;
  isSearching.value = true;
  loadDocs();
};

const clearSearch = () => {
  searchKeyword.value = '';
  isSearching.value = false;
  currentTag.value = null;
  page.value = 1;
  loadDocs();
};

const goToDoc = (id) => {
  router.push(`/knowledge/${id}`);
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
.knowledge-container {
  min-height: 100vh;
  background: #f5f5f5;
}

.header {
  background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%);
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

.nav-link.active {
  color: white;
  font-weight: 500;
}

.nav-link:hover {
  color: white;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 12px;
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
  background: white;
  color: #11998e;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: bold;
  font-size: 14px;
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
  border-color: #11998e;
}

.search-bar button {
  padding: 10px 20px;
  background: #11998e;
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
}

.search-bar .clear-btn {
  background: #f0f0f0;
  color: #666;
}

.new-doc-btn {
  padding: 10px 20px;
  background: #38ef7d;
  color: white;
  border-radius: 6px;
  text-decoration: none;
  font-weight: 500;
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
  background: #11998e;
  color: white;
}

.cat-item:hover {
  background: #11998e;
  color: white;
}

.child-cat {
  margin-left: 5px;
  background: #e8f5e9;
}

.sort-select select {
  padding: 6px 12px;
  border: 1px solid #e0e0e0;
  border-radius: 4px;
  cursor: pointer;
}

.tag-bar {
  background: white;
  padding: 10px 20px;
  margin: 0 20px 20px;
  border-radius: 8px;
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  align-items: center;
}

.tag-label {
  color: #666;
  font-size: 14px;
}

.tag-item {
  padding: 4px 10px;
  border-radius: 15px;
  background: #f5f5f5;
  color: #666;
  cursor: pointer;
  font-size: 13px;
  transition: all 0.2s;
}

.tag-item.active {
  background: #11998e;
  color: white;
}

.tag-item:hover {
  background: #e8f5e9;
  color: #11998e;
}

.doc-list {
  margin: 20px;
}

.search-result-info {
  background: white;
  padding: 10px 15px;
  border-radius: 8px;
  margin-bottom: 10px;
  color: #11998e;
  font-size: 14px;
}

.loading, .empty {
  text-align: center;
  padding: 40px;
  color: #666;
}

.doc-item {
  background: white;
  padding: 15px;
  border-radius: 8px;
  margin-bottom: 10px;
  cursor: pointer;
  transition: all 0.2s;
}

.doc-item:hover {
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.doc-content {
  flex: 1;
}

.doc-title {
  font-size: 16px;
  font-weight: 500;
  color: #333;
  margin-bottom: 8px;
}

.pinned-tag {
  background: #ff6b6b;
  color: white;
  padding: 2px 6px;
  border-radius: 4px;
  font-size: 12px;
  margin-right: 6px;
}

.doc-meta {
  font-size: 13px;
  color: #999;
  display: flex;
  gap: 12px;
  margin-bottom: 8px;
}

.category-name {
  color: #11998e;
}

.doc-tags {
  display: flex;
  gap: 6px;
  margin-bottom: 8px;
}

.doc-tag {
  padding: 2px 8px;
  border-radius: 12px;
  background: #e8f5e9;
  color: #11998e;
  font-size: 12px;
}

.doc-stats {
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

/* 移动端浮动新建按钮 */
.floating-new-btn {
  display: none;
}

/* 移动端专用元素 - 默认隐藏 */
.mobile-action-bar,
.mobile-filter-bar,
.mobile-tag-bar {
  display: none;
}

/* 移动端适配 - 全面优化 */
@media (max-width: 768px) {
  .knowledge-container {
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
    background: #11998e;
    color: white;
    border: none;
    border-radius: 8px;
    font-size: 18px;
    cursor: pointer;
  }

  /* 隐藏桌面搜索栏 */
  .search-bar {
    display: none;
  }

  /* 移动端分类和排序选择器 */
  .mobile-filter-bar {
    display: flex;
    margin: 8px 12px;
    gap: 8px;
  }

  .mobile-category-select,
  .mobile-sort-select {
    flex: 1;
    padding: 10px;
    font-size: 15px;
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

  /* 移动端标签选择器 */
  .mobile-tag-bar {
    display: block;
    margin: 8px 12px;
  }

  .mobile-tag-select {
    width: 100%;
    padding: 10px;
    font-size: 15px;
    border: 1px solid #e0e0e0;
    border-radius: 8px;
    min-height: 44px;
    background: white;
    appearance: none;
  }

  /* 隐藏桌面标签栏 */
  .tag-bar {
    display: none;
  }

  /* 移动端浮动新建按钮 */
  .floating-new-btn {
    display: flex;
    position: fixed;
    right: 20px;
    bottom: 20px;
    width: 56px;
    height: 56px;
    background: #11998e;
    color: white;
    border-radius: 50%;
    align-items: center;
    justify-content: center;
    font-size: 28px;
    font-weight: 300;
    box-shadow: 0 4px 12px rgba(17, 153, 142, 0.4);
    z-index: 99;
    text-decoration: none;
    transition: transform 0.2s, box-shadow 0.2s;
  }

  .floating-new-btn:active {
    transform: scale(0.9);
    box-shadow: 0 2px 8px rgba(17, 153, 142, 0.3);
  }

  .doc-list {
    margin: 12px;
  }

  .search-result-info {
    margin-bottom: 12px;
    padding: 12px;
    border-radius: 8px;
    font-size: 14px;
  }

  .doc-item {
    padding: 14px;
    border-radius: 12px;
    margin-bottom: 12px;
    touch-action: manipulation;
  }

  .doc-item:active {
    background: #f0f8f5;
  }

  .doc-title {
    font-size: 16px;
    line-height: 1.4;
    margin-bottom: 10px;
  }

  .pinned-tag {
    padding: 3px 8px;
    font-size: 11px;
  }

  .doc-meta {
    font-size: 13px;
    flex-wrap: wrap;
    gap: 10px;
    margin-bottom: 10px;
  }

  .category-name {
    font-size: 14px;
  }

  .doc-tags {
    gap: 8px;
    margin-bottom: 10px;
    flex-wrap: wrap;
  }

  .doc-tag {
    padding: 4px 10px;
    font-size: 12px;
    border-radius: 12px;
  }

  .doc-stats {
    font-size: 12px;
    flex-wrap: wrap;
    gap: 10px;
  }

  .pagination {
    padding: 16px;
    gap: 12px;
  }

  .pagination button {
    padding: 10px 20px;
    min-height: 44px;
    border-radius: 8px;
    font-size: 15px;
  }

  .loading, .empty {
    padding: 30px;
    font-size: 15px;
  }
}

/* 超小屏幕 */
@media (max-width: 375px) {
  .header {
    height: 52px;
    padding: 0 10px;
  }

  .search-bar, .filter-bar, .tag-bar, .doc-list {
    margin: 8px;
    padding: 10px;
  }

  .doc-title {
    font-size: 15px;
  }

  .cat-item, .child-cat {
    padding: 6px 10px;
    font-size: 13px;
  }
}
</style>