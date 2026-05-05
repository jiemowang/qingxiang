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
  padding: 10px;
  cursor: pointer;
  /* 触摸优化 */
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
}

.hamburger-icon {
  font-size: 26px;
  color: white;
  display: block;
  line-height: 1;
}

.sidebar-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.6);
  z-index: 998;
  /* 点击关闭优化 */
  cursor: pointer;
}

.sidebar-nav {
  position: fixed;
  top: 0;
  left: -280px;
  width: 280px;
  height: 100%;
  background: #fff;
  z-index: 999;
  transition: left 0.25s ease-out;
  overflow-y: auto;
  box-shadow: 4px 0 20px rgba(0, 0, 0, 0.15);
  /* iOS 滚动优化 */
  -webkit-overflow-scrolling: touch;
}

.sidebar-nav.open {
  left: 0;
}

.sidebar-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  /* 固定头部 */
  position: sticky;
  top: 0;
  z-index: 10;
}

.sidebar-title {
  font-size: 20px;
  font-weight: 600;
}

.close-btn {
  font-size: 24px;
  cursor: pointer;
  padding: 8px;
  line-height: 1;
  opacity: 0.9;
}

.close-btn:hover {
  opacity: 1;
}

.sidebar-content {
  padding: 0;
}

.nav-section {
  padding: 8px 0;
  border-bottom: 1px solid #f0f0f0;
}

.section-title {
  padding: 10px 20px 8px;
  color: #999;
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 0.5px;
}

.sidebar-link {
  display: flex;
  align-items: center;
  padding: 14px 20px;
  color: #333;
  text-decoration: none;
  transition: background 0.15s;
  /* 触摸优化 */
  min-height: 48px;
  touch-action: manipulation;
  -webkit-tap-highlight-color: rgba(102, 126, 234, 0.1);
}

.sidebar-link:active {
  background: #f0f0f0;
}

.sidebar-link.router-link-active {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.sidebar-link.router-link-active .link-icon {
  filter: none;
}

.link-icon {
  margin-right: 12px;
  font-size: 20px;
  width: 24px;
  text-align: center;
}

.sidebar-badge {
  margin-left: auto;
  background: #ff6b6b;
  color: white;
  font-size: 12px;
  padding: 3px 8px;
  border-radius: 12px;
  min-width: 24px;
  text-align: center;
  font-weight: 600;
}

.logout-btn {
  display: flex;
  align-items: center;
  width: 100%;
  padding: 14px 20px;
  background: #f8f8f8;
  border: none;
  color: #ff4757;
  font-size: 16px;
  cursor: pointer;
  text-align: left;
  min-height: 48px;
  font-weight: 500;
  touch-action: manipulation;
}

.logout-btn:active {
  background: #f0f0f0;
}

/* 移动端显示 */
@media (max-width: 768px) {
  .mobile-menu-btn {
    display: flex;
    align-items: center;
    justify-content: center;
  }
}
</style>