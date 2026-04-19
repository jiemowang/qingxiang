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
        <button
          :class="['action-btn', { favorited: isFavorited }]"
          @click="toggleFavorite"
        >
          {{ isFavorited ? '取消收藏' : '收藏' }}
        </button>
        <button class="action-btn share-btn" @click="sharePost">
          分享
        </button>
        <span class="view-count">浏览 {{ post.view_count }}</span>
        <span v-if="shareSuccess" class="share-tip">链接已复制</span>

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
        <div v-if="replyingTo" class="reply-tip">
          正在回复 <strong>{{ replyingTo.author_name }}</strong>
          <button @click="cancelReply" class="cancel-reply-btn">取消</button>
        </div>
        <textarea
          v-model="newComment"
          placeholder="发表评论...使用 @用户名 可以提及其他用户"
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
        <div v-if="rootComments.length === 0" class="no-comment">
          暂无评论，快来发表第一条吧！
        </div>

        <!-- 顶级评论 -->
        <div
          v-for="comment in rootComments"
          :key="comment.id"
          class="comment-item"
        >
          <div class="comment-avatar">{{ comment.author_name[0] }}</div>
          <div class="comment-content">
            <div class="comment-header">
              <span class="comment-author">{{ comment.author_name }}</span>
              <span class="comment-time">{{ formatDate(comment.created_at) }}</span>
            </div>
            <div class="comment-text" v-html="formatCommentContent(comment.content)"></div>
            <div class="comment-actions">
              <button
                :class="['like-btn', { liked: commentLiked(comment.id) }]"
                @click="toggleCommentLike(comment.id)"
              >
                点赞 {{ comment.like_count }}
              </button>
              <button
                class="reply-btn"
                @click="startReply(comment)"
              >
                回复
              </button>
              <button
                v-if="canDeleteComment(comment)"
                @click="deleteComment(comment.id)"
                class="delete-btn"
              >
                删除
              </button>
            </div>

            <!-- 楼中楼回复 -->
            <div v-if="comment.replies && comment.replies.length > 0" class="reply-list">
              <div
                v-for="reply in comment.replies"
                :key="reply.id"
                class="reply-item"
              >
                <div class="reply-avatar">{{ reply.author_name[0] }}</div>
                <div class="reply-content">
                  <div class="reply-header">
                    <span class="reply-author">{{ reply.author_name }}</span>
                    <span v-if="reply.parent_author_name" class="reply-to">
                      回复 <span class="reply-target">{{ reply.parent_author_name }}</span>
                    </span>
                    <span class="reply-time">{{ formatDate(reply.created_at) }}</span>
                  </div>
                  <div class="reply-text" v-html="formatCommentContent(reply.content)"></div>
                  <div class="reply-actions">
                    <button
                      :class="['like-btn', { liked: commentLiked(reply.id) }]"
                      @click="toggleCommentLike(reply.id)"
                    >
                      点赞 {{ reply.like_count }}
                    </button>
                    <button
                      class="reply-btn"
                      @click="startReply(reply)"
                    >
                      回复
                    </button>
                    <button
                      v-if="canDeleteComment(reply)"
                      @click="deleteComment(reply.id)"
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
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { postApi, commentApi, likeApi, favoriteApi } from '../api';
import { userStore } from '../stores/user';

const router = useRouter();
const route = useRoute();
const user = computed(() => userStore.state.user);
const isAdmin = computed(() => userStore.isAdmin());

const post = ref(null);
const comments = ref([]);
const rootComments = ref([]);
const newComment = ref('');
const isAnonymousComment = ref(false);
const isLiked = ref(false);
const likedComments = ref(new Set());
const shareSuccess = ref(false);
const replyingTo = ref(null);
const isFavorited = ref(false);

const canEdit = computed(() => {
  return isAdmin.value || post.value?.author_id === user.value?.id;
});

onMounted(async () => {
  await loadPost();
  await loadComments();
  await checkLiked();
  await checkFavorited();
});

const loadPost = async () => {
  const res = await postApi.getOne(route.params.id);
  post.value = res.data;
};

const loadComments = async () => {
  const res = await commentApi.getByPost(route.params.id);
  comments.value = res.data;
  // 构建楼中楼结构
  buildCommentTree();
};

