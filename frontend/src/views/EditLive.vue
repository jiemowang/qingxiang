<template>
  <div class="edit-live-container">
    <div class="page-header">
      <h1>编辑直播</h1>
      <button class="btn-back" @click="goBack">返回</button>
    </div>

    <div v-if="loading" class="loading-state">
      <span class="spinner"></span>
      <p>加载中...</p>
    </div>

    <div v-else-if="live && live.status === 'pending'" class="edit-form-wrapper">
      <form class="live-form" @submit.prevent="handleSubmit">
        <div class="form-group">
          <label class="required">直播标题</label>
          <input
            v-model="form.title"
            type="text"
            placeholder="请输入直播标题"
            maxlength="100"
            required
          />
          <span class="char-count">{{ form.title.length }}/100</span>
        </div>

        <div class="form-group">
          <label>直播描述</label>
          <textarea
            v-model="form.description"
            placeholder="请输入直播描述（可选）"
            maxlength="500"
            rows="4"
          ></textarea>
          <span class="char-count">{{ form.description.length }}/500</span>
        </div>

        <div class="form-group">
          <label class="required">开始时间</label>
          <input
            v-model="form.start_time"
            type="datetime-local"
            required
          />
          <p class="hint">开始时间需大于当前时间</p>
        </div>

        <div class="form-group">
          <label>封面图片</label>
          <div class="cover-upload">
            <div v-if="coverPreview" class="cover-preview">
              <img :src="coverPreview" alt="封面预览" />
              <button class="remove-cover" @click="removeCover">删除</button>
            </div>
            <div v-else class="upload-area" @click="triggerUpload">
              <span class="upload-icon">+</span>
              <span class="upload-text">上传封面</span>
            </div>
            <input
              ref="fileInput"
              type="file"
              accept="image/*"
              style="display: none"
              @change="handleFileChange"
            />
          </div>
        </div>

        <div class="form-actions">
          <button type="button" class="btn-cancel" @click="goBack">取消</button>
          <button type="submit" class="btn-submit" :disabled="submitting">
            {{ submitting ? '保存中...' : '保存修改' }}
          </button>
        </div>
      </form>

      <div v-if="error" class="error-message">{{ error }}</div>
    </div>

    <div v-else-if="live && live.status !== 'pending'" class="cannot-edit">
      <p>直播已开始或已结束，无法编辑</p>
      <button class="btn-primary" @click="goToDetail">查看直播</button>
    </div>

    <div v-else class="not-found">
      <p>直播不存在或无权限编辑</p>
      <button class="btn-primary" @click="goBack">返回列表</button>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { liveApi, attachmentApi } from '../api';

const router = useRouter();
const route = useRoute();

const liveId = route.params.id;
const live = ref(null);
const loading = ref(true);

const form = ref({
  title: '',
  description: '',
  start_time: '',
  cover_url: ''
});

const coverPreview = ref('');
const fileInput = ref(null);
const submitting = ref(false);
const error = ref('');

const loadLive = async () => {
  loading.value = true;
  try {
    const res = await liveApi.getLive(liveId);
    live.value = res.data;

    if (live.value && live.value.can_edit && live.value.status === 'pending') {
      form.value.title = live.value.title;
      form.value.description = live.value.description || '';
      form.value.start_time = formatDateTimeLocal(new Date(live.value.start_time));
      form.value.cover_url = live.value.cover_url || '';
      coverPreview.value = live.value.cover_url || '';
    }
  } catch (err) {
    console.error('加载直播失败:', err);
    live.value = null;
  } finally {
    loading.value = false;
  }
};

