<template>
  <div class="trash-container">
    <!-- 头部导航 -->
    <header class="header">
      <router-link to="/" class="back-link">← 返回首页</router-link>
      <h1>回收站</h1>
    </header>

    <!-- 说明 -->
    <div class="info-box">
      <p>已删除的帖子可在回收站中恢复。管理员可选择恢复或彻底删除。</p>
    </div>

    <!-- 回收站列表 -->
    <div class="trash-list">
      <div v-if="loading" class="loading">加载中...</div>

      <div v-else-if="posts.length === 0" class="empty">
        回收站暂无帖子
      </div>

      <div v-else>
        <div class="post-count">
          共 <strong>{{ posts.length }}</strong> 个已删除帖子
        </div>

        <div
          v-for="post in posts"
          :key="post.id"
          class="trash-item"
        >
          <div class="trash-info">
            <div class="trash-title">{{ post.title }}</div>
            <div class="trash-meta">
              <span>作者：{{ post.author_name }}</span>
              <span>版块：{{ post.category_name }}</span>
              <span>删除时间：{{ formatDate(post.deleted_at) }}</span>
            </div>
          </div>
          <div class="trash-actions">
            <button class="restore-btn" @click="restorePost(post)">恢复</button>
            <button class="delete-btn" @click="permanentDelete(post)">彻底删除</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { postApi } from '../api';
import { userStore } from '../stores/user';

const router = useRouter();
const posts = ref([]);
const loading = ref(true);

onMounted(async () => {
  if (!userStore.isAdmin()) {
    router.push('/');
    return;
  }

  await loadPosts();
});

const loadPosts = async () => {
  loading.value = true;
  try {
    const res = await postApi.getTrash();
    posts.value = res.data;
  } catch (e) {
    console.error(e);
  }
  loading.value = false;
};

const restorePost = async (post) => {
  if (!confirm(`确定恢复帖子 "${post.title}"？`)) return;

  try {
    await postApi.restore(post.id);
    posts.value = posts.value.filter(p => p.id !== post.id);
  } catch (e) {
    console.error(e);
    alert('恢复失败');
  }
};

const permanentDelete = async (post) => {
  if (!confirm(`彻底删除帖子 "${post.title}" 将无法恢复，确定删除？`)) return;

  try {
    await postApi.permanentDelete(post.id);
    posts.value = posts.value.filter(p => p.id !== post.id);
  } catch (e) {
    console.error(e);
    alert('删除失败');
  }
};

const formatDate = (dateStr) => {
  const date = new Date(dateStr);
  return date.toLocaleString();
};
</script>

<style scoped>
.trash-container {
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
  border-left: 4px solid #999;
}

.info-box p {
  color: #666;
  margin: 5px 0;
}

.trash-list {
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

.post-count {
  padding: 10px 15px;
  background: #f5f5f5;
  border-radius: 6px;
  margin-bottom: 15px;
  color: #666;
}

.trash-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 15px;
  border: 1px solid #eee;
  border-radius: 6px;
  margin-bottom: 10px;
}

.trash-info {
  flex: 1;
}

.trash-title {
  font-weight: 500;
  color: #333;
  margin-bottom: 8px;
}

.trash-meta {
  font-size: 13px;
  color: #999;
  display: flex;
  gap: 15px;
}

.trash-actions {
  display: flex;
  gap: 10px;
}

.restore-btn {
  padding: 8px 16px;
  background: #52c41a;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.delete-btn {
  padding: 8px 16px;
  background: #ff6b6b;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}
</style>