// 构建评论树形结构
const buildCommentTree = () => {
  const commentMap = {};
  const roots = [];

  // 先建立id映射
  comments.value.forEach(c => {
    commentMap[c.id] = { ...c, replies: [] };
  });

  // 构建树形结构
  comments.value.forEach(c => {
    const node = commentMap[c.id];
    if (c.parent_id && commentMap[c.parent_id]) {
      // 是回复，添加到父评论的replies数组
      commentMap[c.parent_id].replies.push(node);
    } else {
      // 是顶级评论
      roots.push(node);
    }
  });

  rootComments.value = roots;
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

const checkFavorited = async () => {
  const res = await favoriteApi.check(route.params.id);
  isFavorited.value = res.data.favorited;
};

const toggleFavorite = async () => {
  try {
    if (isFavorited.value) {
      await favoriteApi.remove(route.params.id);
      isFavorited.value = false;
    } else {
      await favoriteApi.add(route.params.id);
      isFavorited.value = true;
    }
  } catch (e) {
    console.error(e);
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

const sharePost = async () => {
  const url = window.location.href;
  try {
    await navigator.clipboard.writeText(url);
    shareSuccess.value = true;
    setTimeout(() => {
      shareSuccess.value = false;
    }, 2000);
  } catch (e) {
    // 备用方案
    const input = document.createElement('input');
    input.value = url;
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
      parent_id: replyingTo.value?.id || null,
      is_anonymous: isAnonymousComment.value
    });
    newComment.value = '';
    isAnonymousComment.value = false;
    replyingTo.value = null;
    await loadComments();
  } catch (e) {
    console.error(e);
  }
};

const startReply = (comment) => {
  // 如果评论是匿名的，使用"匿名用户"作为回复目标
  const targetName = comment.is_anonymous ? '匿名用户' : comment.author_name;
  replyingTo.value = comment;
  // 自动填充 @用户名
  newComment.value = `@${targetName} `;
};

const cancelReply = () => {
  replyingTo.value = null;
  newComment.value = '';
};

const formatCommentContent = (content) => {
  // 格式化评论内容，高亮@提及
  return content
    .replace(/@([\u4e00-\u9fa5a-zA-Z0-9_]+)/g, '<span class="mention">@$1</span>');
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
  // Check if content is HTML (from TipTap editor)
  if (content.includes('<p>') || content.includes('<h2>') || content.includes('<img')) {
    // Content is already HTML, just add @mention highlighting
    return content.replace(/@([\u4e00-\u9fa5a-zA-Z0-9_]+)/g, '<span class="mention">@$1</span>');
  }

  // Legacy markdown content - convert to HTML
  return content
    .replace(/\n/g, '<br>')
    .replace(/## (.*)/g, '<h3>$1</h3>')
    .replace(/### (.*)/g, '<h4>$1</h4>')
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/@([\u4e00-\u9fa5a-zA-Z0-9_]+)/g, '<span class="mention">@$1</span>')
    .replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" class="link">$1</a>');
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

.action-btn.favorited {
  background: #ffa500;
  color: white;
}

.view-count {
  color: #666;
}

.share-tip {
  color: #52c41a;
  font-size: 13px;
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
  flex-wrap: wrap;
}

.reply-tip {
  width: 100%;
  background: #f5f5f5;
  padding: 8px 12px;
  border-radius: 6px;
  font-size: 13px;
  color: #666;
  display: flex;
  align-items: center;
  gap: 8px;
}

.cancel-reply-btn {
  background: none;
  border: none;
  color: #667eea;
  cursor: pointer;
  font-size: 13px;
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

.reply-btn {
  padding: 4px 10px;
  background: #f0f0f0;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
}

.reply-btn:hover {
  background: #667eea;
  color: white;
}

/* 楼中楼回复样式 */
.reply-list {
  margin-top: 15px;
  padding-left: 10px;
  border-left: 2px solid #eee;
}

.reply-item {
  display: flex;
  padding: 10px 0;
  background: #fafafa;
  margin-bottom: 8px;
  border-radius: 6px;
  padding: 10px;
}

.reply-avatar {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: #a0aec0;
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: bold;
  font-size: 14px;
}

.reply-content {
  margin-left: 8px;
  flex: 1;
}

.reply-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 4px;
  font-size: 13px;
}

.reply-author {
  font-weight: 500;
  color: #333;
}

.reply-to {
  color: #999;
}

.reply-target {
  color: #667eea;
}

.reply-time {
  color: #999;
  font-size: 11px;
}

.reply-text {
  color: #333;
  line-height: 1.5;
  font-size: 13px;
}

.reply-actions {
  display: flex;
  gap: 8px;
  margin-top: 6px;
}

.reply-actions .like-btn,
.reply-actions .reply-btn,
.reply-actions .delete-btn {
  padding: 3px 8px;
  font-size: 11px;
}

:deep(.mention) {
  color: #667eea;
  font-weight: 500;
  cursor: pointer;
}

:deep(.mention:hover) {
  text-decoration: underline;
}

:deep(.link) {
  color: #667eea;
  text-decoration: underline;
}

:deep(.link:hover) {
  color: #5a67d8;
}

/* 富文本内容样式 */
:deep(.post-body h2) {
  font-size: 1.5em;
  margin: 1em 0 0.5em;
  font-weight: bold;
}

:deep(.post-body h3) {
  font-size: 1.25em;
  margin: 0.8em 0 0.4em;
  font-weight: bold;
}

:deep(.post-body ul),
:deep(.post-body ol) {
  padding-left: 1.5em;
  margin: 0.5em 0;
}

:deep(.post-body li) {
  margin: 0.25em 0;
}

:deep(.post-body blockquote) {
  border-left: 3px solid #667eea;
  padding-left: 1em;
  margin: 1em 0;
  color: #666;
  background: #f9f9f9;
}

:deep(.post-body pre) {
  background: #f5f5f5;
  padding: 1em;
  border-radius: 4px;
  overflow-x: auto;
}

:deep(.post-body code) {
  background: #f5f5f5;
  padding: 2px 4px;
  border-radius: 2px;
  font-family: monospace;
}

:deep(.post-body img) {
  max-width: 100%;
  height: auto;
  border-radius: 8px;
  margin: 1em 0;
  cursor: pointer;
  transition: transform 0.2s;
}

:deep(.post-body img:hover) {
  transform: scale(1.02);
}

:deep(.post-body hr) {
  border: none;
  border-top: 2px solid #e0e0e0;
  margin: 2em 0;
}
</style>