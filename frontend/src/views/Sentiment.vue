<template>
  <div class="sentiment-container">
    <header class="header">
      <router-link to="/" class="back-link">返回首页</router-link>
      <h1>舆情监控</h1>
      <div class="user-info">
        <span>{{ user?.nickname }}</span>
      </div>
    </header>

    <div class="tabs">
      <button :class="{ active: activeTab === 'posts' }" @click="activeTab = 'posts'">舆情帖子</button>
      <button :class="{ active: activeTab === 'keywords' }" @click="activeTab = 'keywords'">关键词管理</button>
      <button :class="{ active: activeTab === 'thresholds' }" @click="activeTab = 'thresholds'">阈值预警</button>
      <button :class="{ active: activeTab === 'stats' }" @click="activeTab = 'stats'">统计</button>
    </div>

    <!-- 舆情帖子列表 -->
    <div v-if="activeTab === 'posts'" class="posts-tab">
      <div class="filters">
        <select v-model="filterStatus">
          <option value="">全部状态</option>
          <option value="pending">待处理</option>
          <option value="confirmed">已确认</option>
          <option value="dismissed">已忽略</option>
          <option value="resolved">已解决</option>
        </select>
        <select v-model="filterSeverity">
          <option value="">全部严重程度</option>
          <option value="critical">严重</option>
          <option value="high">高</option>
          <option value="medium">中</option>
          <option value="low">低</option>
        </select>
      </div>

      <div class="posts-list">
        <div v-if="loading" class="loading">加载中...</div>
        <div v-else-if="posts.length === 0" class="empty">暂无舆情帖子</div>
        <div v-else v-for="post in posts" :key="post.id" class="post-item" @click="showPostDetail(post)">
          <div class="severity-badge" :class="post.severity">
            {{ severityText(post.severity) }}
          </div>
          <div class="post-info">
            <h3>{{ post.title }}</h3>
            <p class="matched-keywords">关键词: {{ post.matched_keywords }}</p>
            <p class="meta">
              <span>作者: {{ post.author_name }}</span>
              <span>热度: {{ post.heat_score }}</span>
              <span>状态: {{ statusText(post.status) }}</span>
            </p>
            <p class="time">{{ formatDate(post.created_at) }}</p>
          </div>
        </div>
      </div>
    </div>

    <!-- 关键词管理 -->
    <div v-if="activeTab === 'keywords'" class="keywords-tab">
      <div class="add-keyword">
        <input v-model="newKeyword" placeholder="关键词" />
        <select v-model="newCategory">
          <option value="hr">人力资源</option>
          <option value="complaint">投诉</option>
          <option value="labor">劳动纠纷</option>
          <option value="other">其他</option>
        </select>
        <select v-model="newSeverity">
          <option value="low">低</option>
          <option value="medium">中</option>
          <option value="high">高</option>
          <option value="critical">严重</option>
        </select>
        <input v-model="newPattern" placeholder="正则表达式（可选）" />
        <button @click="addKeyword">添加</button>
      </div>

      <div class="keywords-list">
        <div v-for="kw in keywords" :key="kw.id" class="keyword-item">
          <div class="keyword-info">
            <span class="keyword">{{ kw.keyword }}</span>
            <span class="category">{{ categoryText(kw.category) }}</span>
            <span class="severity" :class="kw.severity">{{ severityText(kw.severity) }}</span>
          </div>
          <div class="keyword-actions">
            <button @click="toggleKeyword(kw)">{{ kw.is_enabled ? '禁用' : '启用' }}</button>
            <button @click="deleteKeyword(kw.id)" class="delete">删除</button>
          </div>
        </div>
      </div>
    </div>

    <!-- 阈值预警配置 -->
    <div v-if="activeTab === 'thresholds'" class="thresholds-tab">
      <div class="thresholds-list">
        <div v-for="t in thresholds" :key="t.id" class="threshold-item">
          <div class="threshold-info">
            <span class="threshold-type">{{ thresholdTypeText(t.type) }}</span>
            <span class="threshold-desc">超过阈值时自动预警通知管理员</span>
          </div>
          <div class="threshold-config">
            <label>阈值：</label>
            <input type="number" v-model.number="t.threshold" @change="updateThreshold(t)" min="1" />
            <label>
              <input type="checkbox" v-model="t.is_enabled" @change="updateThreshold(t)" />
              启用预警
            </label>
            <label>
              <input type="checkbox" v-model="t.notify_admin" @change="updateThreshold(t)" />
              通知管理员
            </label>
          </div>
        </div>
      </div>
      <div class="threshold-note">
        <p>说明：当舆情帖子的浏览数、评论数或点赞数达到设定阈值时，系统会自动发送预警通知给所有管理员。</p>
      </div>
    </div>

    <!-- 统计 -->
    <div v-if="activeTab === 'stats'" class="stats-tab">
      <div class="stat-card">
        <h3>舆情总量</h3>
        <p class="number">{{ stats.total_count }}</p>
      </div>
      <div class="stat-row">
        <div class="stat-card">
          <h3>待处理</h3>
          <p class="number">{{ getStatusCount('pending') }}</p>
        </div>
        <div class="stat-card">
          <h3>已确认</h3>
          <p class="number">{{ getStatusCount('confirmed') }}</p>
        </div>
        <div class="stat-card">
          <h3>已忽略</h3>
          <p class="number">{{ getStatusCount('dismissed') }}</p>
        </div>
        <div class="stat-card">
          <h3>已解决</h3>
          <p class="number">{{ getStatusCount('resolved') }}</p>
        </div>
      </div>
    </div>

    <!-- 详情弹窗 -->
    <div v-if="selectedPost" class="modal">
      <div class="modal-content">
        <h2>{{ selectedPost.title }}</h2>
        <p class="content">{{ selectedPost.content }}</p>
        <div class="detail-info">
          <p><strong>匹配关键词:</strong> {{ selectedPost.matched_keywords }}</p>
          <p><strong>严重程度:</strong> {{ severityText(selectedPost.severity) }}</p>
          <p><strong>热度分数:</strong> {{ selectedPost.heat_score }}</p>
          <p><strong>状态:</strong> {{ statusText(selectedPost.status) }}</p>
          <p v-if="selectedPost.reviewed_at">
            <strong>处理时间:</strong> {{ formatDate(selectedPost.reviewed_at) }}
          </p>
          <p v-if="selectedPost.review_notes">
            <strong>处理备注:</strong> {{ selectedPost.review_notes }}
          </p>
        </div>
        <div class="view-post-link">
          <router-link :to="`/post/${selectedPost.post_id}`" target="_blank">查看原帖子 →</router-link>
        </div>
        <div class="actions">
          <button @click="processPost('confirmed')" class="confirm">确认舆情</button>
          <button @click="processPost('dismissed')" class="dismiss">忽略</button>
          <button @click="processPost('resolved')" class="resolve">已解决</button>
          <button @click="deleteThePost" class="delete-post">删除帖子</button>
          <button @click="selectedPost = null">关闭</button>
        </div>
        <div class="notes-section">
          <label>处理备注：</label>
          <textarea v-model="processNotes" placeholder="填写处理说明，如：已联系当事人、问题已解决等"></textarea>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue';
