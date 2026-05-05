<template>
  <div class="user-profile-container">
    <!-- 头部导航 -->
    <header class="header">
      <router-link to="/" class="back-link">← 返回首页</router-link>
      <h1>个人主页</h1>
      <div class="user-info">
        <span>{{ userInfo?.nickname }}</span>
      </div>
    </header>

    <!-- 用户信息卡片 -->
    <div class="profile-card">
      <div class="avatar-wrapper" @click="showAvatarUpload = true">
        <img v-if="userInfo?.avatar && userInfo.avatar !== '/default-avatar.png'" :src="userInfo.avatar" class="avatar-img" />
        <div v-else class="avatar">{{ userInfo?.nickname?.[0] }}</div>
        <div class="avatar-edit-tip">更换头像</div>
      </div>
      <div class="profile-info">
        <div class="nickname-row">
          <span class="nickname">{{ userInfo?.nickname }}</span>
          <button class="edit-btn" @click="showNicknameEdit = true">编辑</button>
        </div>
        <div class="username">账号：{{ userInfo?.username }}</div>
        <div class="role-tag">{{ userInfo?.role === 'admin' ? '管理员' : '普通用户' }}</div>
      </div>
    </div>

    <!-- 积分信息 -->
    <div class="points-card" v-if="pointsInfo">
      <div class="points-item">
        <div class="points-value">{{ pointsInfo.total_points }}</div>
        <div class="points-label">积分</div>
      </div>
      <div class="points-item">
        <div class="points-value">{{ pointsInfo.level_name }}</div>
        <div class="points-label">等级</div>
      </div>
      <router-link to="/points" class="points-link">查看详情 →</router-link>
    </div>

    <!-- 统计数据 -->
    <div class="stats-card">
      <div class="stat-item" @click="currentTab = 'posts'">
        <div class="stat-count">{{ postsCount }}</div>
        <div class="stat-label">发帖</div>
      </div>
      <div class="stat-item" @click="currentTab = 'comments'">
        <div class="stat-count">{{ commentsCount }}</div>
        <div class="stat-label">评论</div>
      </div>
      <div class="stat-item" @click="currentTab = 'favorites'">
        <div class="stat-count">{{ favoritesCount }}</div>
        <div class="stat-label">收藏</div>
      </div>
    </div>

    <!-- Tab切换 -->
    <div class="tab-bar">
      <span :class="['tab-item', { active: currentTab === 'posts' }]" @click="currentTab = 'posts'">我的帖子</span>
      <span :class="['tab-item', { active: currentTab === 'comments' }]" @click="currentTab = 'comments'">我的评论</span>
      <span :class="['tab-item', { active: currentTab === 'favorites' }]" @click="currentTab = 'favorites'">我的收藏</span>
    </div>

    <!-- 内容列表 -->
    <div class="content-list">
      <!-- 我的帖子 -->
      <div v-if="currentTab === 'posts'" class="tab-content">
        <div v-if="loadingPosts" class="loading">加载中...</div>
        <div v-else-if="myPosts.length === 0" class="empty">暂无帖子</div>
        <div v-else>
          <div v-for="post in myPosts" :key="post.id" class="list-item" @click="goToPost(post.id)">
            <div class="item-title">
              <span v-if="post.is_top" class="top-tag">置顶</span>
              <span v-if="post.is_featured" class="featured-tag">精华</span>
              {{ post.title }}
            </div>
            <div class="item-meta">
              <span>{{ post.category_name }}</span>
              <span>{{ formatDate(post.created_at) }}</span>
              <span>浏览 {{ post.view_count }}</span>
              <span>评论 {{ post.comment_count }}</span>
              <span>点赞 {{ post.like_count }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 我的评论 -->
      <div v-if="currentTab === 'comments'" class="tab-content">
        <div v-if="loadingComments" class="loading">加载中...</div>
        <div v-else-if="myComments.length === 0" class="empty">暂无评论</div>
        <div v-else>
          <div v-for="comment in myComments" :key="comment.id" class="list-item" @click="goToPost(comment.post_id)">
            <div class="item-excerpt">{{ comment.content }}</div>
            <div class="item-meta">
              <span>帖子：{{ comment.post_title }}</span>
              <span>{{ formatDate(comment.created_at) }}</span>
              <span>点赞 {{ comment.like_count }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 我的收藏 -->
      <div v-if="currentTab === 'favorites'" class="tab-content">
        <div v-if="loadingFavorites" class="loading">加载中...</div>
        <div v-else-if="myFavorites.length === 0" class="empty">暂无收藏</div>
        <div v-else>
          <div v-for="item in myFavorites" :key="item.id" class="list-item" @click="goToPost(item.post_id)">
            <div class="item-title">
              <span v-if="item.is_top" class="top-tag">置顶</span>
              <span v-if="item.is_featured" class="featured-tag">精华</span>
              {{ item.title }}
            </div>
            <div class="item-meta">
              <span>{{ item.category_name }}</span>
              <span>作者：{{ item.author_name }}</span>
              <span>{{ formatDate(item.created_at) }}</span>
              <span>收藏于 {{ formatDate(item.favorited_at) }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 编辑昵称弹窗 -->
    <div v-if="showNicknameEdit" class="modal" @click.self="showNicknameEdit = false">
      <div class="modal-content">
        <h3>修改昵称</h3>
        <input
          v-model="newNickname"
          placeholder="请输入新昵称（2-20字符）"
          maxlength="20"
        />
        <div class="modal-actions">
          <button @click="showNicknameEdit = false" class="cancel-btn">取消</button>
          <button @click="updateNickname" class="save-btn" :disabled="newNickname.length < 2">保存</button>
        </div>
      </div>
    </div>

    <!-- 上传头像弹窗 -->
    <div v-if="showAvatarUpload" class="modal" @click.self="showAvatarUpload = false">
      <div class="modal-content">
        <h3>更换头像</h3>
        <div class="avatar-upload-area" @click="triggerAvatarSelect">
          <img v-if="previewAvatar" :src="previewAvatar" class="preview-img" />
          <div v-else class="upload-placeholder">
            <p>点击选择图片</p>
            <p class="hint">支持 JPG、PNG，最大 2MB</p>
          </div>
        </div>
        <input ref="avatarInput" type="file" accept="image/*" @change="handleAvatarSelect" style="display: none" />
        <div class="modal-actions">
          <button @click="triggerAvatarSelect" class="select-btn">选择图片</button>
          <button @click="showAvatarUpload = false" class="cancel-btn">取消</button>
          <button @click="uploadAvatar" class="save-btn" :disabled="!selectedAvatarFile || uploadingAvatar">
            {{ uploadingAvatar ? '上传中...' : '保存' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue';
import { useRouter } from 'vue-router';
import { postApi, commentApi, favoriteApi, userApi, attachmentApi, pointsApi } from '../api';
import { userStore } from '../stores/user';

const router = useRouter();
const user = computed(() => userStore.state.user);

const userInfo = ref(null);
const pointsInfo = ref(null);
const currentTab = ref('posts');
const myPosts = ref([]);
const myComments = ref([]);
const myFavorites = ref([]);
const loadingPosts = ref(false);
const loadingComments = ref(false);
const loadingFavorites = ref(false);

const postsCount = ref(0);
const commentsCount = ref(0);
const favoritesCount = ref(0);

// 编辑昵称
const showNicknameEdit = ref(false);
const newNickname = ref('');

// 上传头像
const showAvatarUpload = ref(false);
const previewAvatar = ref('');
const selectedAvatarFile = ref(null);
const uploadingAvatar = ref(false);
const avatarInput = ref(null);

onMounted(async () => {
  await loadUserInfo();
  await loadPointsInfo();
  await loadMyPosts();
  await loadMyComments();
  await loadMyFavorites();
});

const loadUserInfo = async () => {
  try {
    const res = await userApi.getMe();
    userInfo.value = res.data;
    newNickname.value = res.data.nickname;
    // 同步更新 userStore
    userStore.setUser(res.data);
  } catch (e) {
    console.error(e);
  }
};

const loadPointsInfo = async () => {
  try {
    const res = await pointsApi.getMe();
    pointsInfo.value = res.data.data;
  } catch (e) {
    console.error(e);
  }
};

const loadMyPosts = async () => {
  loadingPosts.value = true;
  try {
    const res = await postApi.getByUser(userInfo.value?.id || user.value?.id);
    myPosts.value = res.data.posts || [];
    postsCount.value = res.data.total || myPosts.value.length;
  } catch (e) {
    console.error(e);
  }
  loadingPosts.value = false;
};

const loadMyComments = async () => {
  loadingComments.value = true;
  try {
    const res = await commentApi.getByUser(userInfo.value?.id || user.value?.id);
    myComments.value = res.data;
    commentsCount.value = myComments.value.length;
  } catch (e) {
    console.error(e);
  }
  loadingComments.value = false;
};

const loadMyFavorites = async () => {
  loadingFavorites.value = true;
  try {
    const res = await favoriteApi.getList();
    myFavorites.value = res.data;
    favoritesCount.value = myFavorites.value.length;
  } catch (e) {
    console.error(e);
  }
  loadingFavorites.value = false;
};

const updateNickname = async () => {
  if (newNickname.value.length < 2) return;
  try {
    const res = await userApi.updateMe({ nickname: newNickname.value });
    userInfo.value = res.data.data;
    userStore.setUser(res.data.data);
    showNicknameEdit.value = false;
  } catch (e) {
    if (e.response?.data?.error) {
      alert(e.response.data.error);
    } else {
      alert('修改失败');
    }
  }
};

const handleAvatarSelect = (e) => {
  const file = e.target.files[0];
  if (!file) return;

  if (!file.type.startsWith('image/')) {
    alert('请选择图片文件');
    return;
  }
  if (file.size > 2 * 1024 * 1024) {
    alert('图片大小不能超过 2MB');
    return;
  }

  selectedAvatarFile.value = file;
  previewAvatar.value = URL.createObjectURL(file);
};

const triggerAvatarSelect = () => {
  if (avatarInput.value) {
    avatarInput.value.click();
  }
};

const uploadAvatar = async () => {
  if (!selectedAvatarFile.value) return;
  uploadingAvatar.value = true;

  try {
    // 上传头像图片
    const uploadRes = await attachmentApi.uploadImage(selectedAvatarFile.value, 'avatar');
    console.log('Upload result:', uploadRes);
    if (!uploadRes.data || !uploadRes.data.success) {
      throw new Error('图片上传失败');
    }

    // 更新用户头像 URL
    const avatarUrl = uploadRes.data.data.url;
    console.log('Avatar URL:', avatarUrl);

    const res = await userApi.updateMe({ avatar: avatarUrl });
    console.log('Update result:', res);

    if (!res.data || !res.data.success) {
      throw new Error('头像更新失败');
    }

    userInfo.value = res.data.data;
    userStore.setUser(res.data.data);

    showAvatarUpload.value = false;
    previewAvatar.value = '';
    selectedAvatarFile.value = null;
    alert('头像已更换');
  } catch (e) {
    console.error('Upload avatar error:', e);
    alert('上传失败：' + (e.response?.data?.error || e.message || '请重试'));
  } finally {
    uploadingAvatar.value = false;
  }
};

const goToPost = (postId) => {
  router.push(`/post/${postId}`);
};

const formatDate = (dateStr) => {
  const date = new Date(dateStr);
  const now = new Date();
  const diff = now - date;
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return '刚刚';
  if (minutes < 60) return `${minutes}分钟前`;
  if (hours < 24) return `${hours}小时前`;
  if (days < 7) return `${days}天前`;
  return date.toLocaleDateString();
};
</script>

<style scoped>
.user-profile-container {
  min-height: 100vh;
  background: #f5f5f5;
}

.header {
  background: white;
  padding: 0 20px;
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: space-between;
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

.user-info span {
  color: #333;
}

.profile-card {
  background: white;
  margin: 20px;
  padding: 20px;
  border-radius: 8px;
  display: flex;
  align-items: center;
}

.avatar {
  width: 80px;
  height: 80px;
  border-radius: 50%;
  background: #667eea;
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: bold;
  font-size: 32px;
}

.avatar-wrapper {
  position: relative;
  cursor: pointer;
}

.avatar-img {
  width: 80px;
  height: 80px;
  border-radius: 50%;
  object-fit: cover;
}

.avatar-edit-tip {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  background: rgba(0, 0, 0, 0.6);
  color: white;
  font-size: 12px;
  text-align: center;
  padding: 4px;
  border-radius: 0 0 40px 40px;
  opacity: 0;
  transition: opacity 0.2s;
}

.avatar-wrapper:hover .avatar-edit-tip {
  opacity: 1;
}

.nickname-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.edit-btn {
  padding: 4px 10px;
  background: #f0f0f0;
  border: 1px solid #ddd;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
}

.edit-btn:hover {
  background: #e8e8e8;
}

.points-card {
  background: white;
  margin: 20px;
  padding: 15px 20px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  gap: 20px;
}

.points-item {
  text-align: center;
}

.points-value {
  font-size: 20px;
  font-weight: 600;
  color: #667eea;
}

.points-label {
  font-size: 12px;
  color: #666;
}

.points-link {
  margin-left: auto;
  color: #667eea;
  text-decoration: none;
  font-size: 13px;
}

.profile-info {
  margin-left: 20px;
}

.nickname {
  font-size: 20px;
  font-weight: 600;
  color: #333;
  margin-bottom: 8px;
}

.username {
  color: #666;
  font-size: 14px;
  margin-bottom: 8px;
}

.role-tag {
  padding: 4px 12px;
  background: #667eea;
  color: white;
  border-radius: 4px;
  font-size: 12px;
}

.stats-card {
  background: white;
  margin: 20px;
  padding: 20px;
  border-radius: 8px;
  display: flex;
  justify-content: space-around;
}

.stat-item {
  text-align: center;
  cursor: pointer;
  padding: 10px;
}

.stat-item:hover {
  background: #f5f5f5;
  border-radius: 8px;
}

.stat-count {
  font-size: 28px;
  font-weight: 600;
  color: #667eea;
}

.stat-label {
  color: #666;
  font-size: 14px;
  margin-top: 5px;
}

.tab-bar {
  background: white;
  margin: 20px;
  padding: 15px;
  border-radius: 8px;
  display: flex;
  gap: 20px;
}

.tab-item {
  padding: 8px 16px;
  border-radius: 6px;
  cursor: pointer;
  color: #666;
}

.tab-item.active {
  background: #667eea;
  color: white;
}

.content-list {
  background: white;
  margin: 20px;
  padding: 20px;
  border-radius: 8px;
}

.tab-content {
  min-height: 200px;
}

.loading, .empty {
  text-align: center;
  padding: 40px;
  color: #666;
}

.list-item {
  padding: 15px;
  border-bottom: 1px solid #eee;
  cursor: pointer;
}

.list-item:hover {
  background: #f5f5f5;
}

.list-item:last-child {
  border-bottom: none;
}

.item-title {
  font-size: 16px;
  color: #333;
  margin-bottom: 8px;
}

.top-tag {
  background: #ff6b6b;
  color: white;
  padding: 2px 6px;
  border-radius: 4px;
  font-size: 12px;
  margin-right: 6px;
}

.featured-tag {
  background: #ffa500;
  color: white;
  padding: 2px 6px;
  border-radius: 4px;
  font-size: 12px;
  margin-right: 6px;
}

.item-excerpt {
  font-size: 14px;
  color: #333;
  margin-bottom: 8px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 500px;
}

.item-meta {
  font-size: 12px;
  color: #999;
  display: flex;
  gap: 15px;
}

/* 弹窗样式 */
.modal {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 100;
}

.modal-content {
  background: white;
  padding: 20px;
  border-radius: 12px;
  width: 350px;
}

.modal-content h3 {
  margin: 0 0 15px;
  text-align: center;
}

.modal-content input {
  width: 100%;
  padding: 10px;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  font-size: 14px;
  margin-bottom: 15px;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

.cancel-btn {
  padding: 8px 16px;
  background: #f0f0f0;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.save-btn {
  padding: 8px 16px;
  background: #667eea;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.save-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.select-btn {
  padding: 8px 16px;
  background: #f0f0f0;
  border: 1px solid #ddd;
  border-radius: 4px;
  cursor: pointer;
}

.avatar-upload-area {
  width: 150px;
  height: 150px;
  margin: 0 auto 15px;
  border: 2px dashed #e0e0e0;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  overflow: hidden;
}

.preview-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.upload-placeholder {
  text-align: center;
  color: #666;
}

.upload-placeholder p {
  margin: 5px 0;
}

.upload-placeholder .hint {
  font-size: 12px;
  color: #999;
}

/* 移动端适配 - 全面优化 */
@media (max-width: 768px) {
  .user-profile-container {
    overflow-x: hidden;
  }

  .header {
    height: 56px;
    padding: 0 12px;
    position: sticky;
    top: 0;
    z-index: 100;
  }

  .header h1 {
    font-size: 18px;
  }

  .back-link {
    font-size: 15px;
  }

  .profile-card {
    margin: 12px;
    padding: 20px;
    flex-wrap: wrap;
    text-align: center;
    border-radius: 12px;
  }

  .avatar-wrapper {
    margin: 0 auto;
  }

  .avatar, .avatar-img {
    width: 72px;
    height: 72px;
    font-size: 28px;
  }

  .avatar-edit-tip {
    font-size: 13px;
    padding: 6px;
  }

  .profile-info {
    margin-left: 0;
    width: 100%;
    margin-top: 16px;
  }

  .nickname {
    font-size: 20px;
    margin-bottom: 10px;
  }

  .nickname-row {
    justify-content: center;
    gap: 12px;
  }

  .edit-btn {
    padding: 6px 14px;
    font-size: 14px;
    border-radius: 6px;
  }

  .username {
    font-size: 14px;
  }

  .role-tag {
    padding: 6px 16px;
    font-size: 13px;
    margin-top: 8px;
    display: inline-block;
  }

  .points-card {
    margin: 12px;
    padding: 16px;
    flex-wrap: wrap;
    border-radius: 12px;
    gap: 16px;
  }

  .points-item {
    flex: 1;
    min-width: 80px;
  }

  .points-value {
    font-size: 22px;
  }

  .points-label {
    font-size: 13px;
  }

  .points-link {
    width: 100%;
    text-align: center;
    margin-top: 12px;
    padding: 10px;
    font-size: 15px;
  }

  .stats-card {
    margin: 12px;
    padding: 16px;
    border-radius: 12px;
  }

  .stat-item {
    width: 33%;
    padding: 12px 8px;
  }

  .stat-count {
    font-size: 26px;
  }

  .stat-label {
    font-size: 14px;
    margin-top: 6px;
  }

  .tab-bar {
    margin: 12px;
    padding: 12px;
    border-radius: 12px;
    gap: 8px;
  }

  .tab-item {
    flex: 1;
    text-align: center;
    padding: 10px 8px;
    font-size: 14px;
    border-radius: 8px;
    min-height: 44px;
  }

  .content-list {
    margin: 12px;
    padding: 16px;
    border-radius: 12px;
  }

  .tab-content {
    min-height: 150px;
  }

  .list-item {
    padding: 14px;
    border-radius: 8px;
  }

  .item-title {
    font-size: 16px;
    line-height: 1.4;
  }

  .top-tag, .featured-tag {
    padding: 3px 8px;
    font-size: 11px;
  }

  .item-excerpt {
    max-width: 100%;
    font-size: 14px;
    line-height: 1.5;
    margin-bottom: 10px;
  }

  .item-meta {
    flex-wrap: wrap;
    gap: 10px;
    font-size: 13px;
  }

  .modal-content {
    width: 95%;
    max-width: none;
    padding: 20px;
    border-radius: 16px;
  }

  .modal-content h3 {
    font-size: 18px;
    margin-bottom: 16px;
  }

  .modal-content input {
    padding: 14px;
    font-size: 16px;
    min-height: 48px;
    border-radius: 10px;
    margin-bottom: 16px;
  }

  .modal-actions {
    gap: 12px;
  }

  .cancel-btn, .save-btn, .select-btn {
    padding: 12px 20px;
    min-height: 44px;
    font-size: 15px;
    border-radius: 10px;
  }

  .avatar-upload-area {
    width: 140px;
    height: 140px;
    margin: 0 auto 20px;
    border-radius: 50%;
    border-width: 2px;
  }

  .upload-placeholder p {
    font-size: 15px;
  }

  .upload-placeholder .hint {
    font-size: 13px;
  }
}

/* 超小屏幕 */
@media (max-width: 375px) {
  .profile-card, .points-card, .stats-card, .tab-bar, .content-list {
    margin: 8px;
    padding: 14px;
  }

  .avatar, .avatar-img {
    width: 64px;
    height: 64px;
    font-size: 26px;
  }

  .nickname {
    font-size: 18px;
  }

  .stat-count {
    font-size: 22px;
  }

  .tab-item {
    font-size: 13px;
    padding: 8px 6px;
  }
}
</style>