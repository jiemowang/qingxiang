<template>
  <div class="reports-container">
    <header class="header">
      <router-link to="/" class="back-link">返回首页</router-link>
      <h1>举报管理</h1>
      <div class="user-info">
        <span>{{ user?.nickname }}</span>
      </div>
    </header>

    <div class="filters">
      <select v-model="filterStatus">
        <option value="">全部状态</option>
        <option value="pending">待处理</option>
        <option value="resolved">已处理</option>
      </select>
      <select v-model="filterReason">
        <option value="">全部原因</option>
        <option value="spam">广告/垃圾</option>
        <option value="abuse">辱骂/攻击</option>
        <option value="adult">色情/低俗</option>
        <option value="political">政治敏感</option>
        <option value="other">其他</option>
      </select>
    </div>

    <div class="stats-row">
      <div class="stat-item">
        <span class="label">待处理</span>
        <span class="number pending">{{ stats.pending }}</span>
      </div>
      <div class="stat-item">
        <span class="label">已处理</span>
        <span class="number resolved">{{ stats.resolved }}</span>
      </div>
      <div class="stat-item">
        <span class="label">总计</span>
        <span class="number">{{ stats.total }}</span>
      </div>
    </div>

    <div class="reports-list">
      <div v-if="loading" class="loading">加载中...</div>
      <div v-else-if="reports.length === 0" class="empty">暂无举报</div>
      <div v-else v-for="report in reports" :key="report.id" class="report-item">
        <div class="report-info">
          <div class="target-info">
            <span class="type">{{ report.target_type === 'post' ? '帖子' : '评论' }}</span>
            <span class="title">{{ report.target_title }}</span>
            <router-link
              :to="report.target_type === 'post' ? `/post/${report.target_id}` : `/post/${report.post_id}?comment=${report.target_id}`"
              class="view-link"
              target="_blank"
            >{{ report.target_type === 'post' ? '查看帖子' : '查看评论' }}</router-link>
          </div>
          <div v-if="report.target_type === 'comment' && report.target_content_preview" class="content-preview">
            评论内容: {{ report.target_content_preview.substring(0, 100) }}{{ report.target_content_preview.length > 100 ? '...' : '' }}
          </div>
          <div class="author-info">
            <span class="label">被举报人:</span>
            <span class="author-name">
              {{ report.target_is_anonymous ? '匿名用户' : report.target_author_name || '未知' }}
            </span>
          </div>
          <div class="report-meta">
            <span class="reason">{{ reasonText(report.reason) }}</span>
            <span class="status" :class="report.status">{{ statusText(report.status) }}</span>
          </div>
          <p class="notes" v-if="report.notes">备注: {{ report.notes }}</p>
          <p class="meta">
            <span>举报人: {{ report.reporter_name }}</span>
            <span>{{ formatDate(report.created_at) }}</span>
          </p>
        </div>
        <div v-if="report.status === 'pending'" class="actions">
          <button @click="processReport(report.id, 'deleted')" class="delete-btn">删除内容</button>
          <button @click="processReport(report.id, 'ignored')" class="ignore-btn">忽略</button>
          <button @click="processReport(report.id, 'banned')" class="ban-btn">封禁用户</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue';
import { reportApi } from '../api';
import { userStore } from '../stores/user';

const user = userStore.state.user;

const loading = ref(false);
const reports = ref([]);
const stats = ref({ total: 0, pending: 0, resolved: 0, dismissed: 0 });

const filterStatus = ref('');
const filterReason = ref('');

onMounted(async () => {
  await loadReports();
  await loadStats();
});

watch([filterStatus, filterReason], () => {
  loadReports();
});

const loadReports = async () => {
  loading.value = true;
  try {
    const res = await reportApi.getList({
      status: filterStatus.value,
      reason: filterReason.value
    });
    reports.value = res.data.data.reports;
  } catch (e) {
    console.error(e);
  }
  loading.value = false;
};

const loadStats = async () => {
  try {
    const res = await reportApi.getStats();
    stats.value = res.data.data;
  } catch (e) {
    console.error(e);
  }
};

const processReport = async (id, result) => {
  try {
    await reportApi.process(id, { result });
    await loadReports();
    await loadStats();
  } catch (e) {
    console.error(e);
  }
};

const reasonText = (r) => {
  const map = {
    spam: '广告/垃圾',
    abuse: '辱骂/攻击',
    adult: '色情/低俗',
    political: '政治敏感',
    other: '其他'
  };
  return map[r] || r;
};

const statusText = (s) => {
  const map = { pending: '待处理', resolved: '已处理', dismissed: '已忽略' };
  return map[s] || s;
};

const formatDate = (dateStr) => {
  return new Date(dateStr).toLocaleString();
};
</script>

<style scoped>
.reports-container {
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
}

.back-link {
  color: #667eea;
  text-decoration: none;
}

.filters {
  padding: 15px 20px;
  display: flex;
  gap: 10px;
}

.filters select {
  padding: 8px;
  border: 1px solid #e0e0e0;
  border-radius: 4px;
}

.stats-row {
  padding: 15px 20px;
  display: flex;
  gap: 20px;
  background: white;
  margin: 0 20px;
  border-radius: 8px;
}

.stat-item {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.stat-item .label {
  font-size: 12px;
  color: #666;
}

.stat-item .number {
  font-size: 20px;
  font-weight: bold;
}

.stat-item .number.pending {
  color: #ff7a45;
}

.stat-item .number.resolved {
  color: #52c41a;
}

.reports-list {
  padding: 20px;
}

.report-item {
  background: white;
  padding: 15px;
  border-radius: 8px;
  margin-bottom: 10px;
}

.target-info {
  display: flex;
  gap: 10px;
  align-items: center;
  margin-bottom: 10px;
}

.type {
  background: #f0f0f0;
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 12px;
}

.title {
  font-weight: 500;
}

.view-link {
  color: #667eea;
  font-size: 12px;
  text-decoration: none;
}

.view-link:hover {
  text-decoration: underline;
}

.author-info {
  margin-bottom: 8px;
  font-size: 13px;
}

.author-info .label {
  color: #666;
}

.author-info .author-name {
  color: #333;
  font-weight: 500;
}

.content-preview {
  background: #f5f5f5;
  padding: 8px 10px;
  border-radius: 4px;
  font-size: 12px;
  color: #666;
  margin-bottom: 8px;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
}

.report-meta {
  display: flex;
  gap: 10px;
  margin-bottom: 5px;
}

.reason {
  color: #667eea;
  font-size: 12px;
}

.status {
  font-size: 12px;
  padding: 2px 8px;
  border-radius: 4px;
}

.status.pending {
  background: #fff7e6;
  color: #fa8c16;
}

.status.resolved {
  background: #f6ffed;
  color: #52c41a;
}

.notes {
  font-size: 12px;
  color: #666;
  margin: 5px 0;
}

.meta {
  font-size: 12px;
  color: #999;
  display: flex;
  gap: 15px;
}

.actions {
  display: flex;
  gap: 10px;
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px solid #f0f0f0;
}

.actions button {
  padding: 6px 12px;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.delete-btn {
  background: #ff4d4f;
  color: white;
}

.ignore-btn {
  background: #f0f0f0;
}

.ban-btn {
  background: #ff7a45;
  color: white;
}

.loading, .empty {
  text-align: center;
  padding: 40px;
  color: #666;
}
</style>