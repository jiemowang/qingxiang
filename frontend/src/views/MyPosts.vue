<template>
  <div class="my-posts-container">
    <!-- 头部导航 -->
    <header class="header">
      <router-link to="/" class="back-link">← 返回首页</router-link>
      <span class="title">我的帖子</span>
      <div class="user-info">
        <span>{{ user?.nickname }}</span>
      </div>
    </header>

    <!-- 帖子列表 -->
    <div class="post-list">
      <div v-if="loading" class="loading">加载中...</div>

      <div v-else-if="posts.length === 0" class="empty">
        <p>你还没有发表过帖子</p>
        <router-link to="/new-post" class="new-post-btn">去发帖</router-link>
      </div>

      <div
        v-else
        v-for="post in posts"
        :key="post.id"
        class="post-item"
      >
        <div class="post-info" @click="goToPost(post.id)">
          <div class="post-title">
            <span v-if="post.is_top" class="top-tag">置顶</span>
            <span v-if="post.is_featured" class="featured-tag">精华</span>
            {{ post.title }}
          </div>
          <div class="post-meta">
            <span>{{ post.category_name }}</span>
            <span>{{ formatDate(post.created_at) }}</span>
          </div>
          <div class="post-stats">
            <span>浏览 {{ post.view_count }}</span>
            <span>评论 {{ post.comment_count }}</span>
            <span>点赞 {{ post.like_count }}</span>
          </div>
        </div>
        <div class="post-actions">
          <router-link :to="`/edit-post/${post.id}`" class="edit-btn">编辑</router-link>
          <button @click="deletePost(post.id)" class="delete-btn">删除</button>
        </div>
      </div>

      <!-- 分页 -->
      <div v-if="total > limit" class="pagination">
        <button :disabled="page === 1" @click="page--">上一页</button>
        <span>第 {{ page }} 页 / 共 {{ Math.ceil(total / limit) }} 页</span>
        <button :disabled="page * limit >= total" @click="page++">下一页</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, watch, computed } from 'vue';
import { useRouter } from 'vue-router';
import { postApi } from '../api';
import { userStore } from '../stores/user';

const router = useRouter();
const user = computed(() => userStore.state.user);

const posts = ref([]);
const loading = ref(true);
const page = ref(1);
const limit = ref(10);
const total = ref(0);

onMounted(async () => {
  if (user.value) {
    await loadPosts();
  }
});

watch(page, () => {
  loadPosts();
});

const loadPosts = async () => {
  loading.value = true;
  try {
    const res = await postApi.getByUser(user.value.id, { page: page.value, limit: limit.value });
    posts.value = res.data.posts;
    total.value = res.data.total;
  } catch (e) {
    console.error(e);
  }
  loading.value = false;
};

const goToPost = (id) => {
  router.push(`/post/${id}`);
};

const deletePost = async (id) => {
  if (!confirm('确定删除这篇帖子？')) return;
  try {
    await postApi.delete(id);
    await loadPosts();
  } catch (e) {
    console.error(e);
  }
};

const formatDate = (dateStr) => {
  const date = new Date(dateStr);
  return date.toLocaleDateString() + ' ' + date.toLocaleTimeString().slice(0, 5);
};
</script>

<style scoped>
.my-posts-container {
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

.back-link {
  color: #667eea;
  text-decoration: none;
  font-weight: 500;
}

.title {
  font-size: 18px;
  font-weight: bold;
  color: #333;
}

.user-info span {
  color: #333;
}

.post-list {
  margin: 20px;
}

.loading, .empty {
  text-align: center;
  padding: 40px;
  color: #666;
  background: white;
  border-radius: 8px;
}

.empty p {
  margin-bottom: 15px;
}

.new-post-btn {
  padding: 10px 20px;
  background: #667eea;
  color: white;
  border-radius: 6px;
  text-decoration: none;
}

.post-item {
  background: white;
  padding: 15px;
  border-radius: 8px;
  margin-bottom: 10px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.post-info {
  cursor: pointer;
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

.post-actions {
  display: flex;
  gap: 10px;
}

.edit-btn {
  padding: 6px 12px;
  background: #667eea;
  color: white;
  border-radius: 4px;
  text-decoration: none;
  font-size: 14px;
}

.delete-btn {
  padding: 6px 12px;
  background: #ff6b6b;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
}

.pagination {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 15px;
  padding: 20px;
  background: white;
  border-radius: 8px;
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

.pagination span {
  color: #666;
}

/* 移动端适配 */
@media (max-width: 768px) {
  .header {
    height: 50px;
    padding: 0 10px;
  }

  .back-link {
    font-size: 14px;
  }

  .title {
    font-size: 16px;
  }

  .post-list {
    margin: 10px;
  }

  .post-item {
    flex-wrap: wrap;
    gap: 10px;
    padding: 12px;
  }

  .post-info {
    width: 100%;
  }

  .post-title {
    font-size: 15px;
  }

  .post-meta {
    font-size: 12px;
    flex-wrap: wrap;
    gap: 8px;
  }

  .post-stats {
    font-size: 11px;
    flex-wrap: wrap;
  }

  .post-actions {
    width: 100%;
    justify-content: flex-start;
  }

  .pagination {
    flex-wrap: wrap;
    gap: 10px;
    padding: 15px;
  }
}
</style>