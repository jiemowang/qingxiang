<template>
  <div class="broadcast-container">
    <!-- 头部导航 -->
    <header class="header">
      <router-link to="/" class="back-link">← 返回首页</router-link>
      <h1>发布公告</h1>
    </header>

    <!-- 发布表单 -->
    <div class="form-box">
      <div class="form-group">
        <label>公告标题</label>
        <input
          v-model="title"
          placeholder="请输入公告标题"
          maxlength="50"
        />
      </div>

      <div class="form-group">
        <label>公告内容</label>
        <textarea
          v-model="content"
          placeholder="请输入公告内容"
          rows="6"
          maxlength="500"
        ></textarea>
        <span class="char-count">{{ content.length }}/500</span>
      </div>

      <div class="form-actions">
        <button @click="submitBroadcast" :disabled="!canSubmit" class="submit-btn">
          发布全员公告
        </button>
        <router-link to="/" class="cancel-btn">取消</router-link>
      </div>

      <div v-if="successMessage" class="success-msg">
        {{ successMessage }}
      </div>
    </div>

    <!-- 历史公告 -->
    <div class="history-box">
      <h2>历史公告</h2>
      <div v-if="loading" class="loading">加载中...</div>
      <div v-else-if="history.length === 0" class="empty">暂无历史公告</div>
      <div v-else class="history-list">
        <div v-for="item in history" :key="item.created_at" class="history-item">
          <div class="history-title">{{ item.title }}</div>
          <div class="history-content">{{ item.content }}</div>
          <div class="history-meta">
            <span>发布人：{{ item.author_name }}</span>
            <span>{{ formatDate(item.created_at) }}</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { notificationApi } from '../api';
import { userStore } from '../stores/user';

const title = ref('');
const content = ref('');
const successMessage = ref('');
const history = ref([]);
const loading = ref(true);

const canSubmit = computed(() => {
  return title.value.trim() && content.value.trim();
});

onMounted(async () => {
  await loadHistory();
});

const loadHistory = async () => {
  loading.value = true;
  try {
    const res = await notificationApi.getBroadcastHistory();
    history.value = res.data.data || [];
  } catch (e) {
    console.error(e);
  }
  loading.value = false;
};

const submitBroadcast = async () => {
  try {
    const res = await notificationApi.broadcast({
      title: title.value.trim(),
      content: content.value.trim()
    });
    if (res.data.success) {
      successMessage.value = `公告已发布，共有 ${res.data.recipients} 人收到`;
      title.value = '';
      content.value = '';
      await loadHistory();
      // 3秒后清除提示
      setTimeout(() => {
        successMessage.value = '';
      }, 3000);
    }
  } catch (e) {
    console.error(e);
    alert('发布失败，请检查权限');
  }
};

const formatDate = (dateStr) => {
  const date = new Date(dateStr);
  return date.toLocaleString('zh-CN');
};
</script>

<style scoped>
.broadcast-container {
  min-height: 100vh;
  background: #f5f5f5;
}

.header {
  background: white;
  padding: 0 20px;
  height: 60px;
  display: flex;
  align-items: center;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.header h1 {
  font-size: 18px;
  color: #333;
  margin-left: 20px;
}

.back-link {
  color: #667eea;
  text-decoration: none;
  font-weight: 500;
}

.form-box, .history-box {
  background: white;
  margin: 20px;
  padding: 20px;
  border-radius: 8px;
}

.form-box h1, .history-box h2 {
  margin-bottom: 20px;
  color: #333;
}

.form-group {
  margin-bottom: 20px;
}

.form-group label {
  display: block;
  margin-bottom: 8px;
  color: #333;
  font-weight: 500;
}

.form-group input,
.form-group textarea {
  width: 100%;
  padding: 10px;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  outline: none;
  font-size: 14px;
}

.form-group input:focus,
.form-group textarea:focus {
  border-color: #667eea;
}

.char-count {
  display: block;
  text-align: right;
  color: #999;
  font-size: 12px;
  margin-top: 5px;
}

.form-actions {
  display: flex;
  gap: 15px;
}

.submit-btn {
  padding: 10px 20px;
  background: #667eea;
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-weight: 500;
}

.submit-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.cancel-btn {
  padding: 10px 20px;
  background: #f0f0f0;
  color: #666;
  border-radius: 6px;
  text-decoration: none;
}

.success-msg {
  margin-top: 15px;
  padding: 10px;
  background: #e8f5e9;
  color: #2e7d32;
  border-radius: 4px;
}

.loading, .empty {
  text-align: center;
  padding: 20px;
  color: #666;
}

.history-list {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.history-item {
  padding: 15px;
  background: #f5f5f5;
  border-radius: 6px;
}

.history-title {
  font-weight: 500;
  color: #333;
  margin-bottom: 8px;
}

.history-content {
  color: #666;
  font-size: 14px;
  line-height: 1.5;
}

.history-meta {
  margin-top: 10px;
  font-size: 12px;
  color: #999;
  display: flex;
  gap: 15px;
}
</style>