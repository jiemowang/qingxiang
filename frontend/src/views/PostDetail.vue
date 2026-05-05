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
        <img v-if="post.author_avatar && post.author_avatar !== '/default-avatar.png'" :src="post.author_avatar" class="post-avatar-img" />
        <div v-else class="post-avatar">{{ post.author_name[0] }}</div>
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

      <div class="post-body" v-html="formatContent(post.content)" @click="handleImageClick"></div>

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
        <ReportButton
          v-if="post.author_id !== user?.id"
          target-type="post"
          :target-id="post.id"
        />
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
          <button class="upload-img-btn" @click="triggerCommentImageUpload" :disabled="uploadingCommentImage">
            {{ uploadingCommentImage ? '上传中...' : '添加图片' }}
          </button>
        </div>
        <!-- 评论图片预览 -->
        <div v-if="commentImages.length > 0" class="comment-images-preview">
          <div v-for="(img, index) in commentImages" :key="index" class="preview-item">
            <img :src="img.url" :alt="img.name" />
            <button class="remove-preview-btn" @click="removeCommentImage(index)">×</button>
          </div>
        </div>
        <button @click="submitComment" :disabled="!newComment.trim() && commentImages.length === 0">
          发送
        </button>
        <input ref="commentImageInput" type="file" accept="image/*" @change="handleCommentImageUpload" style="display: none" />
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
          :data-comment-id="comment.id"
          :class="['comment-item', { highlighted: highlightedCommentId === comment.id }]"
        >
          <img v-if="comment.author_avatar && comment.author_avatar !== '/default-avatar.png'" :src="comment.author_avatar" class="comment-avatar-img" />
          <div v-else class="comment-avatar">{{ comment.author_name[0] }}</div>
          <div class="comment-content">
            <div class="comment-header">
              <span class="comment-author">{{ comment.author_name }}</span>
              <span class="comment-time">{{ formatDate(comment.created_at) }}</span>
            </div>
            <div class="comment-text" v-html="formatCommentContent(comment.content)" @click="handleImageClick"></div>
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
              <ReportButton
                v-if="comment.author_id !== user?.id"
                target-type="comment"
                :target-id="comment.id"
              />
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
                :data-comment-id="reply.id"
                :class="['reply-item', { highlighted: highlightedCommentId === reply.id }]"
              >
                <img v-if="reply.author_avatar && reply.author_avatar !== '/default-avatar.png'" :src="reply.author_avatar" class="reply-avatar-img" />
                <div v-else class="reply-avatar">{{ reply.author_name[0] }}</div>
                <div class="reply-content">
                  <div class="reply-header">
                    <span class="reply-author">{{ reply.author_name }}</span>
                    <span v-if="reply.parent_author_name" class="reply-to">
                      回复 <span class="reply-target">{{ reply.parent_author_name }}</span>
                    </span>
                    <span class="reply-time">{{ formatDate(reply.created_at) }}</span>
                  </div>
                  <div class="reply-text" v-html="formatCommentContent(reply.content)" @click="handleImageClick"></div>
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
                    <ReportButton
                      v-if="reply.author_id !== user?.id"
                      target-type="comment"
                      :target-id="reply.id"
                    />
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

    <!-- 图片放大弹窗 -->
    <ImageLightbox
      :visible="lightboxVisible"
      :images="lightboxImages"
      :initial-index="lightboxInitialIndex"
      @close="closeLightbox"
    />
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { postApi, commentApi, likeApi, favoriteApi, attachmentApi } from '../api';
import { userStore } from '../stores/user';
import ReportButton from '../components/ReportButton.vue';
import ImageLightbox from '../components/ImageLightbox.vue';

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
const highlightedCommentId = ref(null);
const lightboxVisible = ref(false);
const lightboxImages = ref([]);
const lightboxInitialIndex = ref(0);
const commentImages = ref([]);
const uploadingCommentImage = ref(false);
const commentImageInput = ref(null);

const canEdit = computed(() => {
  return isAdmin.value || post.value?.author_id === user.value?.id;
});

