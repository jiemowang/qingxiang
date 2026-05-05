<template>
  <div class="login-container">
    <div class="login-box">
      <h1>论坛登录</h1>
      <p class="subtitle">选择一个用户进行模拟登录</p>

      <div class="user-list">
        <div
          v-for="user in users"
          :key="user.id"
          class="user-item"
          @click="login(user.username)"
        >
          <img v-if="user.avatar && user.avatar !== '/default-avatar.png'" :src="user.avatar" class="avatar-img" />
          <div v-else class="avatar">{{ user.nickname[0] }}</div>
          <div class="info">
            <span class="nickname">{{ user.nickname }}</span>
            <span class="role" v-if="user.role === 'admin'">管理员</span>
          </div>
        </div>
      </div>

      <div class="divider">
        <span>或输入新用户名</span>
      </div>

      <div class="custom-login">
        <input
          v-model="newUsername"
          placeholder="输入用户名"
          @keyup.enter="login(newUsername)"
        />
        <button @click="login(newUsername)" :disabled="!newUsername">
          登录
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { authApi } from '../api';
import { userStore } from '../stores/user';

const router = useRouter();
const users = ref([]);
const newUsername = ref('');

onMounted(async () => {
  const res = await authApi.getUsers();
  users.value = res.data;
});

const login = async (username) => {
  if (!username) return;
  try {
    const res = await authApi.login(username);
    if (res.data.success) {
      userStore.setUser(res.data.user);
      router.push('/');
    }
  } catch (e) {
    console.error(e);
  }
};
</script>

<style scoped>
.login-container {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.login-box {
  background: white;
  padding: 40px;
  border-radius: 12px;
  width: 90%;
  max-width: 400px;
  min-width: 280px;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.2);
}

h1 {
  text-align: center;
  margin-bottom: 10px;
  color: #333;
}

.subtitle {
  text-align: center;
  color: #666;
  margin-bottom: 20px;
}

.user-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.user-item {
  display: flex;
  align-items: center;
  padding: 12px 16px;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
}

.user-item:hover {
  border-color: #667eea;
  background: #f8f9ff;
}

.avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: #667eea;
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: bold;
}

.avatar-img {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  object-fit: cover;
}

.info {
  margin-left: 12px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.nickname {
  font-weight: 500;
}

.role {
  font-size: 12px;
  padding: 2px 6px;
  background: #ff6b6b;
  color: white;
  border-radius: 4px;
}

.divider {
  margin: 20px 0;
  text-align: center;
  position: relative;
}

.divider::before,
.divider::after {
  content: '';
  position: absolute;
  top: 50%;
  width: 30%;
  height: 1px;
  background: #e0e0e0;
}

.divider::before { left: 0; }
.divider::after { right: 0; }

.divider span {
  color: #999;
  font-size: 12px;
}

.custom-login {
  display: flex;
  gap: 10px;
}

input {
  flex: 1;
  padding: 12px;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  outline: none;
}

input:focus {
  border-color: #667eea;
}

button {
  padding: 12px 24px;
  background: #667eea;
  color: white;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-weight: 500;
}

button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* 移动端适配 - 全面优化 */
@media (max-width: 768px) {
  .login-container {
    /* 移动端顶部对齐 */
    align-items: flex-start;
    padding-top: 40px;
    min-height: 100vh;
    overflow-y: auto;
  }

  .login-box {
    padding: 24px 20px;
    margin: 16px;
    width: calc(100% - 32px);
    min-width: auto;
    max-width: none;
    border-radius: 16px;
  }

  h1 {
    font-size: 26px;
    margin-bottom: 8px;
  }

  .subtitle {
    font-size: 15px;
    margin-bottom: 24px;
  }

  .user-list {
    gap: 12px;
  }

  .user-item {
    padding: 14px 16px;
    border-radius: 12px;
    /* 触摸优化 */
    min-height: 56px;
    touch-action: manipulation;
    -webkit-tap-highlight-color: rgba(102, 126, 234, 0.1);
  }

  .user-item:active {
    background: #f0f4ff;
    border-color: #667eea;
  }

  .avatar, .avatar-img {
    width: 44px;
    height: 44px;
    font-size: 18px;
  }

  .info {
    margin-left: 14px;
  }

  .nickname {
    font-size: 16px;
    font-weight: 500;
  }

  .role {
    font-size: 12px;
    padding: 3px 8px;
  }

  .divider {
    margin: 24px 0 16px;
  }

  .divider::before,
  .divider::after {
    width: 28%;
  }

  .divider span {
    font-size: 13px;
  }

  .custom-login {
    flex-direction: column;
    gap: 12px;
  }

  input {
    padding: 14px 16px;
    font-size: 16px;
    min-height: 48px;
    border-radius: 12px;
  }

  button {
    padding: 14px 24px;
    min-height: 48px;
    font-size: 16px;
    border-radius: 12px;
    width: 100%;
  }
}

/* 超小屏幕 */
@media (max-width: 375px) {
  .login-container {
    padding-top: 20px;
  }

  .login-box {
    margin: 12px;
    padding: 20px 16px;
  }

  h1 {
    font-size: 22px;
  }

  .user-item {
    padding: 12px 14px;
    min-height: 52px;
  }

  .avatar, .avatar-img {
    width: 40px;
    height: 40px;
  }
}
</style>