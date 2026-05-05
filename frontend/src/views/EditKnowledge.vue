<template>
  <div class="edit-knowledge-container">
    <!-- 头部导航 -->
    <header class="header">
      <div class="logo">知识库</div>
      <div class="nav">
        <router-link to="/knowledge" class="nav-link">文档列表</router-link>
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

    <div v-else class="editor-container">
      <h2>编辑文档 - v{{ doc?.version }}</h2>

      <div class="form-group">
        <label>标题</label>
        <input v-model="title" placeholder="请输入文档标题" />
      </div>

      <div class="form-group">
        <label>分类</label>
        <select v-model="categoryId">
          <option value="">请选择分类</option>
          <template v-for="cat in categories" :key="cat.id">
            <option :value="cat.id">{{ cat.name }}</option>
            <option v-for="child in cat.children" :key="child.id" :value="child.id">
              {{ cat.name }} / {{ child.name }}
            </option>
          </template>
        </select>
      </div>

      <div class="form-group">
        <label>标签</label>
        <div class="tags-input">
          <div class="selected-tags">
            <span v-for="(tag, index) in selectedTags" :key="index" class="tag-item">
              {{ tag }}
              <button class="remove-tag" @click="removeTag(index)">×</button>
            </span>
          </div>
          <div class="tag-suggestions">
            <span v-for="tag in availableTags" :key="tag.id"
              :class="['suggestion-tag', { selected: selectedTags.includes(tag.name) }]"
              @click="toggleTag(tag.name)">
              {{ tag.name }}
            </span>
          </div>
          <input v-model="newTag" placeholder="输入新标签（回车添加）" @keyup.enter="addNewTag" />
        </div>
      </div>

      <div class="form-group">
        <label>权限</label>
        <select v-model="permissionType">
          <option value="public">公开 - 所有人可见</option>
          <option value="private">私有 - 仅自己可见</option>
        </select>
      </div>

      <div class="form-group" v-if="isAdmin">
        <label>置顶</label>
        <select v-model="isPinned">
          <option :value="0">否</option>
          <option :value="1">是</option>
        </select>
      </div>

      <div class="form-group">
        <label>内容</label>
        <div class="editor-wrapper">
          <RichTextEditor v-model="content" />
        </div>
      </div>

      <div class="form-group">
        <label>编辑说明</label>
        <input v-model="changeSummary" placeholder="描述本次编辑的内容" />
      </div>

      <div class="form-actions">
        <button class="save-btn" @click="saveDoc" :disabled="!canSave">保存文档</button>
        <router-link :to="`/knowledge/${doc?.id}`" class="cancel-btn">取消</router-link>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { knowledgeApi } from '../api';
import { userStore } from '../stores/user';
import RichTextEditor from '../components/RichTextEditor.vue';

const router = useRouter();
const route = useRoute();
const user = computed(() => userStore.state.user);
const isAdmin = computed(() => userStore.isAdmin());

const doc = ref(null);
const loading = ref(true);
const error = ref('');

const title = ref('');
const content = ref('');
const categoryId = ref('');
const selectedTags = ref([]);
const newTag = ref('');
const permissionType = ref('public');
const isPinned = ref(0);
const changeSummary = ref('');
const categories = ref([]);
const availableTags = ref([]);
const saving = ref(false);

const canSave = computed(() => {
  return title.value.trim() && content.value.trim() && categoryId.value;
});

onMounted(async () => {
  await loadCategories();
  await loadTags();
  await loadDoc();
});

const loadCategories = async () => {
  const res = await knowledgeApi.getCategories();
  categories.value = res.data;
};

const loadTags = async () => {
  const res = await knowledgeApi.getTags();
  availableTags.value = res.data;
};

const loadDoc = async () => {
  try {
    const res = await knowledgeApi.getDoc(route.params.id);
    doc.value = res.data;

    // 权限检查
    if (!isAdmin.value && doc.value.author_id !== user.value?.id) {
      error.value = '无权限编辑此文档';
      loading.value = false;
      return;
    }

    // 填充表单
    title.value = doc.value.title;
    content.value = doc.value.content;
    categoryId.value = doc.value.category_id;
    permissionType.value = doc.value.permission_type;
    isPinned.value = doc.value.is_pinned;
    selectedTags.value = doc.value.tags_list?.map(t => t.name || t) || [];
    changeSummary.value = '更新文档内容';

    loading.value = false;
  } catch (e) {
    error.value = e.response?.data?.error || '加载失败';
    loading.value = false;
  }
};

const toggleTag = (tagName) => {
  const index = selectedTags.value.indexOf(tagName);
  if (index > -1) {
    selectedTags.value.splice(index, 1);
  } else {
    selectedTags.value.push(tagName);
  }
};

const removeTag = (index) => {
  selectedTags.value.splice(index, 1);
};

const addNewTag = () => {
  if (newTag.value.trim() && !selectedTags.value.includes(newTag.value.trim())) {
    selectedTags.value.push(newTag.value.trim());
    newTag.value = '';
  }
};

const saveDoc = async () => {
  if (!canSave.value) return;

  saving.value = true;
  try {
    const res = await knowledgeApi.updateDoc(doc.value.id, {
      title: title.value.trim(),
      content: content.value,
      category_id: parseInt(categoryId.value),
      tags: selectedTags.value,
      permission_type: permissionType.value,
      is_pinned: isPinned.value,
      change_summary: changeSummary.value
    });

    router.push(`/knowledge/${res.data.id}`);
  } catch (e) {
    console.error('Save doc error:', e);
    alert(e.response?.data?.error || '保存失败');
  }
  saving.value = false;
};

const logout = () => {
  userStore.clearUser();
  router.push('/login');
};
</script>

<style scoped>
.edit-knowledge-container {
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

.editor-container {
  max-width: 900px;
  margin: 20px auto;
  background: white;
  padding: 30px;
  border-radius: 8px;
}

.editor-container h2 {
  color: #333;
  margin-bottom: 20px;
}

.form-group {
  margin-bottom: 20px;
}

.form-group label {
  display: block;
  color: #333;
  font-weight: 500;
  margin-bottom: 8px;
}

.form-group input, .form-group select {
  width: 100%;
  padding: 10px 15px;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  font-size: 14px;
}

.form-group input:focus, .form-group select:focus {
  border-color: #11998e;
  outline: none;
}

.tags-input {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.selected-tags {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.tag-item {
  padding: 4px 12px;
  background: #11998e;
  color: white;
  border-radius: 15px;
  display: flex;
  align-items: center;
  gap: 5px;
}

.remove-tag {
  background: none;
  border: none;
  color: white;
  cursor: pointer;
  font-size: 14px;
}

.tag-suggestions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.suggestion-tag {
  padding: 4px 10px;
  background: #f5f5f5;
  color: #666;
  border-radius: 15px;
  cursor: pointer;
  transition: all 0.2s;
}

.suggestion-tag:hover {
  background: #e8f5e9;
  color: #11998e;
}

.suggestion-tag.selected {
  background: #11998e;
  color: white;
}

.tags-input input {
  margin-top: 10px;
}

.editor-wrapper {
  min-height: 300px;
}

.form-actions {
  display: flex;
  gap: 15px;
  margin-top: 20px;
}

.save-btn {
  padding: 12px 30px;
  background: #11998e;
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-size: 16px;
}

.save-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.cancel-btn {
  padding: 12px 30px;
  background: #f5f5f5;
  color: #666;
  border-radius: 6px;
  text-decoration: none;
  font-size: 16px;
}
</style>