const formatDateTimeLocal = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${year}-${month}-${day}T${hours}:${minutes}`;
};

const triggerUpload = () => {
  fileInput.value.click();
};

const handleFileChange = async (e) => {
  const file = e.target.files[0];
  if (!file) return;

  if (!file.type.startsWith('image/')) {
    error.value = '请上传图片文件';
    return;
  }

  if (file.size > 5 * 1024 * 1024) {
    error.value = '图片大小不能超过5MB';
    return;
  }

  coverPreview.value = URL.createObjectURL(file);

  try {
    const res = await attachmentApi.uploadImage(file, 'live_cover');
    form.value.cover_url = res.data.url;
    error.value = '';
  } catch (err) {
    console.error('上传封面失败:', err);
    error.value = '上传封面失败，请重试';
    coverPreview.value = live.value?.cover_url || '';
  }
};

const removeCover = () => {
  coverPreview.value = '';
  form.value.cover_url = '';
  if (fileInput.value) {
    fileInput.value.value = '';
  }
};

const handleSubmit = async () => {
  error.value = '';

  if (!form.value.title.trim()) {
    error.value = '请输入直播标题';
    return;
  }

  if (!form.value.start_time) {
    error.value = '请选择开始时间';
    return;
  }

  const startTime = new Date(form.value.start_time);
  const now = new Date();
  if (startTime < now) {
    error.value = '开始时间不能早于当前时间';
    return;
  }

  submitting.value = true;
  try {
    await liveApi.updateLive(liveId, {
      title: form.value.title.trim(),
      description: form.value.description.trim(),
      start_time: form.value.start_time,
      cover_url: form.value.cover_url
    });

    router.push(`/lives/${liveId}`);
  } catch (err) {
    console.error('更新直播失败:', err);
    error.value = err.response?.data?.error || '更新直播失败，请重试';
  } finally {
    submitting.value = false;
  }
};

const goBack = () => {
  router.push('/lives');
};

const goToDetail = () => {
  router.push(`/lives/${liveId}`);
};

onMounted(() => {
  loadLive();
});
</script>

<style scoped>
.edit-live-container {
  max-width: 800px;
  margin: 0 auto;
  padding: 20px;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 30px;
}

.page-header h1 {
  font-size: 24px;
  color: #333;
}

.btn-back {
  padding: 8px 16px;
  border: 1px solid #d9d9d9;
  background: white;
  border-radius: 4px;
  cursor: pointer;
}

.btn-back:hover {
  border-color: #1890ff;
  color: #1890ff;
}

.loading-state {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  padding: 50px;
}

.spinner {
  width: 40px;
  height: 40px;
  border: 3px solid #f3f3f3;
  border-top: 3px solid #1890ff;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.loading-state p {
  margin-top: 15px;
  color: #999;
}

.edit-form-wrapper {
  background: white;
  padding: 30px;
  border-radius: 8px;
  border: 1px solid #e8e8e8;
}

.live-form {
  display: flex;
  flex-direction: column;
  gap: 25px;
}

.form-group label {
  display: block;
  font-size: 14px;
  color: #333;
  margin-bottom: 8px;
  font-weight: 500;
}

.form-group label.required::after {
  content: '*';
  color: #f5222d;
  margin-left: 4px;
}

.form-group input[type="text"],
.form-group input[type="datetime-local"],
.form-group textarea {
  width: 100%;
  padding: 10px 15px;
  border: 1px solid #d9d9d9;
  border-radius: 4px;
  font-size: 14px;
  box-sizing: border-box;
}

.form-group input:focus,
.form-group textarea:focus {
  border-color: #1890ff;
  outline: none;
}

.char-count {
  display: block;
  text-align: right;
  font-size: 12px;
  color: #999;
  margin-top: 5px;
}

.hint {
  font-size: 12px;
  color: #999;
  margin-top: 5px;
}

.cover-upload {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.upload-area {
  width: 200px;
  height: 120px;
  border: 1px dashed #d9d9d9;
  border-radius: 4px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  cursor: pointer;
  transition: all 0.3s;
}

.upload-area:hover {
  border-color: #1890ff;
}

.upload-icon {
  font-size: 32px;
  color: #999;
}

.upload-text {
  font-size: 14px;
  color: #999;
  margin-top: 5px;
}

.cover-preview {
  position: relative;
  width: 200px;
  height: 120px;
}

.cover-preview img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 4px;
}

.remove-cover {
  position: absolute;
  top: 5px;
  right: 5px;
  padding: 4px 8px;
  background: rgba(0, 0, 0, 0.6);
  color: white;
  border: none;
  border-radius: 4px;
  font-size: 12px;
  cursor: pointer;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 15px;
}

.btn-cancel {
  padding: 10px 20px;
  border: 1px solid #d9d9d9;
  background: white;
  border-radius: 4px;
  cursor: pointer;
}

.btn-cancel:hover {
  border-color: #1890ff;
  color: #1890ff;
}

.btn-submit {
  padding: 10px 20px;
  background: #1890ff;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
}

.btn-submit:hover {
  background: #40a9ff;
}

.btn-submit:disabled {
  background: #d9d9d9;
  cursor: not-allowed;
}

.error-message {
  margin-top: 20px;
  padding: 10px 15px;
  background: #fff2f0;
  border: 1px solid #ffccc7;
  border-radius: 4px;
  color: #f5222d;
  font-size: 14px;
}

.cannot-edit,
.not-found {
  text-align: center;
  padding: 50px;
  background: white;
  border-radius: 8px;
  border: 1px solid #e8e8e8;
}

.cannot-edit p,
.not-found p {
  font-size: 16px;
  color: #666;
  margin-bottom: 20px;
}

.btn-primary {
  padding: 10px 20px;
  background: #1890ff;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.btn-primary:hover {
  background: #40a9ff;
}
</style>