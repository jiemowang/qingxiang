import axios from 'axios';

const baseURL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

// 获取当前用户ID
const getUserId = () => localStorage.getItem('userId');

// 创建axios实例，自动添加用户ID header
const api = axios.create({
  baseURL,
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
  updateMe: (data) => api.put('/users/me', data),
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
  markAllAsRead: () => api.put('/notifications/read-all'),
  // 系统全员通知（管理员）
  broadcast: (data) => api.post('/notifications/broadcast', data),
  getBroadcastHistory: () => api.get('/notifications/broadcast/history'),
  // 通知设置
  getSettings: () => api.get('/notifications/settings'),
  updateSettings: (data) => api.put('/notifications/settings', data)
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
  deletePost: (postId) => api.delete(`/posts/${postId}`), // 删除帖子本身
  getStats: () => api.get('/sentiment/stats'),
  // 阈值管理
  getThresholds: () => api.get('/sentiment/thresholds'),
  updateThreshold: (type, data) => api.put(`/sentiment/thresholds/${type}`, data)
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
  export: () => api.get('/stats/export', { responseType: 'blob' })
};

// ========== 知识库相关 ==========
export const knowledgeApi = {
  // 分类管理
  getCategories: () => api.get('/knowledge/categories'),
  createCategory: (data) => api.post('/knowledge/categories', data),
  updateCategory: (id, data) => api.put(`/knowledge/categories/${id}`, data),
  deleteCategory: (id) => api.delete(`/knowledge/categories/${id}`),
  // 文档管理
  getDocs: (params) => api.get('/knowledge/docs', { params }),
  getDoc: (id) => api.get(`/knowledge/docs/${id}`),
  createDoc: (data) => api.post('/knowledge/docs', data),
  updateDoc: (id, data) => api.put(`/knowledge/docs/${id}`, data),
  deleteDoc: (id) => api.delete(`/knowledge/docs/${id}`),
  // 版本历史
  getVersions: (id) => api.get(`/knowledge/docs/${id}/versions`),
  getVersion: (id, v) => api.get(`/knowledge/docs/${id}/versions/${v}`),
  restoreVersion: (id, v) => api.put(`/knowledge/docs/${id}/restore/${v}`),
  // 点赞
  likeDoc: (id) => api.post(`/knowledge/docs/${id}/like`),
  unlikeDoc: (id) => api.delete(`/knowledge/docs/${id}/like`),
  // 评论
  getComments: (id) => api.get(`/knowledge/docs/${id}/comments`),
  createComment: (id, data) => api.post(`/knowledge/docs/${id}/comments`, data),
  deleteComment: (id) => api.delete(`/knowledge/comments/${id}`),
  // 收藏
  getFavorites: () => api.get('/knowledge/favorites'),
  checkFavorite: (docId) => api.get(`/knowledge/favorites/check/${docId}`),
  addFavorite: (docId) => api.post('/knowledge/favorites', { doc_id: docId }),
  removeFavorite: (docId) => api.delete(`/knowledge/favorites/${docId}`),
  // 标签
  getTags: () => api.get('/knowledge/tags'),
  createTag: (data) => api.post('/knowledge/tags', data),
  deleteTag: (id) => api.delete(`/knowledge/tags/${id}`),
  // 权限
  getPermissions: (id) => api.get(`/knowledge/docs/${id}/permissions`),
  addPermission: (id, data) => api.post(`/knowledge/docs/${id}/permissions`, data),
  removePermission: (id, userId) => api.delete(`/knowledge/docs/${id}/permissions/${userId}`),
  // 统计
  getStats: () => api.get('/knowledge/stats')
};

// ========== 投票相关 ==========
export const voteApi = {
  getVotes: (params) => api.get('/votes', { params }),
  getVote: (id) => api.get(`/votes/${id}`),
  createVote: (data) => api.post('/votes', data),
  submitVote: (id, optionIds) => api.post(`/votes/${id}/vote`, { option_ids: optionIds }),
  getResults: (id) => api.get(`/votes/${id}/results`),
  updateVote: (id, data) => api.put(`/votes/${id}`, data),
  deleteVote: (id) => api.delete(`/votes/${id}`),
  closeVote: (id) => api.put(`/votes/${id}/close`),
  extendVote: (id, deadline) => api.put(`/votes/${id}/extend`, { deadline }),
  exportVote: (id) => api.get(`/votes/${id}/export`, { responseType: 'blob' })
};

// ========== 直播相关 ==========
export const liveApi = {
  getLives: (params) => api.get('/lives', { params }),
  getLive: (id) => api.get(`/lives/${id}`),
  createLive: (data) => api.post('/lives', data),
  updateLive: (id, data) => api.put(`/lives/${id}`, data),
  deleteLive: (id) => api.delete(`/lives/${id}`),
  startLive: (id) => api.put(`/lives/${id}/start`),
  endLive: (id) => api.put(`/lives/${id}/end`),
  reserveLive: (id) => api.post(`/lives/${id}/reserve`),
  cancelReserve: (id) => api.delete(`/lives/${id}/reserve`),
  getChats: (id, params) => api.get(`/lives/${id}/chats`, { params }),
  getStats: (id) => api.get(`/lives/${id}/stats`)
};

export default api;