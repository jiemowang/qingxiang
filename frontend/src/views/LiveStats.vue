<template>
  <div class="live-stats-container">
    <div class="page-header">
      <div class="header-left">
        <button class="btn-nav" @click="goHome">← 主页</button>
        <h1>直播统计</h1>
      </div>
      <button class="btn-nav" @click="goBack">返回直播</button>
    </div>

    <div v-if="loading" class="loading-state">
      <span class="spinner"></span>
    </div>

    <div v-else-if="stats" class="stats-content">
      <!-- 基本信息 -->
      <div class="stats-card info-card">
        <h2>直播信息</h2>
        <div class="info-grid">
          <div class="info-item">
            <span class="label">直播ID</span>
            <span class="value">{{ stats.live_id }}</span>
          </div>
          <div class="info-item">
            <span class="label">当前状态</span>
            <span class="value status-badge" :class="stats.status">{{ getStatusText(stats.status) }}</span>
          </div>
        </div>
      </div>

      <!-- 观看统计 -->
      <div class="stats-card viewer-card">
        <h2>观看统计</h2>
        <div class="stats-grid">
          <div class="stat-item">
            <span class="stat-value">{{ stats.current_viewers }}</span>
            <span class="stat-label">当前观看人数</span>
          </div>
          <div class="stat-item">
            <span class="stat-value">{{ stats.peak_viewers }}</span>
            <span class="stat-label">峰值观看人数</span>
          </div>
          <div class="stat-item">
            <span class="stat-value">{{ stats.total_viewers }}</span>
            <span class="stat-label">累计观看人数</span>
          </div>
          <div class="stat-item">
            <span class="stat-value">{{ stats.reservation_count }}</span>
            <span class="stat-label">预约人数</span>
          </div>
        </div>
      </div>

      <!-- 时长统计 -->
      <div class="stats-card duration-card">
        <h2>时长统计</h2>
        <div class="stats-grid">
          <div class="stat-item">
            <span class="stat-value">{{ formatDuration(stats.avg_duration) }}</span>
            <span class="stat-label">平均观看时长</span>
          </div>
        </div>
      </div>
    </div>

    <div v-else-if="error" class="error-state">
      <p>{{ error }}</p>
      <button class="btn-primary" @click="goBack">返回</button>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { liveApi } from '../api';

const router = useRouter();
const route = useRoute();

const liveId = parseInt(route.params.id);
const stats = ref(null);
const loading = ref(true);
const error = ref('');

const getStatusText = (status) => {
  const map = {
    pending: '待开始',
    ongoing: '进行中',
    ended: '已结束'
  };
  return map[status] || status;
};

const formatDuration = (seconds) => {
  if (!seconds || seconds === 0) return '0秒';
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  if (hours > 0) {
    return `${hours}小时${minutes}分钟`;
  } else if (minutes > 0) {
    return `${minutes}分钟${secs}秒`;
  } else {
    return `${secs}秒`;
  }
};

const loadStats = async () => {
  loading.value = true;
  error.value = '';
  try {
    const res = await liveApi.getStats(liveId);
    stats.value = res.data;
  } catch (err) {
    console.error('加载统计失败:', err);
    error.value = err.response?.data?.error || '加载统计失败';
  } finally {
    loading.value = false;
  }
};

const goBack = () => {
  router.push(`/lives/${liveId}`);
};

const goHome = () => {
  router.push('/');
};

onMounted(() => {
  loadStats();
});
</script>

<style scoped>
.live-stats-container {
  max-width: 800px;
  margin: 0 auto;
  padding: 20px;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 30px;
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

.btn-nav {
  padding: 8px 16px;
  background: white;
  border: 1px solid #d9d9d9;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  color: #333;
}

.btn-nav:hover {
  border-color: #1890ff;
  color: #1890ff;
}

.loading-state {
  display: flex;
  justify-content: center;
  padding: 100px;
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

.stats-content {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.stats-card {
  background: white;
  padding: 20px;
  border-radius: 8px;
  border: 1px solid #e8e8e8;
}

.stats-card h2 {
  font-size: 18px;
  color: #333;
  margin: 0 0 20px 0;
  padding-bottom: 10px;
  border-bottom: 1px solid #e8e8e8;
}

.info-grid {
  display: flex;
  gap: 30px;
}

.info-item {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.info-item .label {
  font-size: 12px;
  color: #999;
}

.info-item .value {
  font-size: 16px;
  color: #333;
}

.status-badge {
  padding: 4px 12px;
  border-radius: 4px;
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

.stats-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 20px;
}

.stat-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 15px;
  background: #fafafa;
  border-radius: 4px;
}

.stat-value {
  font-size: 32px;
  color: #1890ff;
  font-weight: 600;
}

.stat-label {
  font-size: 14px;
  color: #666;
  margin-top: 8px;
}

.duration-card .stats-grid {
  grid-template-columns: repeat(1, 1fr);
}

.error-state {
  text-align: center;
  padding: 50px;
  background: white;
  border-radius: 8px;
}

.error-state p {
  font-size: 16px;
  color: #f5222d;
  margin-bottom: 20px;
}

.btn-primary {
  padding: 10px 20px;
  background: #1890ff;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}
</style>