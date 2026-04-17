<template>
  <div class="edit-post-container">
    <!-- 头部导航 -->
    <header class="header">
      <router-link to="/" class="back-link">← 返回首页</router-link>
    </header>

    <!-- 编辑表单 -->
    <div class="form-box">
      <h1>编辑帖子</h1>

      <div v-if="loading" class="loading">加载中...</div>

      <div v-else>
        <div class="form-group">
          <label>选择版块</label>
          <select v-model="categoryId">
            <option v-for="cat in categories" :key="cat.id" :value="cat.id">
              {{ cat.name }}
            </option>
          </select>
        </div>

        <div class="form-group">
          <label>帖子标题</label>
          <input
            v-model="title"
            placeholder="请输入标题"
            maxlength="100"
          />
        </div>

        <div class="form-group">
          <label>帖子内容</label>
          <textarea
            v-model="content"
            placeholder="请输入内容，支持简单的Markdown格式"
            rows="10"
          ></textarea>
          <div class="content-hint">
            提示：使用 ## 表示小标题，**文字** 表示加粗
          </div>
        </div>

        <div class="form-actions">
          <button @click="savePost" :disabled="!canSubmit" class="save-btn">
            保存修改
          </button>
          <button @click="cancel" class="cancel-btn">取消</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { postApi, categoryApi } from '../api';
import { userStore } from '../stores/user';

const router = useRouter();
const route = useRoute();

const categories = ref([]);
const categoryId = ref('');
const title = ref('');
const content = ref('');
const loading = ref(true);
const originalPost = ref(null);

const canSubmit = computed(() => {
  return categoryId.value && title.value.trim() && content.value.trim();
});

onMounted(async () => {
  // 加载版块列表
  const catRes = await categoryApi.getAll();
  categories.value = catRes.data;

  // 加载帖子内容
  const postRes = await postApi.getOne(route.params.id);
  originalPost.value = postRes.data;

  // 检查权限
  const user = userStore.state.user;
  if (!user || (user.role !== 'admin' && postRes.data.author_id !== user.id)) {
    alert('你没有权限编辑此帖子');
    router.push('/');
    return;
  }

  // 填充数据
  categoryId.value = postRes.data.category_id;
  title.value = postRes.data.title;
  content.value = postRes.data.content;
  loading.value = false;
});

const savePost = async () => {
  try {
    await postApi.update(route.params.id, {
      title: title.value,
      content: content.value,
      category_id: categoryId.value
    });
    router.push(`/post/${route.params.id}`);
  } catch (e) {
    console.error(e);
    alert('保存失败，请重试');
  }
};

const cancel = () => {
  router.push(`/post/${route.params.id}`);
};
</script>

<style scoped>
.edit-post-container {
  min-height: 100vh;
  background: #f5f5f5;
}

.header {
  background: white;
  padding: 0 20px;
  height: 60px;
  display: flex;
  align-items: center;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.back-link {
  color: #667eea;
  text-decoration: none;
  font-weight: 500;
}

.form-box {
  background: white;
  margin: 20px;
  padding: 30px;
  border-radius: 8px;
  max-width: 600px;
}

.form-box h1 {
  margin-bottom: 20px;
  color: #333;
}

.loading {
  text-align: center;
  color: #666;
  padding: 20px;
}

.form-group {
  margin-bottom: 20px;
}

.form-group label {
  display: block;
  margin-bottom: 8px;
  color: #333;
  font-weight: 500;
}

.form-group select,
.form-group input,
.form-group textarea {
  width: 100%;
  padding: 10px;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  outline: none;
  font-size: 14px;
}

.form-group select:focus,
.form-group input:focus,
.form-group textarea:focus {
  border-color: #667eea;
}

.form-group textarea {
  resize: vertical;
}

.content-hint {
  font-size: 12px;
  color: #999;
  margin-top: 6px;
}

.form-actions {
  display: flex;
  gap: 15px;
}

.save-btn {
  padding: 10px 20px;
  background: #667eea;
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-weight: 500;
}

.save-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.cancel-btn {
  padding: 10px 20px;
  background: #f0f0f0;
  border: none;
  border-radius: 6px;
  cursor: pointer;
}
</style>