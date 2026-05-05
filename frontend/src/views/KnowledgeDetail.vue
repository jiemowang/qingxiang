<template>
  <div class="knowledge-detail-container">
    <!-- 头部导航 -->
    <header class="header">
      <div class="logo">知识库</div>
      <div class="nav">
        <router-link to="/knowledge" class="nav-link">文档列表</router-link>
        <router-link to="/knowledge/favorites" class="nav-link">我的收藏</router-link>
        <router-link to="/" class="nav-link">返回论坛</router-link>
      </div>
      <div class="user-info">
        <router-link to="/profile" class="user-avatar-link">
          <img v-if="user?.avatar && user.avatar !== '/default-avatar.png'" :src="user.avatar" class="header-avatar-img" />
          <div v-else class="header-avatar">{{ user?.nickname?.[0] }}</div>
        </router-link>
        <button @click="logout">退出</button>
      </div>
    </header>

    <div v-if="loading" class="loading">加载中...</div>

    <div v-else-if="error" class="error">{{ error }}</div>

    <div v-else class="detail-content">
      <!-- 文档头部 -->
      <div class="doc-header">
        <div class="doc-title-row">
          <span v-if="doc.is_pinned" class="pinned-tag">置顶</span>
          <h1 class="doc-title">{{ doc.title }}</h1>
        </div>
        <div class="doc-meta">
          <span class="category-name">{{ doc.category_name }}</span>
          <span>作者: {{ doc.author_name }}</span>
          <span>创建: {{ formatDate(doc.created_at) }}</span>
          <span>更新: {{ formatDate(doc.updated_at) }}</span>
          <span class="version">版本 v{{ doc.version }}</span>
        </div>
        <div class="doc-tags">
          <span v-for="tag in doc.tags_list" :key="tag.id || tag" class="doc-tag">{{ tag.name || tag }}</span>
        </div>
        <div class="doc-actions">
          <button :class="['action-btn', { active: doc.is_favorited }]" @click="toggleFavorite">
            {{ doc.is_favorited ? '取消收藏' : '收藏' }}
          </button>
          <button :class="['action-btn', { active: doc.is_liked }]" @click="toggleLike">
            {{ doc.is_liked ? '取消点赞' : '点赞' }} ({{ doc.like_count }}
          </button>
          <router-link :to="`/knowledge/edit/${doc.id}`" class="action-btn edit-btn" v-if="canEdit">编辑</router-link>
          <button class="action-btn delete-btn" v-if="canEdit" @click="deleteDoc">删除</button>
          <button class="action-btn history-btn" @click="showVersions = true">版本历史</button>
        </div>
      </div>

      <!-- 文档内容 -->
      <div class="doc-content">
        <div class="content-body" v-html="renderedContent"></div>
      </div>

      <!-- 统计信息 -->
      <div class="doc-stats-bar">
        <span>浏览 {{ doc.view_count }}</span>
        <span>点赞 {{ doc.like_count }}</span>
        <span>评论 {{ comments.length }}</span>
      </div>

      <!-- 评论区域 -->
      <div class="comments-section">
        <h3 class="comments-title">评论</h3>

        <!-- 评论输入 -->
        <div class="comment-input">
          <!-- 回复提示 -->
          <div v-if="replyTo" class="reply-hint">
            <span>正在回复 <strong>{{ getReplyTargetName() }}</strong></span>
            <button class="cancel-reply-btn" @click="cancelReply">取消回复</button>
          </div>
          <textarea v-model="newComment" :placeholder="replyTo ? '写下你的回复...' : '写下你的评论...'"></textarea>
          <button @click="submitComment" :disabled="!newComment.trim()">发表{{ replyTo ? '回复' : '评论' }}</button>
        </div>

        <!-- 评论列表 -->
        <div class="comments-list">
          <div v-if="rootComments.length === 0" class="no-comments">暂无评论</div>
          <template v-for="comment in rootComments" :key="comment.id">
            <div class="comment-item">
              <div class="comment-header">
                <img v-if="comment.author_avatar && comment.author_avatar !== '/default-avatar.png'" :src="comment.author_avatar" class="comment-avatar-img" @error="onAvatarError" />
                <div v-else class="comment-avatar">{{ comment.author_name?.[0] || '?' }}</div>
                <span class="comment-author">{{ comment.author_name }}</span>
                <span class="comment-time">{{ formatDate(comment.created_at) }}</span>
              </div>
              <div class="comment-body">{{ comment.content }}</div>
              <div class="comment-actions">
                <button class="reply-btn" @click="replyToComment(comment.id)">回复</button>
                <button v-if="canDeleteComment(comment)" class="delete-btn" @click="deleteComment(comment.id)">删除</button>
              </div>
              <!-- 子评论 - 楼中楼 -->
              <div v-if="comment.replies && comment.replies.length > 0" class="comment-children">
                <div v-for="child in comment.replies" :key="child.id" class="reply-item">
                  <div class="reply-header">
                    <img v-if="child.author_avatar && child.author_avatar !== '/default-avatar.png'" :src="child.author_avatar" class="reply-avatar-img" @error="onAvatarError" />
                    <div v-else class="reply-avatar">{{ child.author_name?.[0] || '?' }}</div>
                    <span class="reply-author">{{ child.author_name }}</span>
                    <span v-if="child.parent_author_name" class="reply-to">
                      回复 <span class="reply-target">{{ child.parent_author_name }}</span>
                    </span>
                    <span class="reply-time">{{ formatDate(child.created_at) }}</span>
                  </div>
                  <div class="reply-body">{{ child.content }}</div>
                  <div class="reply-actions">
                    <button class="reply-btn" @click="replyToComment(child.id)">回复</button>
                    <button v-if="canDeleteComment(child)" class="delete-btn" @click="deleteComment(child.id)">删除</button>
                  </div>
                </div>
              </div>
            </div>
          </template>
        </div>
      </div>

      <!-- 版本历史弹窗 -->
      <div v-if="showVersions" class="versions-modal">
        <div class="modal-content">
          <div class="modal-header">
            <h3>版本历史</h3>
            <button class="close-btn" @click="showVersions = false">×</button>
          </div>
          <div class="versions-list">
            <div v-if="loadingVersions" class="loading">加载中...</div>
            <div
              v-else
              v-for="version in versions"
              :key="version.id"
              class="version-item"
              @click="viewVersion(version)"
            >
              <div class="version-info">
                <span class="version-num">v{{ version.version }}</span>
                <span class="version-author">{{ version.author_name }}</span>
                <span class="version-time">{{ formatDate(version.created_at) }}</span>
              </div>
              <div class="version-summary">{{ version.change_summary }}</div>
              <button v-if="canEdit" class="restore-btn" @click.stop="restoreVersion(version.version)">恢复</button>
            </div>
          </div>
        </div>
      </div>

      <!-- 版本内容弹窗 -->
      <div v-if="showVersionContent" class="version-content-modal">
        <div class="modal-content large">
          <div class="modal-header">
            <h3>版本 v{{ viewingVersion.version }} - {{ viewingVersion.change_summary }}</h3>
            <button class="close-btn" @click="showVersionContent = false">×</button>
          </div>
          <div class="version-body">
            <h4>{{ viewingVersion.title }}</h4>
            <div class="content-preview" v-html="renderVersionContent(viewingVersion.content)"></div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed, watch } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { knowledgeApi } from '../api';
