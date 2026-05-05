<template>
  <div class="vote-detail-container">
    <!-- 头部导航 -->
    <header class="header">
      <div class="logo">投票详情</div>
      <div class="nav">
        <router-link to="/votes" class="nav-link">投票列表</router-link>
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

    <div class="content">
      <!-- 加载状态 -->
      <div v-if="loading" class="loading">加载中...</div>

      <!-- 投票详情 -->
      <div v-else-if="vote" class="vote-detail">
        <!-- 标题和状态 -->
        <div class="vote-header">
          <h2 class="vote-title">{{ vote.title }}</h2>
          <span :class="['status-tag', { closed: vote.is_closed }]">
            {{ vote.is_closed ? '已截止' : '进行中' }}
          </span>
        </div>

        <!-- 基本信息 -->
        <div class="vote-meta">
          <span class="author">发起人：{{ vote.author_name }}</span>
          <span class="date">创建时间：{{ formatDate(vote.created_at) }}</span>
          <span v-if="vote.deadline" class="deadline">截止时间：{{ formatDeadline(vote.deadline) }}</span>
        </div>

        <!-- 描述 -->
        <div v-if="vote.description" class="vote-description">
          {{ vote.description }}
        </div>

        <!-- 投票设置标签 -->
        <div class="vote-tags">
          <span class="type-tag">{{ vote.vote_type === 'single' ? '单选' : `多选(最多${vote.max_choices}项)` }}</span>
          <span v-if="vote.is_anonymous" class="anon-tag">匿名投票</span>
          <span v-if="vote.allow_change" class="change-tag">允许修改</span>
        </div>

        <!-- 投票统计 -->
        <div class="vote-stats">
          <span class="total-votes">{{ vote.total_votes }}人已投票</span>
        </div>

        <!-- 投票选项区域 -->
        <div class="options-section">
          <h3>投票选项</h3>

          <!-- 未投票或允许修改时显示选择界面 -->
          <div v-if="canVote" class="options-select">
            <div v-for="opt in options" :key="opt.id" class="option-item">
              <label class="option-label" :class="{ selected: selectedOptions.includes(opt.id) }" @click="handleOptionChange(opt.id)">
                <span class="option-checkbox">
                  <span v-if="selectedOptions.includes(opt.id)" class="checkmark">✓</span>
                </span>
                <span class="option-content">{{ opt.content }}</span>
              </label>
            </div>

            <!-- 多选提示 -->
            <div v-if="vote.vote_type === 'multiple'" class="multi-hint">
              已选 {{ selectedOptions.length }}/{{ vote.max_choices }} 项
            </div>

            <!-- 提交按钮 -->
            <button
              class="submit-btn"
              :disabled="selectedOptions.length === 0"
              @click="submitVote"
            >
              {{ isVoted ? '修改投票' : '提交投票' }}
            </button>
          </div>

          <!-- 已投票或已截止显示结果 -->
          <div v-else class="options-result">
            <!-- 图表展示 -->
            <VoteChart :options="options" />

            <!-- 详细选项列表 -->
            <div class="result-details">
              <div v-for="opt in options" :key="opt.id" class="result-item">
                <div class="result-header">
                  <span class="result-content">{{ opt.content }}</span>
                  <span v-if="myVotes.includes(opt.id)" class="my-vote-tag">我的选择</span>
                </div>
                <div class="result-stats-inline">
                  <span class="result-count">{{ opt.vote_count }}票</span>
                  <span class="result-percent">{{ opt.percentage }}%</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 管理操作（发起者可见） -->
        <div v-if="canEdit" class="admin-actions">
          <h3>管理操作</h3>
          <div class="action-buttons">
            <router-link :to="`/votes/edit/${vote.id}`" class="edit-btn">编辑投票</router-link>
            <button v-if="!vote.is_closed" class="close-btn" @click="closeVote">提前结束</button>
            <button v-if="vote.deadline && !vote.is_closed" class="extend-btn" @click="showExtendModal = true">延长截止</button>
            <button class="export-btn" @click="exportResults">导出结果</button>
            <button class="delete-btn" @click="deleteVote">删除投票</button>
          </div>
        </div>

        <!-- 延长截止时间弹窗 -->
        <div v-if="showExtendModal" class="modal-overlay" @click.self="showExtendModal = false">
          <div class="modal-content">
            <h3>延长截止时间</h3>
            <div class="form-group">
              <label>新的截止时间</label>
              <input type="datetime-local" v-model="newDeadline" />
            </div>
            <div class="modal-actions">
              <button class="confirm-btn" @click="extendDeadline">确认</button>
              <button class="cancel-btn" @click="showExtendModal = false">取消</button>
            </div>
          </div>
        </div>
      </div>

      <!-- 错误状态 -->
      <div v-else class="error">
        <p>投票不存在或已被删除</p>
        <router-link to="/votes" class="back-link">返回投票列表</router-link>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { voteApi } from '../api';
import { userStore } from '../stores/user';
import VoteChart from '../components/VoteChart.vue';

const router = useRouter();
const route = useRoute();
const user = computed(() => userStore.state.user);