onMounted(async () => {
  await loadPost();
  await loadComments();
  await checkLiked();
  await checkFavorited();
  // 定位到指定评论（从举报跳转）
  highlightCommentFromUrl();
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
  if (!newComment.value.trim() && commentImages.value.length === 0) return;

  try {
    // 构建评论内容（文字 + 图片 HTML）
    let content = newComment.value;
    if (commentImages.value.length > 0) {
      const imagesHtml = commentImages.value.map(img => `<img src="${img.url}" alt="${img.name}">`).join('');
      content = `<p>${newComment.value}</p>${imagesHtml}`;
    }

    await commentApi.create({
      post_id: parseInt(route.params.id),
      content: content,
      parent_id: replyingTo.value?.id || null,
      is_anonymous: isAnonymousComment.value
    });
    newComment.value = '';
    isAnonymousComment.value = false;
    replyingTo.value = null;
    commentImages.value = [];
    await loadComments();
  } catch (e) {
    console.error(e);
  }
};

// 评论图片上传
const triggerCommentImageUpload = () => {
  commentImageInput.value?.click();
};

const handleCommentImageUpload = async (e) => {
  const files = e.target.files;
  if (!files || files.length === 0) return;

  uploadingCommentImage.value = true;

  try {
    for (const file of Array.from(files)) {
      if (!file.type.startsWith('image/')) {
        alert(`${file.name} 不是图片文件`);
        continue;
      }
      if (file.size > 5 * 1024 * 1024) {
        alert(`${file.name} 超过 5MB 限制`);
        continue;
      }

      const res = await attachmentApi.uploadImage(file, 'comment');
      if (res.data.success) {
        commentImages.value.push({
          id: res.data.data.id,
          url: res.data.data.url,
          name: file.name
        });
      }
    }
  } catch (e) {
    console.error(e);
    alert('上传失败');
  } finally {
    uploadingCommentImage.value = false;
    e.target.value = '';
  }
};

const removeCommentImage = (index) => {
  commentImages.value.splice(index, 1);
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
  commentImages.value = [];
};

const formatCommentContent = (content) => {
  // 检查是否是 HTML 内容（包含图片）
  if (content.includes('<img') || content.includes('<p>')) {
    // 已经是 HTML，添加 @mention 高亮和图片点击属性
    let html = content.replace(/@([\u4e00-\u9fa5a-zA-Z0-9_]+)/g, '<span class="mention">@$1</span>');
    // 给图片添加点击属性
    html = html.replace(/<img([^>]*)src="([^"]*)"([^>]*)>/g, '<img$1src="$2"$3 data-src="$2" class="clickable-img comment-img">');
    return html;
  }
  // 纯文本，高亮 @提及
  return content.replace(/@([\u4e00-\u9fa5a-zA-Z0-9_]+)/g, '<span class="mention">@$1</span>');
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
    // Content is already HTML, add @mention highlighting and make images clickable
    let html = content.replace(/@([\u4e00-\u9fa5a-zA-Z0-9_]+)/g, '<span class="mention">@$1</span>');
    // 给图片添加点击属性
    html = html.replace(/<img([^>]*)src="([^"]*)"([^>]*)>/g, '<img$1src="$2"$3 data-src="$2" class="clickable-img">');
    return html;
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

// 图片点击放大处理（帖子 + 评论）
const handleImageClick = (e) => {
  if (e.target.classList.contains('clickable-img')) {
    const src = e.target.dataset.src || e.target.src;
    // 收集页面上所有可点击图片
    const images = [];
    const clickableImgs = document.querySelectorAll('.clickable-img');
    clickableImgs.forEach(img => {
      images.push(img.dataset.src || img.src);
    });
    const index = images.indexOf(src);
    lightboxImages.value = images;
    lightboxInitialIndex.value = index >= 0 ? index : 0;
    lightboxVisible.value = true;
  }
};

const closeLightbox = () => {
  lightboxVisible.value = false;
};

const formatDate = (dateStr) => {
  const date = new Date(dateStr);
  return date.toLocaleString();
};