import { userStore } from '../stores/user';

const router = useRouter();
const route = useRoute();
const user = computed(() => userStore.state.user);
const isAdmin = computed(() => userStore.isAdmin());

const doc = ref(null);
const loading = ref(true);
const error = ref('');
const comments = ref([]);
const rootComments = ref([]);
const newComment = ref('');
const replyTo = ref(null);
const showVersions = ref(false);
const versions = ref([]);
const loadingVersions = ref(false);
const showVersionContent = ref(false);
const viewingVersion = ref(null);

const canEdit = computed(() => {
  if (!doc.value) return false;
  return isAdmin.value || doc.value.author_id === user.value?.id;
});

onMounted(async () => {
  await loadDoc();
  await loadComments();
});

const loadDoc = async () => {
  try {
    const res = await knowledgeApi.getDoc(route.params.id);
    doc.value = res.data;
    loading.value = false;
  } catch (e) {
    error.value = e.response?.data?.error || '加载失败';
    loading.value = false;
  }
};

const loadComments = async () => {
  try {
    const res = await knowledgeApi.getComments(route.params.id);
    comments.value = res.data;
    buildCommentTree();
  } catch (e) {
    console.error('Load comments error:', e);
  }
};

// 构建评论树形结构 - 扁平化处理，所有回复都归入顶级评论下
const buildCommentTree = () => {
  const commentMap = {};
  const roots = [];

  // 先建立id映射
  comments.value.forEach(c => {
    commentMap[c.id] = { ...c, replies: [] };
  });

  // 找出每个评论的顶级父评论
  const findRootParent = (commentId) => {
    const comment = commentMap[commentId];
    if (!comment) return null;
    if (!comment.parent_id) return commentId; // 自己就是顶级评论
    return findRootParent(comment.parent_id);
  };

  // 构建扁平化结构：所有回复都挂到顶级评论下
  comments.value.forEach(c => {
    const node = commentMap[c.id];
    if (!c.parent_id) {
      // 是顶级评论
      roots.push(node);
    } else {
      // 是回复，找到顶级父评论，添加到顶级评论的 replies 数组
      const rootId = findRootParent(c.id);
      if (rootId && commentMap[rootId]) {
        commentMap[rootId].replies.push(node);
      }
    }
  });

  // 按时间排序 replies
  roots.forEach(root => {
    root.replies.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
  });

  rootComments.value = roots;
};

