<template>
  <div class="settings-container">
    <!-- 头部导航 -->
    <header class="header">
      <router-link to="/notifications" class="back-link">← 返回通知</router-link>
      <h1>通知设置</h1>
    </header>

    <!-- 设置列表 -->
    <div class="settings-box">
      <div class="settings-group">
        <div class="setting-item">
          <div class="setting-info">
            <span class="setting-name">@提及通知</span>
            <span class="setting-desc">当有人在帖子中提及您时通知</span>
          </div>
          <input type="checkbox" v-model="settings.enable_mention" @change="saveSettings" />
        </div>

        <div class="setting-item">
          <div class="setting-info">
            <span class="setting-name">回复通知</span>
            <span class="setting-desc">当有人回复您的帖子或评论时通知</span>
          </div>
          <input type="checkbox" v-model="settings.enable_reply" @change="saveSettings" />
        </div>

        <div class="setting-item">
          <div class="setting-info">
            <span class="setting-name">点赞通知</span>
            <span class="setting-desc">当有人点赞您的帖子或评论时通知</span>
          </div>
          <input type="checkbox" v-model="settings.enable_like" @change="saveSettings" />
        </div>

        <div class="setting-item">
          <div class="setting-info">
            <span class="setting-name">系统公告</span>
            <span class="setting-desc">接收管理员发布的全员公告</span>
          </div>
          <input type="checkbox" v-model="settings.enable_system" @change="saveSettings" />
        </div>

        <div class="setting-item">
          <div class="setting-info">
            <span class="setting-name">舆情提醒</span>
            <span class="setting-desc">当您的帖子被标记为舆情时通知</span>
          </div>
          <input type="checkbox" v-model="settings.enable_sentiment" @change="saveSettings" />
        </div>
      </div>

      <div v-if="savedMsg" class="saved-msg">{{ savedMsg }}</div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { notificationApi } from '../api';

const settings = ref({
  enable_mention: true,
  enable_reply: true,
  enable_like: true,
  enable_system: true,
  enable_sentiment: true
});

const savedMsg = ref('');

onMounted(async () => {
  await loadSettings();
});

const loadSettings = async () => {
  try {
    const res = await notificationApi.getSettings();
    if (res.data.success) {
      settings.value = {
        enable_mention: res.data.data.enable_mention === 1,
        enable_reply: res.data.data.enable_reply === 1,
        enable_like: res.data.data.enable_like === 1,
        enable_system: res.data.data.enable_system === 1,
        enable_sentiment: res.data.data.enable_sentiment === 1
      };
    }
  } catch (e) {
    console.error(e);
  }
};

const saveSettings = async () => {
  try {
    await notificationApi.updateSettings(settings.value);
    savedMsg.value = '设置已保存';
    setTimeout(() => {
      savedMsg.value = '';
    }, 2000);
  } catch (e) {
    console.error(e);
    alert('保存失败');
  }
};
</script>

<style scoped>
.settings-container {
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

.settings-box {
  background: white;
  margin: 20px;
  padding: 20px;
  border-radius: 8px;
}

.settings-group {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.setting-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 15px;
  background: #f5f5f5;
  border-radius: 6px;
}

.setting-info {
  display: flex;
  flex-direction: column;
}

.setting-name {
  font-weight: 500;
  color: #333;
}

.setting-desc {
  font-size: 12px;
  color: #999;
  margin-top: 4px;
}

.setting-item input[type="checkbox"] {
  width: 20px;
  height: 20px;
  cursor: pointer;
}

.saved-msg {
  margin-top: 15px;
  padding: 10px;
  background: #e8f5e9;
  color: #2e7d32;
  border-radius: 4px;
  text-align: center;
}
</style>