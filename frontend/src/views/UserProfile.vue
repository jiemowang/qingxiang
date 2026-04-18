<template>
  <div class="user-profile-container">
    <!-- 头部导航 -->
    <header class="header">
      <router-link to="/" class="back-link">← 返回首页</router-link>
      <h1>个人主页</h1>
      <div class="user-info">
        <span>{{ user?.nickname }}</span>
      </div>
    </header>

    <!-- 用户信息卡片 -->
    <div class="profile-card">
      <div class="avatar">{{ user?.nickname?.[0] }}</div>
      <div class="profile-info">
        <div class="nickname">{{ user?.nickname }}</div>
        <div class="username">账号：{{ user?.username }}</div>
        <div class="role-tag">{{ user?.role === 'admin' ? '管理员' : '普通用户' }}</div>
      </div>
    </div>

    <!-- 统计数据 -->
    <div class="stats-card">
      <div class="stat-item" @click="currentTab = 'posts'">
        <div class="stat-count">{{ postsCount }}</div>
        <div class="stat-label">发帖</div>
      </div>
      <div class="stat-item" @click="currentTab = 'comments'">
        <div class="stat-count">{{ commentsCount }}</div>
        <div class="stat-label">评论</div>
      </div>
      <div class="stat-item" @click="currentTab = 'favorites'">
        <div class="stat-count">{{ favoritesCount }}</div>
        <div class="stat-label">收藏</div>
      </div>
    </div>

    <!-- Tab切换 -->
    <div class="tab-bar">
      <span :class="['tab-item', { active: currentTab === 'posts' }]" @click="currentTab = 'posts'">我的帖子</span>
      <span :class="['tab-item', { active: currentTab === 'comments' }]" @click="currentTab = 'comments'">我的评论</span>
      <span :class="['tab-item', { active: currentTab === 'favorites' }]" @click="currentTab = 'favorites'">我的收藏</span>
    </div>

    <!-- 内容列表 -->
    <div class="content-list">
      <!-- 我的帖子 -->
      <div v-if="currentTab === 'posts'" class="tab-content">
        <div v-if="loadingPosts" class="loading">加载中...</div>
        <div v-else-if="myPosts.length === 0" class="empty">暂无帖子</div>
        <div v-else>
          <div v-for="post in myPosts" :key="post.id" class="list-item" @click="goToPost(post.id)">
            <div class="item-title">
              <span v-if="post.is_top" class="top-tag">置顶</span>
              <span v-if="post.is_featured" class="featured-tag">精华</span>
              {{ post.title }}
            </div>
            <div class="item-meta">
              <span>{{ post.category_name }}</span>
              <span>{{ formatDate(post.created_at) }}</span>
              <span>浏览 {{ post.view_count }}</span>
              <span>评论 {{ post.comment_count }}</span>
              <span>点赞 {{ post.like_count }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 我的评论 -->
      <div v-if="currentTab === 'comments'" class="tab-content">
        <div v-if="loadingComments" class="loading">加载中...</div>
        <div v-else-if="myComments.length === 0" class="empty">暂无评论</div>
        <div v-else>
          <div v-for="comment in myComments" :key="comment.id" class="list-item" @click="goToPost(comment.post_id)">
            <div class="item-excerpt">{{ comment.content }}</div>
            <div class="item-meta">
              <span>帖子：{{ comment.post_title }}</span>
              <span>{{ formatDate(comment.created_at) }}</span>
              <span>点赞 {{ comment.like_count }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 我的收藏 -->
      <div v-if="currentTab === 'favorites'" class="tab-content">
        <div v-if="loadingFavorites" class="loading">加载中...</div>
        <div v-else-if="myFavorites.length === 0" class="empty">暂无收藏</div>
        <div v-else>
          <div v-for="item in myFavorites" :key="item.id" class="list-item" @click="goToPost(item.post_id)">
            <div class="item-title">
              <span v-if="item.is_top" class="top-tag">置顶</span>
              <span v-if="item.is_featured" class="featured-tag">精华</span>
              {{ item.title }}
            </div>
            <div class="item-meta">
              <span>{{ item.category_name }}</span>
              <span>作者：{{ item.author_name }}</span>
              <span>{{ formatDate(item.created_at) }}</span>
              <span>收藏于 {{ formatDate(item.favorited_at) }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import { postApi, commentApi, favoriteApi } from '../api';
import { userStore } from '../stores/user';

const router = useRouter();
const user = computed(() => userStore.state.user);

const currentTab = ref('posts');
const myPosts = ref([]);
const myComments = ref([]);
const myFavorites = ref([]);
const loadingPosts = ref(false);
const loadingComments = ref(false);
const loadingFavorites = ref(false);

const postsCount = ref(0);
const commentsCount = ref(0);
const favoritesCount = ref(0);

onMounted(async () => {
  await loadMyPosts();
  await loadMyComments();
  await loadMyFavorites();
});

const loadMyPosts = async () => {
  loadingPosts.value = true;
  try {
    const res = await postApi.getByUser(user.value?.id);
    myPosts.value = res.data.posts || [];
    postsCount.value = res.data.total || myPosts.value.length;
  } catch (e) {
    console.error(e);
  }
  loadingPosts.value = false;
};

const loadMyComments = async () => {
  loadingComments.value = true;
  try {
    const res = await commentApi.getByUser(user.value?.id);
    myComments.value = res.data;
    commentsCount.value = myComments.value.length;
  } catch (e) {
    console.error(e);
  }
  loadingComments.value = false;
};

const loadMyFavorites = async () => {
  loadingFavorites.value = true;
  try {
    const res = await favoriteApi.getList();
    myFavorites.value = res.data;
    favoritesCount.value = myFavorites.value.length;
  } catch (e) {
    console.error(e);
  }
  loadingFavorites.value = false;
};

const goToPost = (postId) => {
  router.push(`/post/${postId}`);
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
.user-profile-container {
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

.profile-card {
  background: white;
  margin: 20px;
  padding: 20px;
  border-radius: 8px;
  display: flex;
  align-items: center;
}

.avatar {
  width: 80px;
  height: 80px;
  border-radius: 50%;
  background: #667eea;
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: bold;
  font-size: 32px;
}

.profile-info {
  margin-left: 20px;
}

.nickname {
  font-size: 20px;
  font-weight: 600;
  color: #333;
  margin-bottom: 8px;
}

.username {
  color: #666;
  font-size: 14px;
  margin-bottom: 8px;
}

.role-tag {
  padding: 4px 12px;
  background: #667eea;
  color: white;
  border-radius: 4px;
  font-size: 12px;
}

.stats-card {
  background: white;
  margin: 20px;
  padding: 20px;
  border-radius: 8px;
  display: flex;
  justify-content: space-around;
}

.stat-item {
  text-align: center;
  cursor: pointer;
  padding: 10px;
}

.stat-item:hover {
  background: #f5f5f5;
  border-radius: 8px;
}

.stat-count {
  font-size: 28px;
  font-weight: 600;
  color: #667eea;
}

.stat-label {
  color: #666;
  font-size: 14px;
  margin-top: 5px;
}

.tab-bar {
  background: white;
  margin: 20px;
  padding: 15px;
  border-radius: 8px;
  display: flex;
  gap: 20px;
}

.tab-item {
  padding: 8px 16px;
  border-radius: 6px;
  cursor: pointer;
  color: #666;
}

.tab-item.active {
  background: #667eea;
  color: white;
}

.content-list {
  background: white;
  margin: 20px;
  padding: 20px;
  border-radius: 8px;
}

.tab-content {
  min-height: 200px;
}

.loading, .empty {
  text-align: center;
  padding: 40px;
  color: #666;
}

.list-item {
  padding: 15px;
  border-bottom: 1px solid #eee;
  cursor: pointer;
}

.list-item:hover {
  background: #f5f5f5;
}

.list-item:last-child {
  border-bottom: none;
}

.item-title {
  font-size: 16px;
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

.item-excerpt {
  font-size: 14px;
  color: #333;
  margin-bottom: 8px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 500px;
}

.item-meta {
  font-size: 12px;
  color: #999;
  display: flex;
  gap: 15px;
}
</style>