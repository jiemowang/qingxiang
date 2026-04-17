<template>
  <div class="user-manage-container">
    <!-- 头部导航 -->
    <header class="header">
      <router-link to="/" class="back-link">← 返回首页</router-link>
      <h1>用户管理</h1>
    </header>

    <!-- 用户列表 -->
    <div class="user-list">
      <div v-if="loading" class="loading">加载中...</div>

      <table v-else class="user-table">
        <thead>
          <tr>
            <th>ID</th>
            <th>用户名</th>
            <th>昵称</th>
            <th>角色</th>
            <th>状态</th>
            <th>注册时间</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="user in users" :key="user.id">
            <td>{{ user.id }}</td>
            <td>{{ user.username }}</td>
            <td>{{ user.nickname }}</td>
            <td>
              <span :class="['role-tag', user.role]">
                {{ user.role === 'admin' ? '管理员' : '普通用户' }}
              </span>
            </td>
            <td>
              <span :class="['status-tag', user.is_banned ? 'banned' : 'normal']">
                {{ user.is_banned ? '已禁言' : '正常' }}
              </span>
            </td>
            <td>{{ formatDate(user.created_at) }}</td>
            <td>
              <button
                v-if="user.role !== 'admin'"
                :class="['ban-btn', user.is_banned ? 'unban' : 'ban']"
                @click="toggleBan(user)"
              >
                {{ user.is_banned ? '解除禁言' : '禁言' }}
              </button>
              <span v-else class="no-action">-</span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { userApi } from '../api';
import { userStore } from '../stores/user';

const router = useRouter();
const users = ref([]);
const loading = ref(true);

onMounted(async () => {
  // 检查是否是管理员
  if (!userStore.isAdmin()) {
    router.push('/');
    return;
  }

  await loadUsers();
});

const loadUsers = async () => {
  loading.value = true;
  try {
    const res = await userApi.getAll();
    users.value = res.data;
  } catch (e) {
    console.error(e);
  }
  loading.value = false;
};

const toggleBan = async (user) => {
  const newStatus = user.is_banned ? 0 : 1;
  const action = newStatus ? '禁言' : '解除禁言';

  if (!confirm(`确定要${action}用户 "${user.nickname}"？`)) return;

  try {
    await userApi.setBan(user.id, newStatus);
    user.is_banned = newStatus;
  } catch (e) {
    console.error(e);
    alert('操作失败');
  }
};

const formatDate = (dateStr) => {
  const date = new Date(dateStr);
  return date.toLocaleDateString();
};
</script>

<style scoped>
.user-manage-container {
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

.user-list {
  margin: 20px;
  background: white;
  border-radius: 8px;
  padding: 20px;
}

.loading {
  text-align: center;
  padding: 40px;
  color: #666;
}

.user-table {
  width: 100%;
  border-collapse: collapse;
}

.user-table th,
.user-table td {
  padding: 12px 15px;
  text-align: left;
  border-bottom: 1px solid #eee;
}

.user-table th {
  font-weight: 500;
  color: #333;
  background: #f9f9f9;
}

.role-tag {
  padding: 4px 10px;
  border-radius: 4px;
  font-size: 12px;
}

.role-tag.admin {
  background: #667eea;
  color: white;
}

.role-tag.user {
  background: #e0e0e0;
  color: #666;
}

.status-tag {
  padding: 4px 10px;
  border-radius: 4px;
  font-size: 12px;
}

.status-tag.banned {
  background: #ff6b6b;
  color: white;
}

.status-tag.normal {
  background: #52c41a;
  color: white;
}

.ban-btn {
  padding: 6px 12px;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 13px;
}

.ban-btn.ban {
  background: #ff6b6b;
  color: white;
}

.ban-btn.unban {
  background: #52c41a;
  color: white;
}

.no-action {
  color: #999;
}
</style>