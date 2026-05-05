<template>
  <div class="new-vote-container">
    <!-- 头部导航 -->
    <header class="header">
      <div class="logo">创建投票</div>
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

    <div class="form-container">
      <h2>创建新投票</h2>

      <div class="form-group">
        <label>投票标题</label>
        <input v-model="title" placeholder="请输入投票标题" />
      </div>

      <div class="form-group">
        <label>投票描述（可选）</label>
        <textarea v-model="description" placeholder="请输入投票描述" rows="3"></textarea>
      </div>

      <div class="form-group">
        <label>投票类型</label>
        <select v-model="voteType">
          <option value="single">单选 - 每人只能选一个选项</option>
          <option value="multiple">多选 - 每人可选多个选项</option>
        </select>
      </div>

      <div v-if="voteType === 'multiple'" class="form-group">
        <label>最多选择数量</label>
        <div class="max-choices-input">
          <button class="num-btn decrease" @click="decreaseMaxChoices" :disabled="maxChoices <= 2">-</button>
          <input type="number" v-model.number="maxChoices" min="2" :max="validOptionsCount" readonly />
          <button class="num-btn increase" @click="increaseMaxChoices" :disabled="maxChoices >= validOptionsCount">+</button>
        </div>
        <span class="hint">最少2个，最多可选 {{ validOptionsCount }} 个选项</span>
      </div>

      <div class="form-group">
        <label>投票选项</label>
        <div class="options-list">
          <div v-for="(opt, index) in options" :key="index" class="option-item">
            <input v-model="opt.content" placeholder="选项内容" />
            <button class="remove-btn" @click="removeOption(index)" v-if="options.length > 2">×</button>
          </div>
        </div>
        <button class="add-btn" @click="addOption">+ 添加选项</button>
      </div>

      <div class="form-group">
        <label>高级设置</label>
        <div class="settings-box">
          <div class="setting-item">
            <label class="checkbox-label">
              <input type="checkbox" v-model="isAnonymous" />
              <span>匿名投票（结果不显示投票者姓名）</span>
            </label>
          </div>
          <div class="setting-item">
            <label class="checkbox-label">
              <input type="checkbox" v-model="allowChange" />
              <span>允许修改投票（投票后可更改选择）</span>
            </label>
          </div>
          <div class="setting-item">
            <label>截止时间</label>
            <div class="deadline-input">
              <input type="datetime-local" v-model="deadline" />
              <button v-if="deadline" class="clear-btn" @click="deadline = ''">清除</button>
            </div>
            <span class="hint">不设置则无限期有效</span>
          </div>
        </div>
      </div>

      <div class="form-actions">
        <button class="save-btn" @click="createVote" :disabled="!canSubmit">创建投票</button>
        <router-link to="/votes" class="cancel-btn">取消</router-link>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { voteApi } from '../api';
import { userStore } from '../stores/user';

const router = useRouter();
const user = computed(() => userStore.state.user);

const title = ref('');
const description = ref('');
const voteType = ref('single');
const maxChoices = ref(2);
const options = ref([
  { content: '' },
  { content: '' }
]);
const isAnonymous = ref(false);
const allowChange = ref(false);
const deadline = ref('');

const canSubmit = computed(() => {
  if (!title.value.trim()) return false;
  const validOptions = options.value.filter(o => o.content.trim());
  return validOptions.length >= 2;
});

const validOptionsCount = computed(() => {
  const count = options.value.filter(o => o.content.trim()).length;
  return Math.max(2, count);
});

const decreaseMaxChoices = () => {
  if (maxChoices.value > 2) {
    maxChoices.value--;
  }
};

const increaseMaxChoices = () => {
  if (maxChoices.value < validOptionsCount.value) {
    maxChoices.value++;
  }
};

const addOption = () => {
  options.value.push({ content: '' });
  if (voteType.value === 'multiple' && maxChoices.value < options.value.length) {
    maxChoices.value = options.value.length;
  }
};

const removeOption = (index) => {
  options.value.splice(index, 1);
  if (voteType.value === 'multiple' && maxChoices.value > options.value.length) {
    maxChoices.value = options.value.length;
  }
};

const createVote = async () => {
  if (!canSubmit.value) return;

  const validOptions = options.value.filter(o => o.content.trim()).map(o => o.content.trim());

  try {
    const res = await voteApi.createVote({
      title: title.value.trim(),
      description: description.value.trim(),
      vote_type: voteType.value,
      max_choices: maxChoices.value,
      is_anonymous: isAnonymous.value,
      allow_change: allowChange.value,
      deadline: deadline.value || null,
      options: validOptions
    });

    router.push(`/votes/${res.data.id}`);
  } catch (e) {
    console.error('Create vote error:', e);
    alert(e.response?.data?.error || '创建失败');
  }
};

const logout = () => {
  userStore.clearUser();
  router.push('/login');
};
</script>

<style scoped>
.new-vote-container {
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

.form-group {
  margin-bottom: 20px;
}

.form-group label {
  display: block;
  color: #333;
  font-weight: 500;
  margin-bottom: 8px;
}

.form-group input, .form-group textarea, .form-group select {
  width: 100%;
  padding: 10px 15px;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  font-size: 14px;
}

.form-group input:focus, .form-group textarea:focus, .form-group select:focus {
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
}

.option-item input {
  flex: 1;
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

.settings-box {
  background: #f9f9f9;
  padding: 15px;
  border-radius: 6px;
}

.setting-item {
  margin-bottom: 15px;
}

.setting-item:last-child {
  margin-bottom: 0;
}

.checkbox-label {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
}

.checkbox-label input {
  width: 16px;
  height: 16px;
}

.hint {
  color: #999;
  font-size: 12px;
  margin-left: 10px;
}

.max-choices-input {
  display: flex;
  align-items: center;
  gap: 0;
}

.max-choices-input input {
  width: 80px;
  text-align: center;
  border-radius: 0;
}

.num-btn {
  width: 36px;
  height: 42px;
  background: #f5f5f5;
  border: 1px solid #e0e0e0;
  font-size: 18px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
}

.num-btn.decrease {
  border-radius: 6px 0 0 6px;
}

.num-btn.increase {
  border-radius: 0 6px 6px 0;
}

.num-btn:hover:not(:disabled) {
  background: #e8e8e8;
}

.num-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.deadline-input {
  display: flex;
  align-items: center;
  gap: 10px;
}

.deadline-input input {
  flex: 1;
}

.clear-btn {
  padding: 10px 15px;
  background: #f5f5f5;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  cursor: pointer;
  font-size: 14px;
}

.clear-btn:hover {
  background: #e8e8e8;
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
</style>