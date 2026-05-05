<template>
  <div class="favorites-container">
    <!-- 头部导航 -->
    <header class="header">
      <router-link to="/" class="back-link">← 返回首页</router-link>
      <h1>我的收藏</h1>
      <div class="user-info">
        <span>{{ user?.nickname }}</span>
      </div>
    </header>

    <!-- 收藏列表 -->
    <div class="favorite-list">
      <div v-if="loading" class="loading">加载中...</div>

      <div v-else-if="favorites.length === 0" class="empty">
        暂无收藏，快去收藏感兴趣的帖子吧！
      </div>

      <div
        v-else
        v-for="item in favorites"
        :key="item.id"
        class="favorite-item"
        @click="goToPost(item.post_id)"
      >
        <img v-if="item.author_avatar && item.author_avatar !== '/default-avatar.png'" :src="item.author_avatar" class="post-avatar-img" />
        <div v-else class="post-avatar">{{ item.author_name[0] }}</div>
        <div class="post-content">
          <div class="post-title">
            <span v-if="item.is_top" class="top-tag">置顶</span>
            <span v-if="item.is_featured" class="featured-tag">精华</span>
            {{ item.title }}
          </div>
          <div class="post-meta">
            <span>{{ item.category_name }}</span>
            <span>{{ item.author_name }}</span>
            <span>{{ formatDate(item.created_at) }}</span>
          </div>
          <div class="post-stats">
            <span>浏览 {{ item.view_count }}</span>
          </div>
        </div>
        <button @click.stop="removeFavorite(item.post_id)" class="remove-btn">
          取消收藏
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue';
import { useRouter } from 'vue-router';
import { favoriteApi } from '../api';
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
    const res = await favoriteApi.getList();
    favorites.value = res.data;
  } catch (e) {
    console.error(e);
  }
  loading.value = false;
};

const goToPost = (postId) => {
  router.push(`/post/${postId}`);
};

const removeFavorite = async (postId) => {
  if (!confirm('确定取消收藏？')) return;
  try {
    await favoriteApi.remove(postId);
    favorites.value = favorites.value.filter(f => f.post_id !== postId);
  } catch (e) {
    console.error(e);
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
.favorites-container {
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

.favorite-list {
  margin: 20px;
}

.loading, .empty {
  text-align: center;
  padding: 40px;
  color: #666;
  background: white;
  border-radius: 8px;
}

.favorite-item {
  background: white;
  padding: 15px;
  border-radius: 8px;
  margin-bottom: 10px;
  display: flex;
  cursor: pointer;
  transition: all 0.2s;
}

.favorite-item:hover {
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
}

.remove-btn {
  padding: 8px 12px;
  background: #f0f0f0;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  color: #666;
  font-size: 12px;
}

.remove-btn:hover {
  background: #ff6b6b;
  color: white;
}

/* 移动端适配 */
@media (max-width: 768px) {
  .header {
    height: 50px;
    padding: 0 10px;
  }

  .header h1 {
    font-size: 16px;
  }

  .back-link {
    font-size: 14px;
  }

  .favorite-list {
    margin: 10px;
  }

  .favorite-item {
    flex-wrap: wrap;
    padding: 12px;
  }

  .post-avatar, .post-avatar-img {
    width: 40px;
    height: 40px;
    font-size: 16px;
  }

  .post-content {
    margin-left: 10px;
    flex: 1;
    min-width: 0;
  }

  .post-title {
    font-size: 15px;
  }

  .post-meta {
    font-size: 12px;
    flex-wrap: wrap;
    gap: 6px;
  }

  .remove-btn {
    width: 100%;
    margin-top: 10px;
    padding: 8px;
  }
}
</style>