import { sentimentApi } from '../api';
import { userStore } from '../stores/user';

const user = computed(() => userStore.state.user);
const activeTab = ref('posts');
const loading = ref(false);

const posts = ref([]);
const keywords = ref([]);
const thresholds = ref([]);
const stats = ref({});

const filterStatus = ref('');
const filterSeverity = ref('');
const selectedPost = ref(null);

const newKeyword = ref('');
const newCategory = ref('hr');
const newSeverity = ref('medium');
const newPattern = ref('');
const processNotes = ref('');

onMounted(async () => {
  await loadPosts();
  await loadKeywords();
  await loadThresholds();
  await loadStats();
});

const loadPosts = async () => {
  loading.value = true;
  try {
    const res = await sentimentApi.getPosts({ status: filterStatus.value, severity: filterSeverity.value });
    posts.value = res.data.data.posts;
  } catch (e) {
    console.error(e);
  }
  loading.value = false;
};

const loadKeywords = async () => {
  try {
    const res = await sentimentApi.getKeywords();
    keywords.value = res.data.data.keywords;
  } catch (e) {
    console.error(e);
  }
};

const loadStats = async () => {
  try {
    const res = await sentimentApi.getStats();
    stats.value = res.data.data;
  } catch (e) {
    console.error(e);
  }
};

