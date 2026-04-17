<template>
  <div class="post-detail-container">
    <!-- 头部导航 -->
    <header class="header">
      <router-link to="/" class="back-link">← 返回首页</router-link>
      <div class="user-info">
        <span>{{ user?.nickname }}</span>
      </div>
    </header>

    <!-- 帖子详情 -->
    <div class="post-box" v-if="post">
      <div class="post-header">
        <div class="post-avatar">{{ post.author_name[0] }}</div>
        <div class="post-info">
          <h1 class="post-title">
            <span v-if="post.is_top" class="top-tag">置顶</span>
            <span v-if="post.is_featured" class="featured-tag">精华</span>
            {{ post.title }}
          </h1>
          <div class="post-meta">
            <span class="category">{{ post.category_name }}</span>
            <span>{{ post.author_name }}</span>
            <span>{{ formatDate(post.created_at) }}</span>
          </div>
        </div>
      </div>

      <div class="post-body" v-html="formatContent(post.content)"></div>

      <div class="post-actions">
        <button
          :class="['action-btn', { liked: isLiked }]"
          @click="toggleLike"
        >
          {{ isLiked ? '取消点赞' : '点赞' }} ({{ post.like_count }})
        </button>
        <button class="action-btn share-btn" @click="sharePost">
          分享
        </button>
        <span class="view-count">浏览 {{ post.view_count }}</span>
        <span v-if="shareSuccess" class="share-tip">链接已复制</span>

        <!-- 分享弹窗 -->
        <div v-if="showShareModal" class="share-modal">
          <div class="share-modal-content">
            <h3>分享帖子</h3>
            <div class="share-link-box">
              <input type="text" :value="shareLink" readonly @click="$event.target.select()" />
              <button @click="copyLink">复制链接</button>
            </div>
            <p class="share-hint">复制链接后，可在微信、邮件等地方发送给同事</p>
            <button class="close-btn" @click="showShareModal = false">关闭</button>
          </div>
        </div>

        <div class="admin-actions" v-if="canEdit">
          <router-link :to="`/edit-post/${post.id}`" class="edit-btn">编辑</router-link>
          <button v-if="isAdmin" @click="toggleFeatured" :class="['featured-action-btn', { active: post.is_featured }]">
            {{ post.is_featured ? '取消加精' : '加精' }}
          </button>
          <button v-if="isAdmin" @click="toggleTop">
            {{ post.is_top ? '取消置顶' : '置顶' }}
          </button>
          <button @click="deletePost" class="delete-btn">删除</button>
        </div>
      </div>
    </div>

    <!-- 评论列表 -->
    <div class="comments-section">
      <h2>评论 ({{ comments.length }})</h2>

      <!-- 发表评论 -->
      <div class="comment-form">
        <textarea
          v-model="newComment"
          placeholder="发表评论..."
          rows="3"
        ></textarea>
        <div class="comment-options">
          <label class="checkbox-label">
            <input type="checkbox" v-model="isAnonymousComment" />
            <span>匿名评论</span>
          </label>
        </div>
        <button @click="submitComment" :disabled="!newComment.trim()">
          发送
        </button>
      </div>

      <!-- 评论列表 -->
      <div class="comment-list">
        <div v-if="comments.length === 0" class="no-comment">
          暂无评论，快来发表第一条吧！
        </div>

        <div
          v-for="comment in comments"
          :key="comment.id"
          class="comment-item"
        >
          <div class="comment-avatar">{{ comment.author_name[0] }}</div>
          <div class="comment-content">
            <div class="comment-header">
              <span class="comment-author">{{ comment.author_name }}</span>
              <span class="comment-time">{{ formatDate(comment.created_at) }}</span>
            </div>
            <div class="comment-text">{{ comment.content }}</div>
            <div class="comment-actions">
              <button
                :class="['like-btn', { liked: commentLiked(comment.id) }]"
                @click="toggleCommentLike(comment.id)"
              >
                点赞 {{ comment.like_count }}
              </button>
              <button
                v-if="canDeleteComment(comment)"
                @click="deleteComment(comment.id)"
                class="delete-btn"
              >
                删除
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { postApi, commentApi, likeApi } from '../api';
import { userStore } from '../stores/user';

const router = useRouter();
const route = useRoute();
const user = computed(() => userStore.state.user);
const isAdmin = computed(() => userStore.isAdmin());

const post = ref(null);
const comments = ref([]);
const newComment = ref('');
const isAnonymousComment = ref(false);
const isLiked = ref(false);
const likedComments = ref(new Set());
const shareSuccess = ref(false);
const showShareModal = ref(false);
const shareLink = ref('');