const vote = ref(null);
const options = ref([]);
const loading = ref(true);
const selectedOptions = ref([]);
const myVotes = ref([]);
const isVoted = ref(false);
const canVote = ref(false);
const canEdit = ref(false);
const showExtendModal = ref(false);
const newDeadline = ref('');

onMounted(async () => {
  await loadVoteDetail();
});

const loadVoteDetail = async () => {
  loading.value = true;
  try {
    const res = await voteApi.getVote(route.params.id);
    vote.value = res.data;
    options.value = res.data.options || [];
    myVotes.value = res.data.my_votes || [];
    isVoted.value = res.data.is_voted;
    canVote.value = res.data.can_vote;
    canEdit.value = res.data.can_edit;

    // 如果已投票且允许修改，初始化选中项
    if (isVoted.value && vote.value.allow_change) {
      selectedOptions.value = [...myVotes.value];
    }
  } catch (e) {
    console.error('Load vote error:', e);
    vote.value = null;
  }
  loading.value = false;
};

const handleOptionChange = (optId) => {
  if (vote.value.vote_type === 'single') {
    // 单选：只保留一个
    selectedOptions.value = [optId];
  } else {
    // 多选：切换选中状态
    const index = selectedOptions.value.indexOf(optId);
    if (index === -1) {
      // 添加，但检查上限
      if (selectedOptions.value.length < vote.value.max_choices) {
        selectedOptions.value.push(optId);
      } else {
        alert(`最多只能选择${vote.value.max_choices}个选项`);
      }
    } else {
      selectedOptions.value.splice(index, 1);
    }
  }
};

const submitVote = async () => {
  if (selectedOptions.value.length === 0) {
    alert('请选择投票选项');
    return;
  }

  try {
    await voteApi.submitVote(vote.value.id, selectedOptions.value);
    alert(isVoted.value ? '投票已修改' : '投票成功');
    await loadVoteDetail(); // 重新加载以显示结果
  } catch (e) {
    console.error('Submit vote error:', e);
    alert(e.response?.data?.error || '投票失败');
  }
};

const closeVote = async () => {
  if (!confirm('确定要提前结束此投票吗？')) return;

  try {
    await voteApi.closeVote(vote.value.id);
    alert('投票已结束');
    await loadVoteDetail();
  } catch (e) {
    console.error('Close vote error:', e);
    alert(e.response?.data?.error || '操作失败');
  }
};

const extendDeadline = async () => {
  if (!newDeadline.value) {
    alert('请选择新的截止时间');
    return;
  }

  try {
    await voteApi.extendVote(vote.value.id, newDeadline.value);
    showExtendModal.value = false;
    alert('截止时间已延长');
    await loadVoteDetail();
  } catch (e) {
    console.error('Extend vote error:', e);
    alert(e.response?.data?.error || '操作失败');
  }
};