// 从URL参数定位并高亮评论
const highlightCommentFromUrl = () => {
  const commentId = route.query.comment;
  if (commentId) {
    highlightedCommentId.value = parseInt(commentId);
    // 延迟滚动，等待DOM渲染完成
    setTimeout(() => {
      const el = document.querySelector(`[data-comment-id="${commentId}"]`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 300);
    // 5秒后取消高亮
    setTimeout(() => {
      highlightedCommentId.value = null;
    }, 5000);
  }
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

.post-avatar-img {
  width: 60px;
  height: 60px;
  border-radius: 50%;
  object-fit: cover;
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
  gap: 15px;
  margin-top: 8px;
}

.upload-img-btn {
  padding: 6px 12px;
  background: #f0f0f0;
  border: 1px solid #ddd;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
}

.upload-img-btn:hover {
  background: #e8e8e8;
}

.upload-img-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.comment-images-preview {
  display: flex;
  gap: 10px;
  margin-top: 10px;
  flex-wrap: wrap;
}

.preview-item {
  position: relative;
  width: 80px;
  height: 80px;
  border-radius: 6px;
  overflow: hidden;
  border: 1px solid #e0e0e0;
}

.preview-item img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.remove-preview-btn {
  position: absolute;
  top: 2px;
  right: 2px;
  width: 20px;
  height: 20px;
  background: #ff4d4f;
  color: white;
  border: none;
  border-radius: 50%;
  font-size: 14px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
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

.comment-avatar-img {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  object-fit: cover;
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

.comment-text :deep(.comment-img),
.reply-text :deep(.comment-img) {
  max-width: 300px;
  max-height: 200px;
  border-radius: 6px;
  margin: 8px 0;
  cursor: pointer;
  transition: transform 0.2s;
}

.comment-text :deep(.comment-img:hover),
.reply-text :deep(.comment-img:hover) {
  transform: scale(1.05);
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

.reply-avatar-img {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  object-fit: cover;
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
  max-width: 600px;
  max-height: 400px;
  width: auto;
  height: auto;
  border-radius: 8px;
  margin: 1em 0;
  cursor: pointer;
  transition: transform 0.2s, box-shadow 0.2s;
  object-fit: contain;
}

:deep(.post-body img.clickable-img:hover) {
  transform: scale(1.02);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

:deep(.post-body hr) {
  border: none;
  border-top: 2px solid #e0e0e0;
  margin: 2em 0;
}

/* 移动端适配 - 全面优化 */
@media (max-width: 768px) {
  .post-detail-container {
    overflow-x: hidden;
  }

  .header {
    height: 56px;
    padding: 0 12px;
    position: sticky;
    top: 0;
    z-index: 100;
  }

  .back-link {
    font-size: 15px;
    font-weight: 500;
  }

  .post-box {
    margin: 12px;
    padding: 16px;
    border-radius: 12px;
  }

  .post-header {
    margin-bottom: 16px;
  }

  .post-avatar, .post-avatar-img {
    width: 48px;
    height: 48px;
    font-size: 20px;
  }

  .post-info {
    margin-left: 12px;
  }

  .post-title {
    font-size: 18px;
    line-height: 1.4;
    margin-bottom: 12px;
  }

  .top-tag, .featured-tag {
    padding: 3px 8px;
    font-size: 11px;
  }

  .post-meta {
    font-size: 13px;
    flex-wrap: wrap;
    gap: 10px;
  }

  .post-body {
    padding: 16px 0;
    line-height: 1.7;
  }

  .post-actions {
    flex-wrap: wrap;
    gap: 10px;
    padding-top: 16px;
  }

  .action-btn {
    padding: 10px 16px;
    font-size: 14px;
    min-height: 44px;
    border-radius: 8px;
  }

  .view-count {
    font-size: 14px;
  }

  .admin-actions {
    width: 100%;
    margin-top: 12px;
    flex-wrap: wrap;
    gap: 8px;
  }

  .comments-section {
    margin: 12px;
    padding: 16px;
    border-radius: 12px;
  }

  .comments-section h2 {
    font-size: 18px;
    margin-bottom: 16px;
  }

  .comment-form {
    gap: 12px;
  }

  .reply-tip {
    padding: 10px 14px;
    font-size: 14px;
    border-radius: 8px;
  }

  .comment-form textarea {
    font-size: 16px;
    min-height: 80px;
    border-radius: 10px;
    padding: 12px;
  }

  .comment-options {
    flex-wrap: wrap;
    gap: 12px;
  }

  .comment-form > button {
    width: 100%;
    min-height: 44px;
    border-radius: 10px;
  }

  .comment-item {
    padding: 12px 0;
  }

  .comment-avatar, .comment-avatar-img {
    width: 40px;
    height: 40px;
    font-size: 16px;
  }

  .comment-content {
    margin-left: 10px;
  }

  .comment-header {
    flex-wrap: wrap;
    gap: 8px;
    margin-bottom: 8px;
  }

  .comment-author {
    font-size: 15px;
  }

  .comment-time {
    font-size: 13px;
  }

  .comment-text {
    font-size: 15px;
    line-height: 1.6;
  }

  .comment-actions {
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 10px;
  }

  .like-btn, .reply-btn {
    padding: 6px 12px;
    font-size: 13px;
    min-height: 32px;
  }

  .reply-list {
    margin-top: 12px;
    padding-left: 8px;
    border-left-width: 3px;
  }

  .reply-item {
    padding: 10px;
    margin-bottom: 10px;
    border-radius: 8px;
  }

  .reply-avatar, .reply-avatar-img {
    width: 28px;
    height: 28px;
    font-size: 14px;
  }

  .reply-content {
    margin-left: 10px;
  }

  .reply-header {
    gap: 8px;
    font-size: 14px;
  }

  .reply-text {
    font-size: 14px;
    line-height: 1.5;
  }

  :deep(.post-body img) {
    max-width: 100%;
    max-height: 300px;
    border-radius: 10px;
  }

  :deep(.post-body h2) {
    font-size: 1.3em;
  }

  :deep(.post-body h3) {
    font-size: 1.15em;
  }

  :deep(.comment-img), :deep(.reply-text img) {
    max-width: 100%;
    max-height: 200px;
    border-radius: 8px;
  }
}

/* 超小屏幕 */
@media (max-width: 375px) {
  .header {
    height: 52px;
    padding: 0 10px;
  }

  .post-box, .comments-section {
    margin: 8px;
    padding: 12px;
  }

  .post-title {
    font-size: 16px;
  }

  .comment-avatar, .comment-avatar-img {
    width: 36px;
    height: 36px;
  }
}
</style>