const canEdit = computed(() => {
  return isAdmin.value || post.value?.author_id === user.value?.id;
});

onMounted(async () => {
  await loadPost();
  await loadComments();
  await checkLiked();
});

const loadPost = async () => {
  const res = await postApi.getOne(route.params.id);
  post.value = res.data;
};

const loadComments = async () => {
  const res = await commentApi.getByPost(route.params.id);
  comments.value = res.data;
};

const checkLiked = async () => {
  const postCheck = await likeApi.check('post', route.params.id);
  isLiked.value = postCheck.data.liked;

  for (const comment of comments.value) {
    const check = await likeApi.check('comment', comment.id);
    if (check.data.liked) {
      likedComments.value.add(comment.id);
    }
  }
};

const toggleLike = async () => {
  try {
    if (isLiked.value) {
      await likeApi.unlike('post', route.params.id);
      post.value.like_count--;
    } else {
      await likeApi.like('post', route.params.id);
      post.value.like_count++;
    }
    isLiked.value = !isLiked.value;
  } catch (e) {
    console.error(e);
  }
};

const sharePost = () => {
  shareLink.value = window.location.href;
  showShareModal.value = true;
};

const copyLink = async () => {
  try {
    await navigator.clipboard.writeText(shareLink.value);
    shareSuccess.value = true;
    setTimeout(() => {
      shareSuccess.value = false;
    }, 2000);
  } catch (e) {
    // 备用方案
    const input = document.createElement('input');
    input.value = shareLink.value;
    document.body.appendChild(input);
    input.select();
    document.execCommand('copy');
    document.body.removeChild(input);
    shareSuccess.value = true;
    setTimeout(() => {
      shareSuccess.value = false;
    }, 2000);
  }
};

const toggleCommentLike = async (commentId) => {
  try {
    const liked = likedComments.value.has(commentId);
    if (liked) {
      await likeApi.unlike('comment', commentId);
      likedComments.value.delete(commentId);
      const comment = comments.value.find(c => c.id === commentId);
      if (comment) comment.like_count--;
    } else {
      await likeApi.like('comment', commentId);
      likedComments.value.add(commentId);
      const comment = comments.value.find(c => c.id === commentId);
      if (comment) comment.like_count++;
    }
  } catch (e) {
    console.error(e);
  }
};

const commentLiked = (commentId) => likedComments.value.has(commentId);

const submitComment = async () => {
  try {
    await commentApi.create({
      post_id: parseInt(route.params.id),
      content: newComment.value,
      is_anonymous: isAnonymousComment.value
    });
    newComment.value = '';
    isAnonymousComment.value = false;
    await loadComments();
  } catch (e) {
    console.error(e);
  }
};

const deleteComment = async (commentId) => {
  if (!confirm('确定删除这条评论？')) return;
  try {
    await commentApi.delete(commentId);
    await loadComments();
  } catch (e) {
    console.error(e);
  }
};

const canDeleteComment = (comment) => {
  return isAdmin.value || comment.author_id === user.value?.id;
};

const toggleTop = async () => {
  try {
    await postApi.update(route.params.id, {
      title: post.value.title,
      content: post.value.content,
      category_id: post.value.category_id,
      is_top: post.value.is_top ? 0 : 1,
      is_featured: post.value.is_featured || 0
    });
    post.value.is_top = post.value.is_top ? 0 : 1;
  } catch (e) {
    console.error(e);
  }
};

const toggleFeatured = async () => {
  try {
    await postApi.update(route.params.id, {
      title: post.value.title,
      content: post.value.content,
      category_id: post.value.category_id,
      is_top: post.value.is_top || 0,
      is_featured: post.value.is_featured ? 0 : 1
    });
    post.value.is_featured = post.value.is_featured ? 0 : 1;
  } catch (e) {
    console.error(e);
  }
};

const deletePost = async () => {
  if (!confirm('确定删除这篇帖子？')) return;
  try {
    await postApi.delete(route.params.id);
    router.push('/');
  } catch (e) {
    console.error(e);
  }
};