const loadVersions = async () => {
  loadingVersions.value = true;
  try {
    const res = await knowledgeApi.getVersions(route.params.id);
    versions.value = res.data;
    loadingVersions.value = false;
  } catch (e) {
    console.error('Load versions error:', e);
    loadingVersions.value = false;
  }
};

watch(showVersions, (val) => {
  if (val) loadVersions();
});

const renderedContent = computed(() => {
  if (!doc.value?.content) return '';
  return renderContent(doc.value.content);
});

const renderContent = (content) => {
  // 简单的 Markdown 渲染
  let html = content
    .replace(/```(\w+)?\n([\s\S]*?)```/g, '<pre><code>$2</code></pre>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .replace(/^### (.+)$/gm, '<h3>$1</h3>')
    .replace(/^## (.+)$/gm, '<h2>$1</h2>')
    .replace(/^# (.+)$/gm, '<h1>$1</h1>')
    .replace(/^\- (.+)$/gm, '<li>$1</li>')
    .replace(/^(\d+)\. (.+)$/gm, '<li>$2</li>')
    .replace(/\n/g, '<br>');
  return html;
};

const renderVersionContent = (content) => renderContent(content);

const toggleFavorite = async () => {
  try {
    if (doc.value.is_favorited) {
      await knowledgeApi.removeFavorite(doc.value.id);
      doc.value.is_favorited = false;
    } else {
      await knowledgeApi.addFavorite(doc.value.id);
      doc.value.is_favorited = true;
    }
  } catch (e) {
    console.error('Toggle favorite error:', e);
  }
};

const toggleLike = async () => {
  try {
    if (doc.value.is_liked) {
      await knowledgeApi.unlikeDoc(doc.value.id);
      doc.value.is_liked = false;
      doc.value.like_count--;
    } else {
      await knowledgeApi.likeDoc(doc.value.id);
      doc.value.is_liked = true;
      doc.value.like_count++;
    }
  } catch (e) {
    console.error('Toggle like error:', e);
  }
};

const deleteDoc = async () => {
  if (!confirm('确定要删除这篇文档吗？')) return;
  try {
    await knowledgeApi.deleteDoc(doc.value.id);
    router.push('/knowledge');
  } catch (e) {
    console.error('Delete doc error:', e);
  }
};

const submitComment = async () => {
  if (!newComment.value.trim()) return;
  try {
    await knowledgeApi.createComment(doc.value.id, {
      content: newComment.value.trim(),
      parent_id: replyTo.value
    });
    // 重新加载评论列表以正确构建评论树
    await loadComments();
    newComment.value = '';
    replyTo.value = null;
  } catch (e) {
    console.error('Submit comment error:', e);
  }
};

const replyToComment = (commentId) => {
  replyTo.value = commentId;
  // 找到被回复的评论，在输入框中提示
  const target = findCommentById(commentId);
  if (target) {
    newComment.value = `@${target.author_name} `;
  }
};

const cancelReply = () => {
  replyTo.value = null;
  newComment.value = '';
};

const findCommentById = (id) => {
  for (const comment of rootComments.value) {
    if (comment.id === id) return comment;
    if (comment.replies) {
      for (const child of comment.replies) {
        if (child.id === id) return child;
      }
    }
  }
  return null;
};

const getReplyTargetName = () => {
  const target = findCommentById(replyTo.value);
  return target?.author_name || '用户';
};

const deleteComment = async (commentId) => {
  if (!confirm('确定要删除这条评论吗？')) return;
  try {
    await knowledgeApi.deleteComment(commentId);
    await loadComments();
  } catch (e) {
    console.error('Delete comment error:', e);
  }
};

const canDeleteComment = (comment) => {
  return isAdmin.value || comment.author_id === user.value?.id;
};

const viewVersion = (version) => {
  viewingVersion.value = version;
  showVersionContent.value = true;
};

const restoreVersion = async (versionNum) => {
  if (!confirm(`确定要恢复到版本 v${versionNum} 吗？这将创建一个新版本。`)) return;
  try {
    await knowledgeApi.restoreVersion(doc.value.id, versionNum);
    showVersions.value = false;
    await loadDoc();
  } catch (e) {
    console.error('Restore version error:', e);
  }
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

const logout = () => {
  userStore.clearUser();
  router.push('/login');
};

const onAvatarError = (e) => {
  e.target.style.display = 'none';
};
</script>

<style scoped>
.knowledge-detail-container {
  min-height: 100vh;
  background: #f5f5f5;
}

.header {
  background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%);
  padding: 0 20px;
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.logo {
  font-size: 20px;
  font-weight: bold;
  color: white;
}

.nav {
  display: flex;
  gap: 20px;
}

.nav-link {
  color: rgba(255, 255, 255, 0.8);
  text-decoration: none;
}

.nav-link:hover {
  color: white;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 12px;
}

.header-avatar {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: white;
  color: #11998e;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: bold;
}

.header-avatar-img {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  object-fit: cover;
}

.user-info button {
  padding: 6px 12px;
  background: rgba(255, 255, 255, 0.2);
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.loading, .error {
  text-align: center;
  padding: 40px;
  color: #666;
}

.error {
  color: #ff6b6b;
}

.detail-content {
  max-width: 900px;
  margin: 0 auto;
  padding: 20px;
}

.doc-header {
  background: white;
  padding: 20px;
  border-radius: 8px;
  margin-bottom: 20px;
}

.doc-title-row {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 15px;
}

.doc-title {
  font-size: 24px;
  color: #333;
}

.pinned-tag {
  background: #ff6b6b;
  color: white;
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 12px;
}

.doc-meta {
  font-size: 14px;
  color: #666;
  display: flex;
  gap: 15px;
  margin-bottom: 15px;
}

.category-name {
  color: #11998e;
  font-weight: 500;
}

.version {
  background: #e8f5e9;
  padding: 2px 8px;
  border-radius: 4px;
}

.doc-tags {
  display: flex;
  gap: 8px;
  margin-bottom: 15px;
}

.doc-tag {
  padding: 4px 12px;
  border-radius: 15px;
  background: #e8f5e9;
  color: #11998e;
  font-size: 13px;
}

.doc-actions {
  display: flex;
  gap: 10px;
}

.action-btn {
  padding: 8px 16px;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  background: white;
  color: #666;
  cursor: pointer;
  text-decoration: none;
  transition: all 0.2s;
}

.action-btn:hover {
  border-color: #11998e;
  color: #11998e;
}

.action-btn.active {
  background: #11998e;
  color: white;
  border-color: #11998e;
}

.edit-btn {
  background: #38ef7d;
  color: white;
  border-color: #38ef7d;
}

.delete-btn:hover {
  border-color: #ff6b6b;
  color: #ff6b6b;
}

.doc-content {
  background: white;
  padding: 30px;
  border-radius: 8px;
  margin-bottom: 20px;
}

.content-body {
  line-height: 1.8;
  color: #333;
}

.content-body h1 {
  font-size: 22px;
  margin: 20px 0 10px;
  border-bottom: 1px solid #e0e0e0;
}

.content-body h2 {
  font-size: 18px;
  margin: 15px 0 8px;
}

.content-body h3 {
  font-size: 16px;
  margin: 10px 0 6px;
}

.content-body code {
  background: #f5f5f5;
  padding: 2px 6px;
  border-radius: 4px;
  font-family: monospace;
}

.content-body pre {
  background: #f5f5f5;
  padding: 15px;
  border-radius: 8px;
  overflow-x: auto;
}

.doc-stats-bar {
  background: white;
  padding: 15px;
  border-radius: 8px;
  display: flex;
  gap: 20px;
  font-size: 14px;
  color: #666;
  margin-bottom: 20px;
}

.comments-section {
  background: white;
  padding: 20px;
  border-radius: 8px;
}

.comments-title {
  font-size: 18px;
  color: #333;
  margin-bottom: 15px;
}

.comment-input {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-bottom: 20px;
}

.reply-hint {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 12px;
  background: #e8f5e9;
  border-radius: 6px;
  font-size: 14px;
  color: #11998e;
}

.cancel-reply-btn {
  padding: 4px 10px;
  background: #f5f5f5;
  color: #666;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
}

.cancel-reply-btn:hover {
  background: #e0e0e0;
}

.comment-input textarea {
  padding: 10px;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  resize: vertical;
  min-height: 60px;
}

.comment-input > button {
  padding: 10px 20px;
  background: #11998e;
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  align-self: flex-end;
}

.comment-input > button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.comments-list {
  margin-top: 20px;
}

.no-comments {
  text-align: center;
  color: #999;
  padding: 20px;
}

.comment-item {
  padding: 15px;
  border-bottom: 1px solid #f0f0f0;
}

.comment-header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 8px;
}

.comment-avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: #11998e;
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: bold;
  font-size: 16px;
}

.comment-avatar-img {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  object-fit: cover;
}

.comment-author {
  font-weight: 500;
  color: #333;
}

.comment-time {
  color: #999;
  font-size: 13px;
}

.comment-body {
  color: #333;
  line-height: 1.6;
}

.comment-actions {
  display: flex;
  gap: 10px;
  margin-top: 8px;
}

.reply-btn, .delete-btn {
  padding: 4px 10px;
  background: #f5f5f5;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
}

.delete-btn:hover {
  background: #ffebee;
  color: #ff6b6b;
}

.comment-children {
  margin-left: 40px;
  padding-top: 10px;
  border-left: 2px solid #eee;
}

.reply-item {
  padding: 10px;
  margin-bottom: 8px;
  background: #fafafa;
  border-radius: 6px;
}

.reply-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 6px;
  font-size: 13px;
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

.reply-avatar-img {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  object-fit: cover;
}

.reply-author {
  font-weight: 500;
  color: #333;
}

.reply-to {
  color: #999;
}

.reply-target {
  color: #11998e;
}

.reply-time {
  color: #999;
  font-size: 11px;
}

.reply-body {
  color: #333;
  line-height: 1.5;
  font-size: 13px;
}

.reply-actions {
  display: flex;
  gap: 8px;
  margin-top: 6px;
}

.reply-actions .reply-btn,
.reply-actions .delete-btn {
  padding: 3px 8px;
  font-size: 11px;
}

.versions-modal, .version-content-modal {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.modal-content {
  background: white;
  padding: 20px;
  border-radius: 8px;
  max-width: 500px;
  width: 90%;
  max-height: 80vh;
  overflow-y: auto;
}

.modal-content.large {
  max-width: 800px;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 15px;
}

.modal-header h3 {
  font-size: 18px;
}

.close-btn {
  background: none;
  border: none;
  font-size: 24px;
  cursor: pointer;
  color: #666;
}

.versions-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.version-item {
  display: flex;
  flex-direction: column;
  padding: 12px;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  cursor: pointer;
}

.version-item:hover {
  border-color: #11998e;
}

.version-info {
  display: flex;
  gap: 10px;
  margin-bottom: 5px;
}

.version-num {
  font-weight: 500;
  color: #11998e;
}

.version-author {
  color: #333;
}

.version-time {
  color: #999;
  font-size: 13px;
}

.version-summary {
  color: #666;
  font-size: 14px;
}

.restore-btn {
  margin-top: 8px;
  padding: 6px 12px;
  background: #11998e;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  align-self: flex-start;
}

.version-body h4 {
  font-size: 18px;
  margin-bottom: 15px;
}

.content-preview {
  line-height: 1.6;
  color: #333;
}

/* 移动端适配 */
@media (max-width: 768px) {
  .header {
    height: 50px;
    padding: 0 10px;
  }

  .logo {
    font-size: 16px;
  }

  .nav {
    display: none;
  }

  .user-info .user-avatar-link,
  .user-info button {
    display: none;
  }

  .detail-content {
    padding: 10px;
  }

  .doc-header {
    padding: 15px;
  }

  .doc-title {
    font-size: 20px;
  }

  .doc-title-row {
    flex-wrap: wrap;
    gap: 8px;
  }

  .doc-meta {
    font-size: 13px;
    flex-wrap: wrap;
    gap: 8px;
  }

  .doc-tags {
    flex-wrap: wrap;
  }

  .doc-actions {
    flex-wrap: wrap;
    gap: 6px;
  }

  .action-btn {
    padding: 6px 12px;
    font-size: 13px;
  }

  .doc-content {
    padding: 15px;
  }

  .comments-section {
    padding: 15px;
  }

  .comment-input textarea {
    font-size: 16px;
  }

  .comment-avatar, .comment-avatar-img {
    width: 35px;
    height: 35px;
    font-size: 14px;
  }

  .comment-children {
    margin-left: 20px;
  }

  .reply-avatar, .reply-avatar-img {
    width: 25px;
    height: 25px;
    font-size: 12px;
  }

  .modal-content {
    width: 95%;
    padding: 15px;
  }

  .modal-content.large {
    max-width: 95%;
  }
}
</style>