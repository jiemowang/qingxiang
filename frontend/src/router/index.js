import { createRouter, createWebHistory } from 'vue-router';
import { userStore } from '../stores/user';

const routes = [
  {
    path: '/',
    name: 'Home',
    component: () => import('../views/Home.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/login',
    name: 'Login',
    component: () => import('../views/Login.vue')
  },
  {
    path: '/post/:id',
    name: 'PostDetail',
    component: () => import('../views/PostDetail.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/new-post',
    name: 'NewPost',
    component: () => import('../views/NewPost.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/categories',
    name: 'Categories',
    component: () => import('../views/Categories.vue'),
    meta: { requiresAuth: true, requiresAdmin: true }
  },
  {
    path: '/edit-post/:id',
    name: 'EditPost',
    component: () => import('../views/EditPost.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/my-posts',
    name: 'MyPosts',
    component: () => import('../views/MyPosts.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/users',
    name: 'UserManage',
    component: () => import('../views/UserManage.vue'),
    meta: { requiresAuth: true, requiresAdmin: true }
  },
  {
    path: '/alerts',
    name: 'Alerts',
    component: () => import('../views/Alerts.vue'),
    meta: { requiresAuth: true, requiresAdmin: true }
  },
  {
    path: '/trash',
    name: 'Trash',
    component: () => import('../views/Trash.vue'),
    meta: { requiresAuth: true, requiresAdmin: true }
  },
  {
    path: '/sensitive',
    name: 'Sensitive',
    component: () => import('../views/Sensitive.vue'),
    meta: { requiresAuth: true, requiresAdmin: true }
  },
  {
    path: '/notifications',
    name: 'Notifications',
    component: () => import('../views/Notifications.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/favorites',
    name: 'Favorites',
    component: () => import('../views/Favorites.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/profile',
    name: 'UserProfile',
    component: () => import('../views/UserProfile.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/sentiment',
    name: 'Sentiment',
    component: () => import('../views/Sentiment.vue'),
    meta: { requiresAuth: true, requiresAdmin: true }
  },
  {
    path: '/reports',
    name: 'Reports',
    component: () => import('../views/Reports.vue'),
    meta: { requiresAuth: true, requiresAdmin: true }
  },
  {
    path: '/points',
    name: 'Points',
    component: () => import('../views/Points.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/stats',
    name: 'Stats',
    component: () => import('../views/Stats.vue'),
    meta: { requiresAuth: true, requiresAdmin: true }
  },
  {
    path: '/broadcast',
    name: 'AdminBroadcast',
    component: () => import('../views/AdminBroadcast.vue'),
    meta: { requiresAuth: true, requiresAdmin: true }
  },
  {
    path: '/notification-settings',
    name: 'NotificationSettings',
    component: () => import('../views/NotificationSettings.vue'),
    meta: { requiresAuth: true }
  },
  // ====== 知识库路由 ======
  {
    path: '/knowledge',
    name: 'KnowledgeList',
    component: () => import('../views/KnowledgeList.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/knowledge/:id',
    name: 'KnowledgeDetail',
    component: () => import('../views/KnowledgeDetail.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/knowledge/new',
    name: 'NewKnowledge',
    component: () => import('../views/NewKnowledge.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/knowledge/edit/:id',
    name: 'EditKnowledge',
    component: () => import('../views/EditKnowledge.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/knowledge/categories',
    name: 'KnowledgeCategories',
    component: () => import('../views/KnowledgeCategories.vue'),
    meta: { requiresAuth: true, requiresAdmin: true }
  },
  {
    path: '/knowledge/favorites',
    name: 'KnowledgeFavorites',
    component: () => import('../views/KnowledgeFavorites.vue'),
    meta: { requiresAuth: true }
  },
  // ====== 投票路由 ======
  {
    path: '/votes',
    name: 'VoteList',
    component: () => import('../views/VoteList.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/votes/new',
    name: 'NewVote',
    component: () => import('../views/NewVote.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/votes/:id',
    name: 'VoteDetail',
    component: () => import('../views/VoteDetail.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/votes/edit/:id',
    name: 'EditVote',
    component: () => import('../views/EditVote.vue'),
    meta: { requiresAuth: true }
  },
  // ====== 直播路由 ======
  {
    path: '/lives',
    name: 'LiveList',
    component: () => import('../views/LiveList.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/lives/new',
    name: 'NewLive',
    component: () => import('../views/NewLive.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/lives/:id',
    name: 'LiveDetail',
    component: () => import('../views/LiveDetail.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/lives/edit/:id',
    name: 'EditLive',
    component: () => import('../views/EditLive.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/lives/:id/stats',
    name: 'LiveStats',
    component: () => import('../views/LiveStats.vue'),
    meta: { requiresAuth: true }
  }
];

const router = createRouter({
  history: createWebHistory(),
  routes
});

// 路由守卫
router.beforeEach((to, from, next) => {
  // 加载用户状态
  userStore.loadUser();

  if (to.meta.requiresAuth && !userStore.state.isLoggedIn) {
    next('/login');
  } else if (to.meta.requiresAdmin && !userStore.isAdmin()) {
    next('/');
  } else {
    next();
  }
});

export default router;