const exportResults = async () => {
  try {
    const res = await voteApi.exportVote(vote.value.id);
    // 创建下载链接
    const blob = new Blob([res.data], { type: 'text/csv;charset=utf-8' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vote_${vote.value.id}_results.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  } catch (e) {
    console.error('Export error:', e);
    alert('导出失败');
  }
};

const deleteVote = async () => {
  if (!confirm('确定要删除此投票吗？此操作不可恢复。')) return;

  try {
    await voteApi.deleteVote(vote.value.id);
    alert('投票已删除');
    router.push('/votes');
  } catch (e) {
    console.error('Delete vote error:', e);
    alert(e.response?.data?.error || '删除失败');
  }
};

const formatDate = (dateStr) => {
  return new Date(dateStr).toLocaleDateString('zh-CN');
};

const formatDeadline = (dateStr) => {
  const date = new Date(dateStr);
  const now = new Date();
  if (date <= now) {
    return '已过期';
  }
  return date.toLocaleString('zh-CN');
};

const logout = () => {
  userStore.clearUser();
  router.push('/login');
};
</script>

<style scoped>
.vote-detail-container {
  min-height: 100vh;
  background: #f5f5f5;
}

.header {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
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
  color: #667eea;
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

.content {
  max-width: 800px;
  margin: 20px auto;
  padding: 20px;
}

.loading, .error {
  text-align: center;
  padding: 40px;
  color: #666;
}

.vote-detail {
  background: white;
  padding: 30px;
  border-radius: 8px;
}

.vote-header {
  display: flex;
  align-items: center;
  gap: 15px;
  margin-bottom: 15px;
}

.vote-title {
  font-size: 24px;
  color: #333;
  margin: 0;
}

.status-tag {
  background: #52c41a;
  color: white;
  padding: 4px 12px;
  border-radius: 4px;
  font-size: 13px;
}

.status-tag.closed {
  background: #999;
}

.vote-meta {
  font-size: 14px;
  color: #666;
  margin-bottom: 15px;
  display: flex;
  gap: 15px;
  flex-wrap: wrap;
}

.vote-description {
  background: #f9f9f9;
  padding: 15px;
  border-radius: 6px;
  margin-bottom: 15px;
  color: #555;
}

.vote-tags {
  display: flex;
  gap: 10px;
  margin-bottom: 15px;
}

.type-tag, .anon-tag, .change-tag {
  padding: 4px 10px;
  border-radius: 4px;
  font-size: 13px;
}

.type-tag {
  background: #e8f5e9;
  color: #52c41a;
}

.anon-tag {
  background: #fff7e6;
  color: #fa8c16;
}

.change-tag {
  background: #e6f7ff;
  color: #1890ff;
}

.vote-stats {
  font-size: 14px;
  color: #666;
  margin-bottom: 20px;
  padding-bottom: 15px;
  border-bottom: 1px solid #eee;
}

.options-section {
  margin-top: 20px;
}

.options-section h3 {
  color: #333;
  margin-bottom: 15px;
}

.options-select {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.option-item {
  display: block;
}

.option-label {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 15px;
  background: #f5f5f5;
  border-radius: 6px;
  cursor: pointer;
  transition: background 0.2s;
}

.option-label:hover {
  background: #e8e8e8;
}

.option-label.selected {
  background: #e6f7ff;
  border: 1px solid #1890ff;
}

.option-checkbox {
  width: 18px;
  height: 18px;
  border: 2px solid #d9d9d9;
  border-radius: 3px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: white;
  transition: all 0.2s;
}

.option-label.selected .option-checkbox {
  border-color: #1890ff;
  background: #1890ff;
}

.checkmark {
  color: white;
  font-size: 12px;
  font-weight: bold;
}

.option-content {
  font-size: 15px;
  color: #333;
}

.multi-hint {
  font-size: 13px;
  color: #1890ff;
  margin-top: 10px;
}

.submit-btn {
  padding: 12px 30px;
  background: #667eea;
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-size: 16px;
  margin-top: 20px;
}

.submit-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.options-result {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.result-details {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding-top: 10px;
  border-top: 1px solid #eee;
}

.result-item {
  padding: 12px 15px;
  background: #f9f9f9;
  border-radius: 6px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.result-header {
  display: flex;
  align-items: center;
  gap: 10px;
}

.result-content {
  font-size: 14px;
  color: #333;
}

.my-vote-tag {
  background: #667eea;
  color: white;
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 12px;
}

.result-stats-inline {
  display: flex;
  gap: 15px;
  font-size: 13px;
  color: #666;
}

.admin-actions {
  margin-top: 30px;
  padding-top: 20px;
  border-top: 1px solid #eee;
}

.admin-actions h3 {
  color: #333;
  margin-bottom: 15px;
}

.action-buttons {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}

.edit-btn, .close-btn, .extend-btn, .export-btn, .delete-btn {
  padding: 10px 20px;
  border-radius: 6px;
  font-size: 14px;
  cursor: pointer;
  text-decoration: none;
}

.edit-btn {
  background: #1890ff;
  color: white;
}

.close-btn {
  background: #ff7875;
  color: white;
  border: none;
}

.extend-btn {
  background: #52c41a;
  color: white;
  border: none;
}

.export-btn {
  background: #fa8c16;
  color: white;
  border: none;
}

.delete-btn {
  background: #ff4d4f;
  color: white;
  border: none;
}

.modal-overlay {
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
  border-radius: 8px;
  width: 400px;
}

.modal-content h3 {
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
}

.form-group input {
  width: 100%;
  padding: 10px;
  border: 1px solid #e0e0e0;
  border-radius: 4px;
}

.modal-actions {
  display: flex;
  gap: 15px;
  justify-content: flex-end;
}

.confirm-btn {
  padding: 8px 20px;
  background: #667eea;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.cancel-btn {
  padding: 8px 20px;
  background: #f5f5f5;
  color: #666;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.back-link {
  color: #667eea;
  text-decoration: none;
}

/* 移动端适配 */
@media (max-width: 768px) {
  .header {
    height: 50px;
    padding: 0 10px;
  }

  .logo {
    font-size: 16px;
  }

  .nav {
    display: none;
  }

  .user-info .user-avatar-link,
  .user-info button {
    display: none;
  }

  .content {
    padding: 10px;
  }

  .vote-detail {
    padding: 20px;
  }

  .vote-header {
    flex-wrap: wrap;
    gap: 10px;
  }

  .vote-title {
    font-size: 20px;
  }

  .vote-meta {
    font-size: 13px;
    flex-wrap: wrap;
  }

  .vote-tags {
    flex-wrap: wrap;
  }

  .option-label {
    padding: 10px 12px;
  }

  .option-content {
    font-size: 14px;
  }

  .submit-btn {
    width: 100%;
    padding: 12px;
  }

  .result-item {
    flex-wrap: wrap;
    gap: 8px;
  }

  .result-header {
    flex-wrap: wrap;
  }

  .admin-actions {
    margin-top: 20px;
  }

  .action-buttons {
    flex-wrap: wrap;
  }

  .edit-btn, .close-btn, .extend-btn, .export-btn, .delete-btn {
    width: 48%;
    text-align: center;
  }

  .modal-content {
    width: 95%;
    padding: 20px;
  }
}
</style>