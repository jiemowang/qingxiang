<template>
  <div class="edit-vote-container">
    <!-- 头部导航 -->
    <header class="header">
      <div class="logo">编辑投票</div>
      <div class="nav">
        <router-link :to="`/votes/${voteId}`" class="nav-link">返回投票详情</router-link>
        <router-link to="/votes" class="nav-link">投票列表</router-link>
      </div>
      <div class="user-info">
        <router-link to="/profile" class="user-avatar-link">
          <img v-if="user?.avatar && user.avatar !== '/default-avatar.png'" :src="user.avatar" class="header-avatar-img" />
          <div v-else class="header-avatar">{{ user?.nickname?.[0] }}</div>
        </router-link>
        <button @click="logout">退出</button>
      </div>
    </header>

    <div class="form-container">
      <h2>编辑投票</h2>

      <!-- 加载状态 -->
      <div v-if="loading" class="loading">加载中...</div>

      <!-- 编辑表单 -->
      <div v-else-if="vote">
        <div class="form-group">
          <label>投票标题</label>
          <input v-model="title" placeholder="请输入投票标题" />
        </div>

        <div class="form-group">
          <label>投票描述（可选）</label>
          <textarea v-model="description" placeholder="请输入投票描述" rows="3"></textarea>
        </div>

        <div class="form-group">
          <label>投票选项</label>
          <div class="options-list">
            <div v-for="(opt, index) in options" :key="opt.id || index" class="option-item">
              <input v-model="opt.content" placeholder="选项内容" />
              <span v-if="opt.hasVote" class="has-vote-hint">已有投票</span>
              <button class="remove-btn" @click="removeOption(index)" v-if="options.length > 2 && !opt.hasVote">×</button>
            </div>
          </div>
          <button class="add-btn" @click="addOption">+ 添加选项</button>
        </div>

        <div class="warning-box">
          <p>注意：已有投票的选项无法删除，投票类型和匿名设置无法修改。</p>
        </div>

        <div class="form-actions">
          <button class="save-btn" @click="updateVote" :disabled="!canSubmit">保存修改</button>
          <router-link :to="`/votes/${voteId}`" class="cancel-btn">取消</router-link>
        </div>
      </div>

      <!-- 错误状态 -->
      <div v-else class="error">
        <p>无法编辑此投票</p>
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

const router = useRouter();
const route = useRoute();
const user = computed(() => userStore.state.user);
const voteId = route.params.id;

const loading = ref(true);
const vote = ref(null);
const title = ref('');
const description = ref('');
const options = ref([]);

const canSubmit = computed(() => {
  if (!title.value.trim()) return false;
  const validOptions = options.value.filter(o => o.content.trim());
  return validOptions.length >= 2;
});

onMounted(async () => {
  await loadVote();
});

const loadVote = async () => {
  loading.value = true;
  try {
    const res = await voteApi.getVote(voteId);
    vote.value = res.data;

    if (!res.data.can_edit) {
      vote.value = null; // 无权限编辑
      loading.value = false;
      return;
    }

    title.value = res.data.title;
    description.value = res.data.description || '';

    // 加载选项，标记哪些已有投票
    options.value = res.data.options.map(opt => ({
      id: opt.id,
      content: opt.content,
      hasVote: opt.vote_count > 0
    }));
  } catch (e) {
    console.error('Load vote error:', e);
    vote.value = null;
  }
  loading.value = false;
};

const addOption = () => {
  options.value.push({ content: '', hasVote: false });
};

const removeOption = (index) => {
  const opt = options.value[index];
  if (opt.hasVote) {
    alert('已有投票的选项无法删除');
    return;
  }
  options.value.splice(index, 1);
};

const updateVote = async () => {
  if (!canSubmit.value) return;

  const validOptions = options.value
    .filter(o => o.content.trim())
    .map(o => ({
      id: o.id,
      content: o.content.trim()
    }));

  try {
    await voteApi.updateVote(voteId, {
      title: title.value.trim(),
      description: description.value.trim(),
      options: validOptions
    });

    alert('修改成功');
    router.push(`/votes/${voteId}`);
  } catch (e) {
    console.error('Update vote error:', e);
    alert(e.response?.data?.error || '修改失败');
  }
};

const logout = () => {
  userStore.clearUser();
  router.push('/login');
};
</script>

<style scoped>
.edit-vote-container {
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

.form-container {
  max-width: 700px;
  margin: 20px auto;
  background: white;
  padding: 30px;
  border-radius: 8px;
}

.form-container h2 {
  color: #333;
  margin-bottom: 20px;
}

.loading, .error {
  text-align: center;
  padding: 40px;
  color: #666;
}

.form-group {
  margin-bottom: 20px;
}

.form-group label {
  display: block;
  color: #333;
  font-weight: 500;
  margin-bottom: 8px;
}

.form-group input, .form-group textarea {
  width: 100%;
  padding: 10px 15px;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  font-size: 14px;
}

.form-group input:focus, .form-group textarea:focus {
  border-color: #667eea;
  outline: none;
}

.options-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.option-item {
  display: flex;
  gap: 10px;
  align-items: center;
}

.option-item input {
  flex: 1;
}

.has-vote-hint {
  font-size: 12px;
  color: #fa8c16;
  background: #fff7e6;
  padding: 2px 8px;
  border-radius: 4px;
}

.remove-btn {
  padding: 8px 12px;
  background: #ff6b6b;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.add-btn {
  padding: 10px 20px;
  background: #e8f5e9;
  color: #52c41a;
  border: 1px solid #52c41a;
  border-radius: 4px;
  cursor: pointer;
  margin-top: 10px;
}

.warning-box {
  background: #fff7e6;
  border: 1px solid #ffd591;
  padding: 12px 15px;
  border-radius: 6px;
  margin-bottom: 20px;
}

.warning-box p {
  color: #fa8c16;
  font-size: 14px;
  margin: 0;
}

.form-actions {
  display: flex;
  gap: 15px;
  margin-top: 20px;
}

.save-btn {
  padding: 12px 30px;
  background: #667eea;
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-size: 16px;
}

.save-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.cancel-btn {
  padding: 12px 30px;
  background: #f5f5f5;
  color: #666;
  border-radius: 6px;
  text-decoration: none;
  font-size: 16px;
}

.back-link {
  color: #667eea;
  text-decoration: none;
}
</style>