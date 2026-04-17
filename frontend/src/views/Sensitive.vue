<template>
  <div class="sensitive-container">
    <!-- 头部导航 -->
    <header class="header">
      <router-link to="/" class="back-link">← 返回首页</router-link>
      <h1>敏感词管理</h1>
    </header>

    <!-- 添加敏感词 -->
    <div class="add-section">
      <input
        v-model="newWord"
        placeholder="输入敏感词..."
        @keyup.enter="addWord"
      />
      <button @click="addWord" :disabled="!newWord.trim()">添加</button>
    </div>

    <!-- 待审核帖子 -->
    <div class="pending-section" v-if="pendingPosts.length > 0">
      <h2>待审核帖子 ({{ pendingPosts.length }})</h2>
      <div class="pending-list">
        <div v-for="post in pendingPosts" :key="post.id" class="pending-item">
          <div class="pending-info">
            <div class="pending-title">{{ post.title }}</div>
            <div class="pending-meta">
              <span>作者：{{ post.author_name }}</span>
              <span>提交时间：{{ formatDate(post.created_at) }}</span>
            </div>
          </div>
          <div class="pending-actions">
            <button class="approve-btn" @click="approvePost(post)">通过</button>
            <button class="reject-btn" @click="rejectPost(post)">拒绝</button>
          </div>
        </div>
      </div>
    </div>

    <!-- 敏感词列表 -->
    <div class="words-section">
      <h2>敏感词列表</h2>
      <div v-if="words.length === 0" class="empty">暂无敏感词</div>
      <div v-else class="words-list">
        <div v-for="word in words" :key="word.id" class="word-item">
          <span class="word-text">{{ word.word }}</span>
          <button class="delete-btn" @click="deleteWord(word)">删除</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { sensitiveApi } from '../api';
import { userStore } from '../stores/user';

const router = useRouter();
const words = ref([]);
const pendingPosts = ref([]);
const newWord = ref('');

onMounted(async () => {
  if (!userStore.isAdmin()) {
    router.push('/');
    return;
  }

  await loadData();
});

const loadData = async () => {
  try {
    const [wordsRes, pendingRes] = await Promise.all([
      sensitiveApi.getAll(),
      sensitiveApi.getPending()
    ]);
    words.value = wordsRes.data;
    pendingPosts.value = pendingRes.data;
  } catch (e) {
    console.error(e);
  }
};

const addWord = async () => {
  if (!newWord.value.trim()) return;

  try {
    await sensitiveApi.add(newWord.value.trim());
    words.value.unshift({ word: newWord.value.trim(), id: Date.now() });
    newWord.value = '';
    await loadData();
  } catch (e) {
    console.error(e);
    alert(e.response?.data?.error || '添加失败');
  }
};

const deleteWord = async (word) => {
  if (!confirm(`确定删除敏感词 "${word.word}"？`)) return;

  try {
    await sensitiveApi.delete(word.id);
    words.value = words.value.filter(w => w.id !== word.id);
  } catch (e) {
    console.error(e);
  }
};

const approvePost = async (post) => {
  if (!confirm(`确定通过帖子 "${post.title}"？`)) return;

  try {
    await sensitiveApi.approve(post.id);
    pendingPosts.value = pendingPosts.value.filter(p => p.id !== post.id);
  } catch (e) {
    console.error(e);
  }
};

const rejectPost = async (post) => {
  if (!confirm(`确定拒绝帖子 "${post.title}"？`)) return;

  try {
    await sensitiveApi.reject(post.id);
    pendingPosts.value = pendingPosts.value.filter(p => p.id !== post.id);
  } catch (e) {
    console.error(e);
  }
};

const formatDate = (dateStr) => {
  const date = new Date(dateStr);
  return date.toLocaleString();
};
</script>

<style scoped>
.sensitive-container {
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

.add-section {
  background: white;
  margin: 20px;
  padding: 15px;
  border-radius: 8px;
  display: flex;
  gap: 10px;
}

.add-section input {
  flex: 1;
  padding: 10px;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  outline: none;
}

.add-section input:focus {
  border-color: #667eea;
}

.add-section button {
  padding: 10px 20px;
  background: #667eea;
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
}

.add-section button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.pending-section {
  background: white;
  margin: 20px;
  padding: 20px;
  border-radius: 8px;
}

.pending-section h2 {
  margin-bottom: 15px;
  color: #ff6b6b;
}

.pending-item {
  display: flex;
  justify-content: space-between;
  padding: 15px;
  border: 1px solid #ffcdd2;
  border-radius: 6px;
  margin-bottom: 10px;
}

.pending-info {
  flex: 1;
}

.pending-title {
  font-weight: 500;
  color: #333;
  margin-bottom: 8px;
}

.pending-meta {
  font-size: 13px;
  color: #999;
  display: flex;
  gap: 15px;
}

.pending-actions {
  display: flex;
  gap: 10px;
}

.approve-btn {
  padding: 8px 16px;
  background: #52c41a;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.reject-btn {
  padding: 8px 16px;
  background: #ff6b6b;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.words-section {
  background: white;
  margin: 20px;
  padding: 20px;
  border-radius: 8px;
}

.words-section h2 {
  margin-bottom: 15px;
  color: #333;
}

.empty {
  text-align: center;
  padding: 20px;
  color: #999;
}

.words-list {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.word-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 15px;
  background: #f5f5f5;
  border-radius: 6px;
}

.word-text {
  color: #333;
}

.delete-btn {
  padding: 4px 8px;
  background: #ff6b6b;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
}
</style>