<template>
  <div class="categories-container">
    <!-- 头部导航 -->
    <header class="header">
      <router-link to="/" class="back-link">← 返回首页</router-link>
      <span class="title">版块管理</span>
    </header>

    <!-- 新建版块 -->
    <div class="create-section">
      <h2>新建版块</h2>
      <div class="create-form">
        <input v-model="newName" placeholder="版块名称" />
        <input v-model="newDesc" placeholder="版块描述（可选）" />
        <input v-model.number="newOrder" placeholder="排序（数字越小越靠前）" type="number" />
        <button @click="createCategory" :disabled="!newName.trim()">
          创建
        </button>
      </div>
    </div>

    <!-- 版块列表 -->
    <div class="category-list">
      <h2>版块列表</h2>

      <div
        v-for="cat in categories"
        :key="cat.id"
        class="category-item"
      >
        <div class="cat-info">
          <span class="cat-name">{{ cat.name }}</span>
          <span class="cat-desc">{{ cat.description }}</span>
          <span class="cat-order">排序: {{ cat.sort_order }}</span>
          <span class="cat-count">帖子: {{ cat.post_count }}</span>
        </div>
        <div class="cat-actions">
          <button @click="editCategory(cat)">编辑</button>
          <button @click="deleteCategory(cat.id)" class="delete-btn">删除</button>
        </div>
      </div>
    </div>

    <!-- 编辑弹窗 -->
    <div v-if="editingCategory" class="modal">
      <div class="modal-content">
        <h3>编辑版块</h3>
        <input v-model="editingCategory.name" placeholder="版块名称" />
        <input v-model="editingCategory.description" placeholder="版块描述" />
        <input v-model.number="editingCategory.sort_order" placeholder="排序" type="number" />
        <div class="modal-actions">
          <button @click="saveEdit">保存</button>
          <button @click="cancelEdit" class="cancel-btn">取消</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { categoryApi } from '../api';

const categories = ref([]);
const newName = ref('');
const newDesc = ref('');
const newOrder = ref(0);
const editingCategory = ref(null);

onMounted(async () => {
  await loadCategories();
});

const loadCategories = async () => {
  const res = await categoryApi.getAll();
  categories.value = res.data;
};

const createCategory = async () => {
  try {
    await categoryApi.create({
      name: newName.value,
      description: newDesc.value,
      sort_order: newOrder.value
    });
    newName.value = '';
    newDesc.value = '';
    newOrder.value = 0;
    await loadCategories();
  } catch (e) {
    console.error(e);
  }
};

const editCategory = (cat) => {
  editingCategory.value = { ...cat };
};

const saveEdit = async () => {
  try {
    await categoryApi.update(editingCategory.value.id, {
      name: editingCategory.value.name,
      description: editingCategory.value.description,
      sort_order: editingCategory.value.sort_order
    });
    editingCategory.value = null;
    await loadCategories();
  } catch (e) {
    console.error(e);
  }
};

const cancelEdit = () => {
  editingCategory.value = null;
};

const deleteCategory = async (id) => {
  if (!confirm('确定删除这个版块？版块下的帖子不会被删除。')) return;
  try {
    await categoryApi.delete(id);
    await loadCategories();
  } catch (e) {
    console.error(e);
  }
};
</script>

<style scoped>
.categories-container {
  min-height: 100vh;
  background: #f5f5f5;
}

.header {
  background: white;
  padding: 0 20px;
  height: 60px;
  display: flex;
  align-items: center;
  gap: 20px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.back-link {
  color: #667eea;
  text-decoration: none;
  font-weight: 500;
}

.title {
  font-size: 18px;
  color: #333;
}

.create-section, .category-list {
  background: white;
  margin: 20px;
  padding: 20px;
  border-radius: 8px;
}

.create-section h2, .category-list h2 {
  margin-bottom: 15px;
  color: #333;
}

.create-form {
  display: flex;
  gap: 10px;
}

.create-form input {
  padding: 10px;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  outline: none;
}

.create-form input:first-child {
  flex: 1;
}

.create-form button {
  padding: 10px 20px;
  background: #667eea;
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
}

.create-form button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.category-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 15px;
  border: 1px solid #eee;
  border-radius: 6px;
  margin-bottom: 10px;
}

.cat-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.cat-name {
  font-weight: 500;
  color: #333;
}

.cat-desc {
  color: #666;
  font-size: 13px;
}

.cat-order, .cat-count {
  font-size: 12px;
  color: #999;
}

.cat-actions {
  display: flex;
  gap: 10px;
}

.cat-actions button {
  padding: 6px 12px;
  background: #f0f0f0;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.delete-btn {
  background: #ff6b6b;
  color: white;
}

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
}

.modal-content {
  background: white;
  padding: 30px;
  border-radius: 8px;
  width: 400px;
}

.modal-content h3 {
  margin-bottom: 20px;
}

.modal-content input {
  width: 100%;
  padding: 10px;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  margin-bottom: 10px;
  outline: none;
}

.modal-actions {
  display: flex;
  gap: 10px;
  margin-top: 20px;
}

.modal-actions button {
  padding: 10px 20px;
  border: none;
  border-radius: 6px;
  cursor: pointer;
}

.modal-actions button:first-child {
  background: #667eea;
  color: white;
}

.cancel-btn {
  background: #f0f0f0;
}

/* 移动端适配 */
@media (max-width: 768px) {
  .header {
    height: 50px;
    padding: 0 10px;
  }

  .back-link {
    font-size: 14px;
  }

  .title {
    font-size: 16px;
  }

  .create-section, .category-list {
    margin: 10px;
    padding: 15px;
  }

  .create-form {
    flex-wrap: wrap;
  }

  .create-form input {
    width: 100%;
    font-size: 16px;
  }

  .create-form button {
    width: 100%;
  }

  .category-item {
    flex-wrap: wrap;
    gap: 10px;
    padding: 12px;
  }

  .cat-info {
    width: 100%;
  }

  .cat-actions {
    width: 100%;
    justify-content: flex-start;
  }

  .modal-content {
    width: 95%;
    padding: 20px;
  }
}
</style>