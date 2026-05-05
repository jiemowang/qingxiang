<template>
  <div class="knowledge-categories-container">
    <!-- 头部导航 -->
    <header class="header">
      <div class="logo">知识库 - 分类管理</div>
      <div class="nav">
        <router-link to="/knowledge" class="nav-link">文档列表</router-link>
        <router-link to="/knowledge/categories" class="nav-link active">分类管理</router-link>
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

    <div class="categories-content">
      <div class="toolbar">
        <button class="add-btn" @click="showAddModal = true">新建分类</button>
      </div>

      <!-- 分类树 -->
      <div class="categories-tree">
        <div v-if="categories.length === 0" class="empty">暂无分类</div>
        <CategoryNode
          v-for="cat in categories"
          :key="cat.id"
          :category="cat"
          :level="0"
          @edit="editCategory"
          @delete="deleteCategory"
          @add-child="addChildCategory"
        />
      </div>
    </div>

    <!-- 添加/编辑分类弹窗 -->
    <div v-if="showAddModal || showEditModal" class="modal">
      <div class="modal-content">
        <div class="modal-header">
          <h3>{{ showEditModal ? '编辑分类' : '新建分类' }}</h3>
          <button class="close-btn" @click="closeModal">×</button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label>分类名称</label>
            <input v-model="form.name" placeholder="请输入分类名称" />
          </div>
          <div class="form-group">
            <label>父级分类</label>
            <select v-model="form.parent_id">
              <option value="">无（顶级分类）</option>
              <option v-for="cat in flatCategories" :key="cat.id" :value="cat.id">
                {{ cat.name }}
              </option>
            </select>
          </div>
          <div class="form-group">
            <label>描述</label>
            <textarea v-model="form.description" placeholder="请输入分类描述"></textarea>
          </div>
          <div class="form-group">
            <label>排序</label>
            <input v-model.number="form.sort_order" type="number" placeholder="排序值" />
          </div>
        </div>
        <div class="modal-footer">
          <button class="save-btn" @click="saveCategory">保存</button>
          <button class="cancel-btn" @click="closeModal">取消</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed, h, defineComponent } from 'vue';
import { useRouter } from 'vue-router';
import { knowledgeApi } from '../api';
import { userStore } from '../stores/user';

const router = useRouter();
const user = computed(() => userStore.state.user);

const categories = ref([]);
const showAddModal = ref(false);
const showEditModal = ref(false);
const editingId = ref(null);
const form = ref({
  name: '',
  parent_id: '',
  description: '',
  sort_order: 0
});

const flatCategories = computed(() => {
  const result = [];
  const flatten = (cats) => {
    cats.forEach(cat => {
      result.push(cat);
      if (cat.children?.length > 0) {
        flatten(cat.children);
      }
    });
  };
  flatten(categories.value);
  return result;
});

onMounted(async () => {
  await loadCategories();
});

const loadCategories = async () => {
  const res = await knowledgeApi.getCategories();
  categories.value = res.data;
};

const editCategory = (cat) => {
  editingId.value = cat.id;
  form.value = {
    name: cat.name,
    parent_id: cat.parent_id || '',
    description: cat.description || '',
    sort_order: cat.sort_order || 0
  };
  showEditModal.value = true;
};

const addChildCategory = (parentId) => {
  editingId.value = null;
  form.value = {
    name: '',
    parent_id: parentId,
    description: '',
    sort_order: 0
  };
  showAddModal.value = true;
};

const deleteCategory = async (cat) => {
  if (!confirm(`确定要删除分类 "${cat.name}" 吗？`)) return;
  try {
    await knowledgeApi.deleteCategory(cat.id);
    await loadCategories();
  } catch (e) {
    alert(e.response?.data?.error || '删除失败');
  }
};

const saveCategory = async () => {
  if (!form.value.name.trim()) {
    alert('请输入分类名称');
    return;
  }

  try {
    const data = {
      name: form.value.name.trim(),
      parent_id: form.value.parent_id ? parseInt(form.value.parent_id) : null,
      description: form.value.description.trim(),
      sort_order: form.value.sort_order
    };

    if (showEditModal.value) {
      await knowledgeApi.updateCategory(editingId.value, data);
    } else {
      await knowledgeApi.createCategory(data);
    }

    closeModal();
    await loadCategories();
  } catch (e) {
    alert(e.response?.data?.error || '保存失败');
  }
};

