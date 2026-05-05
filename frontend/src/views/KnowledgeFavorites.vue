<template>
  <div class="knowledge-favorites-container">
    <!-- 头部导航 -->
    <header class="header">
      <div class="logo">知识库 - 我的收藏</div>
      <div class="nav">
        <router-link to="/knowledge" class="nav-link">文档列表</router-link>
        <router-link to="/knowledge/favorites" class="nav-link active">我的收藏</router-link>
        <router-link to="/" class="nav-link">返回论坛</router-link>
      </div>
      <div class="user-info">
        <router-link to="/profile" class="user-avatar-link">
          <img v-if="user?.avatar && user.avatar !== '/default-avatar.png'" :src="user.avatar" class="header-avatar-img" />
          <div v-else class="header-avatar">{{ user?.nickname?.[0] }}</div>
        </router-link>
        <button @click="logout">退出</button>
      </div>
    </header>

    <div class="favorites-content">
      <div v-if="loading" class="loading">加载中...</div>

      <div v-else-if="favorites.length === 0" class="empty">
        <div class="empty-icon">📚</div>
        <div class="empty-text">暂无收藏的文档</div>
        <router-link to="/knowledge" class="empty-btn">去浏览文档</router-link>
      </div>

      <div v-else class="favorites-list">
        <div
          v-for="doc in favorites"
          :key="doc.id"
          class="favorite-item"
          @click="goToDoc(doc.id)"
        >
          <div class="doc-content">
            <div class="doc-title">{{ doc.title }}</div>
            <div class="doc-meta">
              <span class="category-name">{{ doc.category_name }}</span>
              <span>作者: {{ doc.author_name }}</span>
            </div>
            <div class="doc-stats">
              <span>浏览 {{ doc.view_count }}</span>
              <span>点赞 {{ doc.like_count }}</span>
              <span>版本 v{{ doc.version }}</span>
            </div>
            <div class="favorite-time">
              收藏于 {{ formatDate(doc.favorited_at) }}
            </div>
          </div>
          <button class="remove-btn" @click.stop="removeFavorite(doc.id)">取消收藏</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue';
import { useRouter } from 'vue-router';
import { knowledgeApi } from '../api';
import { userStore } from '../stores/user';

const router = useRouter();
const user = computed(() => userStore.state.user);

const favorites = ref([]);
const loading = ref(true);

onMounted(async () => {
  await loadFavorites();
});

const loadFavorites = async () => {
  loading.value = true;
  try {
    const res = await knowledgeApi.getFavorites();
    favorites.value = res.data;
    loading.value = false;
  } catch (e) {
    console.error('Load favorites error:', e);
    loading.value = false;
  }
};

const goToDoc = (id) => {
  router.push(`/knowledge/${id}`);
};

const removeFavorite = async (docId) => {
  if (!confirm('确定要取消收藏吗？')) return;
  try {
    await knowledgeApi.removeFavorite(docId);
    favorites.value = favorites.value.filter(f => f.id !== docId);
  } catch (e) {
    console.error('Remove favorite error:', e);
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

const logout = () => {
  userStore.clearUser();
  router.push('/login');
};
</script>

<style scoped>
.knowledge-favorites-container {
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

.favorites-content {
  max-width: 900px;
  margin: 20px auto;
  padding: 20px;
}

.loading {
  text-align: center;
  padding: 40px;
  color: #666;
}

.empty {
  text-align: center;
  padding: 60px 20px;
  background: white;
  border-radius: 8px;
}

.empty-icon {
  font-size: 48px;
  margin-bottom: 20px;
}

.empty-text {
  color: #666;
  font-size: 16px;
  margin-bottom: 20px;
}

.empty-btn {
  display: inline-block;
  padding: 10px 20px;
  background: #11998e;
  color: white;
  border-radius: 6px;
  text-decoration: none;
}

.favorites-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.favorite-item {
  background: white;
  padding: 15px;
  border-radius: 8px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  cursor: pointer;
  transition: all 0.2s;
}

.favorite-item:hover {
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

.doc-meta {
  font-size: 13px;
  color: #999;
  display: flex;
  gap: 12px;
  margin-bottom: 6px;
}

.category-name {
  color: #11998e;
}

.doc-stats {
  font-size: 12px;
  color: #666;
  display: flex;
  gap: 12px;
  margin-bottom: 6px;
}

.favorite-time {
  font-size: 12px;
  color: #999;
}

.remove-btn {
  padding: 6px 12px;
  background: #f5f5f5;
  color: #666;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 13px;
}

.remove-btn:hover {
  background: #ffebee;
  color: #ff6b6b;
}
</style>