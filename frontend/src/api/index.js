import axios from 'axios';

const API_BASE = 'http://localhost:3001/api';

// 获取当前用户ID
const getUserId = () => localStorage.getItem('userId');

// 创建axios实例，自动添加用户ID header
const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'x-user-id': getUserId()
  }
});

// 每次请求前更新header
api.interceptors.request.use(config => {
  config.headers['x-user-id'] = getUserId();
  return config;
});

// ========== 认证相关 ==========
export const authApi = {
  login: (username) => api.post('/auth/login', { username }),
  getMe: () => api.get('/auth/me'),
  getUsers: () => api.get('/auth/users')
};

// ========== 版块相关 ==========
export const categoryApi = {
  getAll: () => api.get('/categories'),
  getOne: (id) => api.get(`/categories/${id}`),
  create: (data) => api.post('/categories', data),
  update: (id, data) => api.put(`/categories/${id}`, data),
  delete: (id) => api.delete(`/categories/${id}`)
};

// ========== 帖子相关 ==========
export const postApi = {
  getList: (params) => api.get('/posts', { params }),
  getOne: (id) => api.get(`/posts/${id}`),
  getByUser: (userId, params) => api.get(`/posts/user/${userId}`, { params }),
  create: (data) => api.post('/posts', data),
  update: (id, data) => api.put(`/posts/${id}`, data),
  delete: (id) => api.delete(`/posts/${id}`),
  getTrash: () => api.get('/posts/trash'),
  restore: (id) => api.put(`/posts/${id}/restore`),
  permanentDelete: (id) => api.delete(`/posts/${id}/permanent`)
};

// ========== 评论相关 ==========
export const commentApi = {
  getByPost: (postId) => api.get(`/comments/post/${postId}`),
  getByUser: (userId) => api.get(`/comments/user/${userId}`),
  create: (data) => api.post('/comments', data),
  delete: (id) => api.delete(`/comments/${id}`)
};

// ========== 点赞相关 ==========
export const likeApi = {
  like: (targetType, targetId) => api.post('/likes', { target_type: targetType, target_id: targetId }),
  unlike: (targetType, targetId) => api.delete('/likes', { data: { target_type: targetType, target_id: targetId } }),
  check: (targetType, targetId) => api.get('/likes/check', { params: { target_type: targetType, target_id: targetId } })
};

// ========== 用户管理相关 ==========
export const userApi = {
  getAll: () => api.get('/users'),
  getMe: () => api.get('/users/me'),
  setBan: (userId, isBanned) => api.put(`/users/${userId}/ban`, { is_banned: isBanned })
};

// ========== 管理员相关 ==========
export const adminApi = {
  getHotPosts: () => api.get('/admin/hot'),
  getAlerts: () => api.get('/admin/alerts')
};

// ========== 敏感词管理相关 ==========
export const sensitiveApi = {
  getAll: () => api.get('/sensitive'),
  add: (word) => api.post('/sensitive', { word }),
  delete: (id) => api.delete(`/sensitive/${id}`),
  getPending: () => api.get('/sensitive/pending'),
  approve: (postId) => api.put(`/sensitive/approve/${postId}`),
  reject: (postId) => api.put(`/sensitive/reject/${postId}`)
};

// ========== 通知相关 ==========
export const notificationApi = {
  getList: (params) => api.get('/notifications', { params }),
  getUnreadCount: () => api.get('/notifications/unread-count'),
  markAsRead: (id) => api.put(`/notifications/${id}/read`),
  markAllAsRead: () => api.put('/notifications/read-all')
};

// ========== 收藏相关 ==========
export const favoriteApi = {
  getList: () => api.get('/favorites'),
  check: (postId) => api.get(`/favorites/check/${postId}`),
  add: (postId) => api.post('/favorites', { post_id: postId }),
  remove: (postId) => api.delete(`/favorites/${postId}`)
};

export default api;