const closeModal = () => {
  showAddModal.value = false;
  showEditModal.value = false;
  editingId.value = null;
  form.value = { name: '', parent_id: '', description: '', sort_order: 0 };
};

const logout = () => {
  userStore.clearUser();
  router.push('/login');
};

// 分类节点组件
const CategoryNode = defineComponent({
  props: ['category', 'level'],
  emits: ['edit', 'delete', 'add-child'],
  setup(props, { emit }) {
    return () => h('div', {
      class: 'category-node',
      style: { paddingLeft: `${props.level * 20}px` }
    }, [
      h('div', { class: 'category-item' }, [
        h('span', { class: 'category-icon' }, props.category.children?.length > 0 ? '📁' : '📄'),
        h('span', { class: 'category-name' }, props.category.name),
        h('span', { class: 'category-count' }, `(${props.category.doc_count} 篇文档)`),
        h('div', { class: 'category-actions' }, [
          h('button', { class: 'action-btn', onClick: () => emit('add-child', props.category.id) }, '添加子分类'),
          h('button', { class: 'action-btn', onClick: () => emit('edit', props.category) }, '编辑'),
          h('button', { class: 'action-btn delete', onClick: () => emit('delete', props.category) }, '删除')
        ])
      ]),
      props.category.children?.length > 0 ? h('div', { class: 'category-children' },
        props.category.children.map(child => h(CategoryNode, {
          category: child,
          level: props.level + 1,
          onEdit: (c) => emit('edit', c),
          onDelete: (c) => emit('delete', c),
          onAddChild: (id) => emit('add-child', id)
        }))
      ) : null
    ]);
  }
});
</script>

<style scoped>
.knowledge-categories-container {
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

.nav-link.active {
  color: white;
  font-weight: 500;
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

.categories-content {
  max-width: 900px;
  margin: 20px auto;
  background: white;
  padding: 20px;
  border-radius: 8px;
}

.toolbar {
  display: flex;
  justify-content: flex-end;
  margin-bottom: 20px;
}

.add-btn {
  padding: 10px 20px;
  background: #11998e;
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
}

.categories-tree {
  padding: 10px;
}

.empty {
  text-align: center;
  color: #999;
  padding: 40px;
}

.category-node {
  margin-bottom: 5px;
}

.category-item {
  display: flex;
  align-items: center;
  padding: 10px;
  background: #f5f5f5;
  border-radius: 6px;
  gap: 10px;
}

.category-icon {
  font-size: 18px;
}

.category-name {
  font-weight: 500;
  color: #333;
}

.category-count {
  color: #999;
  font-size: 13px;
}

.category-actions {
  display: flex;
  gap: 8px;
  margin-left: auto;
}

.action-btn {
  padding: 4px 10px;
  background: #e0e0e0;
  color: #666;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
}

.action-btn:hover {
  background: #11998e;
  color: white;
}

.action-btn.delete:hover {
  background: #ff6b6b;
  color: white;
}

.category-children {
  margin-top: 5px;
}

.modal {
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
  width: 400px;
  max-width: 90%;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 15px;
}

.modal-header h3 {
  font-size: 18px;
  color: #333;
}

.close-btn {
  background: none;
  border: none;
  font-size: 24px;
  cursor: pointer;
  color: #666;
}

.modal-body {
  margin-bottom: 20px;
}

.form-group {
  margin-bottom: 15px;
}

.form-group label {
  display: block;
  color: #333;
  font-weight: 500;
  margin-bottom: 8px;
}

.form-group input, .form-group select, .form-group textarea {
  width: 100%;
  padding: 10px;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  font-size: 14px;
}

.form-group textarea {
  resize: vertical;
  min-height: 60px;
}

.modal-footer {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
}

.save-btn {
  padding: 10px 20px;
  background: #11998e;
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
}

.cancel-btn {
  padding: 10px 20px;
  background: #f5f5f5;
  color: #666;
  border: none;
  border-radius: 6px;
  cursor: pointer;
}
</style>