const loadThresholds = async () => {
  try {
    const res = await sentimentApi.getThresholds();
    thresholds.value = res.data.data.thresholds;
  } catch (e) {
    console.error(e);
  }
};

const updateThreshold = async (t) => {
  try {
    await sentimentApi.updateThreshold(t.type, {
      threshold: t.threshold,
      is_enabled: t.is_enabled ? 1 : 0,
      notify_admin: t.notify_admin ? 1 : 0
    });
  } catch (e) {
    console.error(e);
  }
};

const showPostDetail = async (post) => {
  try {
    const res = await sentimentApi.getPostDetail(post.id);
    selectedPost.value = res.data.data;
  } catch (e) {
    console.error(e);
  }
};

const processPost = async (action) => {
  try {
    await sentimentApi.processPost(selectedPost.value.id, {
      action,
      notes: processNotes.value
    });
    processNotes.value = '';
    selectedPost.value = null;
    await loadPosts();
    await loadStats();
  } catch (e) {
    console.error(e);
  }
};

const deleteThePost = async () => {
  if (!confirm('确定删除这篇帖子？删除后帖子将进入回收站。')) return;
  try {
    // 先标记为已解决
    await sentimentApi.processPost(selectedPost.value.id, {
      action: 'resolved',
      notes: processNotes.value || '舆情帖子已删除'
    });
    // 再删除帖子
    await sentimentApi.deletePost(selectedPost.value.post_id);
    processNotes.value = '';
    selectedPost.value = null;
    await loadPosts();
    await loadStats();
  } catch (e) {
    console.error(e);
  }
};

const addKeyword = async () => {
  if (!newKeyword.value) return;
  try {
    await sentimentApi.createKeyword({
      keyword: newKeyword.value,
      category: newCategory.value,
      severity: newSeverity.value,
      pattern: newPattern.value
    });
    newKeyword.value = '';
    newPattern.value = '';
    await loadKeywords();
  } catch (e) {
    console.error(e);
  }
};

const toggleKeyword = async (kw) => {
  try {
    await sentimentApi.updateKeyword(kw.id, { is_enabled: kw.is_enabled ? 0 : 1 });
    await loadKeywords();
  } catch (e) {
    console.error(e);
  }
};

const deleteKeyword = async (id) => {
  try {
    await sentimentApi.deleteKeyword(id);
    await loadKeywords();
  } catch (e) {
    console.error(e);
  }
};

const severityText = (s) => {
  const map = { critical: '严重', high: '高', medium: '中', low: '低' };
  return map[s] || s;
};

const statusText = (s) => {
  const map = { pending: '待处理', confirmed: '已确认', dismissed: '已忽略', resolved: '已解决' };
  return map[s] || s;
};

const categoryText = (c) => {
  const map = { hr: '人力资源', complaint: '投诉', labor: '劳动纠纷', other: '其他' };
  return map[c] || c;
};

const thresholdTypeText = (t) => {
  const map = { view_count: '浏览数阈值', comment_count: '评论数阈值', like_count: '点赞数阈值' };
  return map[t] || t;
};

const getStatusCount = (status) => {
  return stats.value.by_status?.find(s => s.status === status)?.count || 0;
};

const formatDate = (dateStr) => {
  const date = new Date(dateStr);
  return date.toLocaleString();
};
</script>

