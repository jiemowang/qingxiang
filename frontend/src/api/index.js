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

// ========== 舆情监控相关 ==========
export const sentimentApi = {
  getKeywords: () => api.get('/sentiment/keywords'),
  createKeyword: (data) => api.post('/sentiment/keywords', data),
  updateKeyword: (id, data) => api.put(`/sentiment/keywords/${id}`, data),
  deleteKeyword: (id) => api.delete(`/sentiment/keywords/${id}`),
  getPosts: (params) => api.get('/sentiment/posts', { params }),
  getPostDetail: (id) => api.get(`/sentiment/posts/${id}`),
  processPost: (id, data) => api.put(`/sentiment/posts/${id}/process`, data),
  getStats: () => api.get('/sentiment/stats')
};

// ========== 举报相关 ==========
export const reportApi = {
  submit: (data) => api.post('/reports', data),
  getList: (params) => api.get('/reports', { params }),
  getDetail: (id) => api.get(`/reports/${id}`),
  process: (id, data) => api.put(`/reports/${id}/process`, data),
  getMyReports: () => api.get('/reports/my'),
  getStats: () => api.get('/reports/stats')
};

// ========== 文件上传相关 ==========
export const attachmentApi = {
  uploadImage: (file, relatedType, relatedId) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('related_type', relatedType);
    if (relatedId) formData.append('related_id', relatedId);
    return api.post('/attachments/images', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  },
  uploadFile: (file, relatedType, relatedId) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('related_type', relatedType);
    if (relatedId) formData.append('related_id', relatedId);
    return api.post('/attachments/files', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  },
  getList: (relatedType, relatedId) => api.get('/attachments', { params: { related_type: relatedType, related_id: relatedId } }),
  delete: (id) => api.delete(`/attachments/${id}`),
  getStats: () => api.get('/attachments/stats')
};

// ========== 积分相关 ==========
export const pointsApi = {
  getMe: () => api.get('/points/me'),
  getTransactions: (params) => api.get('/points/transactions', { params }),
  getRanking: (params) => api.get('/points/ranking', { params }),
  getLevels: () => api.get('/points/levels'),
  getRules: () => api.get('/points/rules'),
  updateRule: (actionType, data) => api.put(`/points/rules/${actionType}`, data),
  adjust: (data) => api.post('/points/adjust', data),
  getToday: () => api.get('/points/today')
};

// ========== 统计相关 ==========
export const statsApi = {
  getOverview: () => api.get('/stats/overview'),
  getPostTrend: (params) => api.get('/stats/posts/trend', { params }),
  getUserTrend: (params) => api.get('/stats/users/trend', { params }),
  getPopularPosts: (params) => api.get('/stats/posts/popular', { params }),
  getActiveUsers: (params) => api.get('/stats/users/active', { params }),
  getCategories: () => api.get('/stats/categories'),
  export: () => api.get('/stats/export')
};

export default api;