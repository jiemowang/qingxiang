<template>
  <div class="points-container">
    <header class="header">
      <router-link to="/" class="back-link">返回首页</router-link>
      <h1>积分中心</h1>
      <div class="user-info">
        <span>{{ user?.nickname }}</span>
      </div>
    </header>

    <div class="tabs">
      <button :class="{ active: activeTab === 'me' }" @click="activeTab = 'me'">我的积分</button>
      <button :class="{ active: activeTab === 'ranking' }" @click="activeTab = 'ranking'">排行榜</button>
      <button :class="{ active: activeTab === 'levels' }" @click="activeTab = 'levels'">等级说明</button>
    </div>

    <!-- 我的积分 -->
    <div v-if="activeTab === 'me'" class="me-tab">
      <div class="points-card">
        <div class="points-info">
          <div class="level-badge">
            <span class="level-icon">Lv{{ myPoints.level }}</span>
            <span class="level-name">{{ myPoints.level_info?.name }}</span>
          </div>
          <div class="points-number">
            <span class="value">{{ myPoints.total_points }}</span>
            <span class="label">积分</span>
          </div>
          <div class="rank-info">
            <span>排名: {{ myPoints.rank }}</span>
          </div>
        </div>
        <div v-if="myPoints.level_info?.next_level" class="progress">
          <div class="progress-bar">
            <div class="progress-fill" :style="{ width: progressPercent + '%' }"></div>
          </div>
          <p class="progress-text">距离 {{ myPoints.level_info.next_level.name }} 还需 {{ myPoints.level_info.next_level.points_needed }} 积分</p>
        </div>
      </div>

      <div class="today-card">
        <h3>今日获得</h3>
        <p class="today-points">{{ todayStats.earned_today }} 积分</p>
        <div class="limits">
          <div v-for="(limit, action) in todayStats.limits" :key="action" class="limit-item">
            <span>{{ actionText(action) }}</span>
            <span>{{ limit.earned }}/{{ limit.limit || '∞' }}</span>
          </div>
        </div>
      </div>

      <div class="transactions-section">
        <h3>积分明细</h3>
        <div class="transactions-list">
          <div v-for="tx in transactions" :key="tx.id" class="tx-item">
            <span class="tx-type">{{ actionText(tx.action_type) }}</span>
            <span class="tx-points" :class="{ positive: tx.points > 0, negative: tx.points < 0 }">
              {{ tx.points > 0 ? '+' : '' }}{{ tx.points }}
            </span>
            <span class="tx-balance">余额: {{ tx.balance_after }}</span>
            <span class="tx-time">{{ formatDate(tx.created_at) }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 排行榜 -->
    <div v-if="activeTab === 'ranking'" class="ranking-tab">
      <div class="ranking-list">
        <div v-for="(item, index) in ranking" :key="item.id" class="ranking-item" :class="{ top3: index < 3 }">
          <span class="rank">{{ index + 1 }}</span>
          <span class="name">{{ item.nickname }}</span>
          <span class="level">Lv{{ item.level }}</span>
          <span class="points">{{ item.total_points }}</span>
        </div>
      </div>
      <div v-if="myRank" class="my-rank">
        <span>我的排名: {{ myRank.rank }}</span>
        <span>积分: {{ myRank.points }}</span>
      </div>
    </div>

    <!-- 等级说明 -->
    <div v-if="activeTab === 'levels'" class="levels-tab">
      <div class="levels-list">
        <div v-for="level in levels" :key="level.level" class="level-item">
          <div class="level-info">
            <span class="level-badge">Lv{{ level.level }}</span>
            <span class="level-name">{{ level.name }}</span>
          </div>
          <div class="level-require">
            需要 {{ level.min_points }} 积分
          </div>
          <div class="level-desc">{{ level.description }}</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue';
import { pointsApi } from '../api';
import { userStore } from '../stores/user';

const user = computed(() => userStore.state.user);
const activeTab = ref('me');

const myPoints = ref({ total_points: 0, level: 1, level_info: {}, rank: 1 });
const todayStats = ref({ earned_today: 0, limits: {} });
const transactions = ref([]);
const ranking = ref([]);
const myRank = ref(null);
const levels = ref([]);

const progressPercent = computed(() => {
  if (!myPoints.value.level_info?.next_level) return 100;
  const current = myPoints.value.total_points;
  const currentLevelMin = myPoints.value.level_info?.min_points || 0;
  const nextLevelMin = myPoints.value.level_info.next_level.min_points;
  return Math.min(100, ((current - currentLevelMin) / (nextLevelMin - currentLevelMin)) * 100);
});

onMounted(async () => {
  await loadMyPoints();
  await loadTodayStats();
  await loadTransactions();
  await loadRanking();
  await loadLevels();
});

const loadMyPoints = async () => {
  try {
    const res = await pointsApi.getMe();
    myPoints.value = res.data.data;
  } catch (e) {
    console.error(e);
  }
};

const loadTodayStats = async () => {
  try {
    const res = await pointsApi.getToday();
    todayStats.value = res.data.data;
  } catch (e) {
    console.error(e);
  }
};

const loadTransactions = async () => {
  try {
    const res = await pointsApi.getTransactions({ limit: 20 });
    transactions.value = res.data.data.transactions;
  } catch (e) {
    console.error(e);
  }
};

const loadRanking = async () => {
  try {
    const res = await pointsApi.getRanking({ limit: 10 });
    ranking.value = res.data.data.ranking;
    myRank.value = res.data.data.my_rank;
  } catch (e) {
    console.error(e);
  }
};

const loadLevels = async () => {
  try {
    const res = await pointsApi.getLevels();
    levels.value = res.data.data.levels;
  } catch (e) {
    console.error(e);
  }
};

const actionText = (action) => {
  const map = {
    create_post: '发帖',
    create_comment: '评论',
    receive_like: '被点赞',
    marked_essence: '精华奖励',
    admin_adjust: '管理员调整',
    revert_post: '删帖扣回',
    revert_comment: '删评论扣回'
  };
  return map[action] || action;
};

const formatDate = (dateStr) => {
  return new Date(dateStr).toLocaleString();
};
</script>

<style scoped>
.points-container {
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

.points-card {
  background: white;
  margin: 20px;
  padding: 20px;
  border-radius: 12px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.points-info {
  display: flex;
  align-items: center;
  gap: 20px;
}

.level-badge {
  display: flex;
  gap: 5px;
}

.level-icon {
  background: #667eea;
  color: white;
  padding: 4px 8px;
  border-radius: 4px;
  font-weight: bold;
}

.level-name {
  color: #667eea;
  font-weight: 500;
}

.points-number {
  display: flex;
  gap: 5px;
}

.points-number .value {
  font-size: 24px;
  font-weight: bold;
  color: #333;
}

.points-number .label {
  color: #999;
}

.rank-info {
  color: #666;
}

.progress-bar {
  height: 8px;
  background: #f0f0f0;
  border-radius: 4px;
}

.progress-fill {
  height: 100%;
  background: #667eea;
  border-radius: 4px;
}

.progress-text {
  font-size: 12px;
  color: #666;
  margin-top: 5px;
}

.today-card {
  background: white;
  margin: 20px;
  padding: 15px;
  border-radius: 8px;
}

.today-card h3 {
  margin: 0 0 10px;
}

.today-points {
  font-size: 20px;
  font-weight: bold;
  color: #667eea;
}

.limits {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 10px;
}

.limit-item {
  display: flex;
  gap: 5px;
  font-size: 12px;
  color: #666;
}

.transactions-section {
  margin: 20px;
}

.transactions-section h3 {
  margin: 0 0 10px;
}

.transactions-list {
  background: white;
  border-radius: 8px;
  padding: 10px;
}

.tx-item {
  display: flex;
  gap: 10px;
  padding: 10px;
  border-bottom: 1px solid #f0f0f0;
}

.tx-item:last-child {
  border-bottom: none;
}

.tx-points.positive {
  color: #52c41a;
}

.tx-points.negative {
  color: #ff4d4f;
}

.tx-time {
  color: #999;
  font-size: 12px;
}

.ranking-tab {
  margin: 20px;
}

.ranking-list {
  background: white;
  border-radius: 8px;
  padding: 10px;
}

.ranking-item {
  display: flex;
  gap: 15px;
  padding: 12px;
  align-items: center;
}

.ranking-item.top3 {
  background: #f6ffed;
}

.ranking-item.top3 .rank {
  color: #fa8c16;
  font-weight: bold;
}

.rank {
  width: 30px;
  font-weight: bold;
}

.name {
  flex: 1;
}

.level {
  color: #667eea;
}

.points {
  font-weight: bold;
}

.my-rank {
  background: white;
  padding: 15px;
  border-radius: 8px;
  margin-top: 20px;
  display: flex;
  justify-content: space-around;
}

.levels-tab {
  margin: 20px;
}

.levels-list {
  background: white;
  border-radius: 8px;
  padding: 10px;
}

.level-item {
  padding: 15px;
  border-bottom: 1px solid #f0f0f0;
}

.level-item:last-child {
  border-bottom: none;
}

.level-info {
  display: flex;
  gap: 10px;
  margin-bottom: 5px;
}

.level-badge {
  background: #667eea;
  color: white;
  padding: 2px 6px;
  border-radius: 4px;
  font-size: 12px;
}

.level-require {
  color: #667eea;
  font-size: 12px;
}

.level-desc {
  color: #999;
  font-size: 12px;
  margin-top: 5px;
}
</style>