<style scoped>
.sentiment-container {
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

.tabs {
  background: white;
  padding: 10px 20px;
  display: flex;
  gap: 10px;
}

.tabs button {
  padding: 8px 16px;
  border: none;
  background: #f0f0f0;
  border-radius: 4px;
  cursor: pointer;
}

.tabs button.active {
  background: #667eea;
  color: white;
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

.posts-list, .keywords-list {
  padding: 20px;
}

.post-item, .keyword-item {
  background: white;
  padding: 15px;
  border-radius: 8px;
  margin-bottom: 10px;
  display: flex;
  gap: 15px;
  cursor: pointer;
}

.severity-badge {
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 12px;
  font-weight: bold;
}

.severity-badge.critical { background: #ff4d4f; color: white; }
.severity-badge.high { background: #ff7a45; color: white; }
.severity-badge.medium { background: #faad14; }
.severity-badge.low { background: #52c41a; color: white; }

.post-info h3 {
  margin: 0 0 5px;
  font-size: 14px;
}

.matched-keywords {
  color: #667eea;
  font-size: 12px;
}

.meta {
  display: flex;
  gap: 15px;
  font-size: 12px;
  color: #666;
}

.time {
  font-size: 12px;
  color: #999;
}

.add-keyword {
  padding: 20px;
  background: white;
  display: flex;
  gap: 10px;
}

.add-keyword input, .add-keyword select {
  padding: 8px;
  border: 1px solid #e0e0e0;
  border-radius: 4px;
}

.add-keyword button {
  padding: 8px 16px;
  background: #667eea;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.keyword-info {
  display: flex;
  gap: 10px;
}

.keyword {
  font-weight: bold;
}

.category, .severity {
  font-size: 12px;
  padding: 2px 6px;
  border-radius: 4px;
  background: #f0f0f0;
}

.keyword-actions {
  display: flex;
  gap: 5px;
}

.keyword-actions button {
  padding: 4px 8px;
  border: 1px solid #e0e0e0;
  border-radius: 4px;
  cursor: pointer;
}

.keyword-actions button.delete {
  color: #ff4d4f;
}

.thresholds-tab {
  padding: 20px;
}

.thresholds-list {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.threshold-item {
  background: white;
  padding: 15px;
  border-radius: 8px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.threshold-info {
  display: flex;
  flex-direction: column;
}

.threshold-type {
  font-weight: 500;
  color: #333;
}

.threshold-desc {
  font-size: 12px;
  color: #999;
}

.threshold-config {
  display: flex;
  align-items: center;
  gap: 15px;
}

.threshold-config input[type="number"] {
  width: 80px;
  padding: 8px;
  border: 1px solid #e0e0e0;
  border-radius: 4px;
}

.threshold-config label {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 14px;
}

.threshold-note {
  margin-top: 20px;
  padding: 15px;
  background: #f5f5f5;
  border-radius: 8px;
}

.threshold-note p {
  margin: 0;
  font-size: 13px;
  color: #666;
}

.stats-tab {
  padding: 20px;
}

.stat-row {
  display: flex;
  gap: 10px;
}

.stat-card {
  background: white;
  padding: 20px;
  border-radius: 8px;
  flex: 1;
}

.stat-card h3 {
  margin: 0;
  font-size: 14px;
  color: #666;
}

.stat-card .number {
  font-size: 24px;
  font-weight: bold;
  color: #333;
  margin: 10px 0 0;
}

.modal {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
}

.modal-content {
  background: white;
  padding: 30px;
  border-radius: 12px;
  max-width: 600px;
  max-height: 80vh;
  overflow: auto;
}

.modal-content h2 {
  margin: 0 0 15px;
}

.content {
  background: #f5f5f5;
  padding: 15px;
  border-radius: 8px;
  margin-bottom: 15px;
}

.detail-info p {
  margin: 5px 0;
}

.actions {
  display: flex;
  gap: 10px;
  margin-top: 20px;
}

.actions button {
  padding: 8px 16px;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.actions .confirm { background: #ff7a45; color: white; }
.actions .dismiss { background: #f0f0f0; }
.actions .resolve { background: #52c41a; color: white; }
.actions .delete-post { background: #ff4d4f; color: white; }

.notes-section {
  margin-top: 15px;
}

.notes-section label {
  display: block;
  margin-bottom: 5px;
  font-weight: 500;
}

.notes-section textarea {
  width: 100%;
  padding: 10px;
  border: 1px solid #e0e0e0;
  border-radius: 4px;
  resize: vertical;
  min-height: 60px;
}

.view-post-link {
  margin: 10px 0;
}

.view-post-link a {
  color: #667eea;
  text-decoration: none;
}

.view-post-link a:hover {
  text-decoration: underline;
}

.loading, .empty {
  text-align: center;
  padding: 40px;
  color: #666;
}
</style>