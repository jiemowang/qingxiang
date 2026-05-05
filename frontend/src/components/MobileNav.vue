<template>
  <!-- 移动端汉堡菜单按钮 -->
  <div class="mobile-menu-btn" @click="toggleMenu">
    <span class="hamburger-icon">☰</span>
  </div>

  <!-- 侧边栏遮罩 -->
  <div v-if="showMenu" class="sidebar-overlay" @click="closeMenu"></div>

  <!-- 侧边栏导航 -->
  <div :class="['sidebar-nav', { open: showMenu }]">
    <div class="sidebar-header">
      <span class="sidebar-title">导航</span>
      <span class="close-btn" @click="closeMenu">✕</span>
    </div>

    <div class="sidebar-content">
      <!-- 主导航 -->
      <div class="nav-section">
        <div class="section-title">主要功能</div>
        <router-link to="/" class="sidebar-link" @click="closeMenu">
          <span class="link-icon">🏠</span> 首页
        </router-link>
        <router-link to="/knowledge" class="sidebar-link" @click="closeMenu">
          <span class="link-icon">📚</span> 知识库
        </router-link>
        <router-link to="/votes" class="sidebar-link" @click="closeMenu">
          <span class="link-icon">🗳️</span> 投票
        </router-link>
        <router-link to="/lives" class="sidebar-link" @click="closeMenu">
          <span class="link-icon">📺</span> 直播
        </router-link>
      </div>

      <!-- 个人功能 -->
      <div class="nav-section">
        <div class="section-title">我的</div>
        <router-link to="/my-posts" class="sidebar-link" @click="closeMenu">
          <span class="link-icon">📝</span> 我的帖子
        </router-link>
        <router-link to="/favorites" class="sidebar-link" @click="closeMenu">
          <span class="link-icon">⭐</span> 我的收藏
        </router-link>
        <router-link to="/points" class="sidebar-link" @click="closeMenu">
          <span class="link-icon">🏆</span> 积分中心
        </router-link>
        <router-link to="/notifications" class="sidebar-link" @click="closeMenu">
          <span class="link-icon">🔔</span> 通知
          <span v-if="unreadCount > 0" class="sidebar-badge">
            {{ unreadCount > 99 ? '99+' : unreadCount }}
          </span>
        </router-link>
        <router-link to="/profile" class="sidebar-link" @click="closeMenu">
          <span class="link-icon">👤</span> 个人主页
        </router-link>
      </div>

      <!-- 管理员功能 -->
      <div v-if="isAdmin" class="nav-section">
        <div class="section-title">管理功能</div>
        <router-link to="/categories" class="sidebar-link" @click="closeMenu">
          <span class="link-icon">📁</span> 版块管理
        </router-link>
        <router-link to="/users" class="sidebar-link" @click="closeMenu">
          <span class="link-icon">👥</span> 用户管理
        </router-link>
        <router-link to="/alerts" class="sidebar-link" @click="closeMenu">
          <span class="link-icon">⚠️</span> 热帖预警
        </router-link>
        <router-link to="/sentiment" class="sidebar-link" @click="closeMenu">
          <span class="link-icon">📊</span> 舆情监控
        </router-link>
        <router-link to="/reports" class="sidebar-link" @click="closeMenu">
          <span class="link-icon">🚨</span> 举报管理
        </router-link>
        <router-link to="/stats" class="sidebar-link" @click="closeMenu">
          <span class="link-icon">📈</span> 数据统计
        </router-link>
        <router-link to="/trash" class="sidebar-link" @click="closeMenu">
          <span class="link-icon">🗑️</span> 回收站
        </router-link>
        <router-link to="/sensitive" class="sidebar-link" @click="closeMenu">
          <span class="link-icon">🛡️</span> 敏感词
        </router-link>
        <router-link to="/broadcast" class="sidebar-link" @click="closeMenu">
          <span class="link-icon">📢</span>发布公告
        </router-link>
      </div>

      <!-- 退出按钮 -->
      <div class="nav-section">
        <button class="logout-btn" @click="handleLogout">
          <span class="link-icon">🚪</span> 退出登录
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue';
import { useRouter } from 'vue-router';
import { userStore } from '../stores/user';

const props = defineProps({
  unreadCount: {
    type: Number,
    default: 0
  }
});

const router = useRouter();
const showMenu = ref(false);
const isAdmin = computed(() => userStore.isAdmin());

const toggleMenu = () => {
  showMenu.value = !showMenu.value;
};

const closeMenu = () => {
  showMenu.value = false;
};

const handleLogout = () => {
  closeMenu();
  userStore.clearUser();
  router.push('/login');
};
</script>

<style scoped>
.mobile-menu-btn {
  display: none;
  padding: 8px;
  cursor: pointer;
}

.hamburger-icon {
  font-size: 24px;
  color: #333;
}

.sidebar-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.5);
  z-index: 998;
}

.sidebar-nav {
  position: fixed;
  top: 0;
  left: -280px;
  width: 280px;
  height: 100%;
  background: white;
  z-index: 999;
  transition: left 0.3s ease;
  overflow-y: auto;
  box-shadow: 2px 0 10px rgba(0, 0, 0, 0.1);
}

.sidebar-nav.open {
  left: 0;
}

.sidebar-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 15px 20px;
  background: #667eea;
  color: white;
}

.sidebar-title {
  font-size: 18px;
  font-weight: bold;
}

.close-btn {
  font-size: 20px;
  cursor: pointer;
  padding: 5px;
}

.sidebar-content {
  padding: 10px 0;
}

.nav-section {
  padding: 10px 0;
  border-bottom: 1px solid #f0f0f0;
}

.section-title {
  padding: 5px 20px;
  color: #999;
  font-size: 12px;
  font-weight: bold;
}

.sidebar-link {
  display: flex;
  align-items: center;
  padding: 12px 20px;
  color: #333;
  text-decoration: none;
  transition: background 0.2s;
}

.sidebar-link:hover {
  background: #f5f5f5;
}

.sidebar-link.router-link-active {
  background: #667eea;
  color: white;
}

.link-icon {
  margin-right: 10px;
  font-size: 18px;
}

.sidebar-badge {
  margin-left: auto;
  background: #ff6b6b;
  color: white;
  font-size: 11px;
  padding: 2px 6px;
  border-radius: 10px;
  min-width: 20px;
  text-align: center;
}

.logout-btn {
  display: flex;
  align-items: center;
  width: 100%;
  padding: 12px 20px;
  background: none;
  border: none;
  color: #333;
  font-size: 15px;
  cursor: pointer;
  text-align: left;
}

.logout-btn:hover {
  background: #f5f5f5;
}

/* 移动端显示 */
@media (max-width: 768px) {
  .mobile-menu-btn {
    display: flex;
  }
}
</style>