const formatContent = (content) => {
  // 简单的Markdown转HTML + @提及高亮
  return content
    .replace(/\n/g, '<br>')
    .replace(/## (.*)/g, '<h3>$1</h3>')
    .replace(/### (.*)/g, '<h4>$1</h4>')
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/@([\u4e00-\u9fa5a-zA-Z0-9_]+)/g, '<span class="mention">@$1</span>');
};

const formatDate = (dateStr) => {
  const date = new Date(dateStr);
  return date.toLocaleString();
};
</script>

<style scoped>
.post-detail-container {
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

.back-link {
  color: #667eea;
  text-decoration: none;
  font-weight: 500;
}

.user-info span {
  color: #333;
}

.post-box {
  background: white;
  margin: 20px;
  padding: 20px;
  border-radius: 8px;
}

.post-header {
  display: flex;
  margin-bottom: 20px;
}

.post-avatar {
  width: 60px;
  height: 60px;
  border-radius: 50%;
  background: #667eea;
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: bold;
  font-size: 24px;
}

.post-info {
  margin-left: 15px;
}

.post-title {
  font-size: 20px;
  margin-bottom: 10px;
}

.top-tag {
  background: #ff6b6b;
  color: white;
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 12px;
  margin-right: 8px;
}

.featured-tag {
  background: #ffa500;
  color: white;
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 12px;
  margin-right: 8px;
}

.post-meta {
  font-size: 14px;
  color: #666;
  display: flex;
  gap: 15px;
}

.category {
  color: #667eea;
}

.post-body {
  padding: 20px 0;
  line-height: 1.8;
  color: #333;
}

.post-actions {
  display: flex;
  align-items: center;
  gap: 15px;
  padding-top: 15px;
  border-top: 1px solid #eee;
}

.action-btn {
  padding: 8px 16px;
  background: #f0f0f0;
  border: none;
  border-radius: 6px;
  cursor: pointer;
}

.action-btn.liked {
  background: #ff6b6b;
  color: white;
}

.view-count {
  color: #666;
}

.share-tip {
  color: #52c41a;
  font-size: 13px;
}

.share-modal {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.share-modal-content {
  background: white;
  padding: 20px;
  border-radius: 8px;
  width: 400px;
  text-align: center;
}

.share-modal-content h3 {
  margin-bottom: 15px;
}

.share-link-box {
  display: flex;
  gap: 10px;
  margin-bottom: 10px;
}

.share-link-box input {
  flex: 1;
  padding: 8px 10px;
  border: 1px solid #e0e0e0;
  border-radius: 4px;
  font-size: 14px;
}

.share-link-box button {
  padding: 8px 16px;
  background: #667eea;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.share-hint {
  color: #999;
  font-size: 13px;
  margin-bottom: 15px;
}

.close-btn {
  padding: 8px 20px;
  background: #f0f0f0;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.admin-actions {
  margin-left: auto;
  display: flex;
  gap: 10px;
}

.admin-actions button,
.edit-btn {
  padding: 6px 12px;
  background: #f0f0f0;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  text-decoration: none;
  color: #333;
}

.edit-btn {
  background: #667eea;
  color: white;
}

.featured-action-btn {
  background: #f0f0f0;
}

.featured-action-btn.active {
  background: #ffa500;
  color: white;
}

.delete-btn {
  background: #ff6b6b;
  color: white;
}

.comments-section {
  background: white;
  margin: 20px;
  padding: 20px;
  border-radius: 8px;
}

.comments-section h2 {
  margin-bottom: 20px;
}

.comment-form {
  display: flex;
  gap: 10px;
  margin-bottom: 20px;
}

.comment-form textarea {
  flex: 1;
  padding: 10px;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  resize: none;
  outline: none;
}

.comment-form textarea:focus {
  border-color: #667eea;
}

.comment-options {
  display: flex;
  align-items: center;
  margin-top: 8px;
}

.checkbox-label {
  display: flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
}

.checkbox-label input[type="checkbox"] {
  width: 16px;
  height: 16px;
  cursor: pointer;
}

.checkbox-label span {
  color: #666;
  font-size: 13px;
}

.comment-form button {
  padding: 10px 20px;
  background: #667eea;
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
}

.comment-form button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.no-comment {
  text-align: center;
  color: #999;
  padding: 20px;
}

.comment-item {
  display: flex;
  padding: 15px 0;
  border-bottom: 1px solid #eee;
}

.comment-avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: #764ba2;
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: bold;
}

.comment-content {
  margin-left: 10px;
  flex: 1;
}

.comment-header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 6px;
}

.comment-author {
  font-weight: 500;
}

.comment-time {
  color: #999;
  font-size: 12px;
}

.comment-text {
  color: #333;
  line-height: 1.6;
}

.comment-actions {
  display: flex;
  gap: 10px;
  margin-top: 8px;
}

.like-btn {
  padding: 4px 10px;
  background: #f0f0f0;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
}

.like-btn.liked {
  background: #ff6b6b;
  color: white;
}

:deep(.mention) {
  color: #667eea;
  font-weight: 500;
  cursor: pointer;
}

:deep(.mention:hover) {
  text-decoration: underline;
}
</style>