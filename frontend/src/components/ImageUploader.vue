<template>
  <div class="image-uploader">
    <div class="upload-area" @click="triggerUpload" @dragover.prevent="onDragOver" @dragleave="onDragLeave" @drop.prevent="onDrop">
      <div v-if="!uploading && images.length === 0" class="upload-placeholder">
        <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
          <circle cx="8.5" cy="8.5" r="1.5"/>
          <polyline points="21 15 16 10 5 21"/>
        </svg>
        <p>点击或拖拽上传图片</p>
        <p class="hint">支持 JPG、PNG、GIF，单张最大 5MB</p>
      </div>

      <div v-if="uploading" class="uploading-state">
        <div class="spinner"></div>
        <p>上传中...</p>
      </div>
    </div>

    <div v-if="images.length > 0" class="image-list">
      <div v-for="(img, index) in images" :key="index" class="image-item">
        <img :src="img.url" :alt="img.name" />
        <div class="image-actions">
          <button @click="insertImage(img)" class="insert-btn">插入</button>
          <button @click="removeImage(index)" class="remove-btn">×</button>
        </div>
      </div>
      <div class="upload-more" @click="triggerUpload">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <line x1="12" y1="5" x2="12" y2="19"/>
          <line x1="5" y1="12" x2="19" y2="12"/>
        </svg>
      </div>
    </div>

    <input ref="fileInput" type="file" accept="image/*" multiple @change="onFileChange" style="display: none" />
  </div>
</template>

<script setup>
import { ref, defineEmits } from 'vue';
import { attachmentApi } from '../api';

const emit = defineEmits(['insert', 'upload-success']);

const fileInput = ref(null);
const images = ref([]);
const uploading = ref(false);
const isDragOver = ref(false);

const triggerUpload = () => {
  if (!uploading.value) {
    fileInput.value.click();
  }
};

const onDragOver = () => {
  isDragOver.value = true;
};

const onDragLeave = () => {
  isDragOver.value = false;
};

const onDrop = (e) => {
  isDragOver.value = false;
  const files = e.dataTransfer.files;
  handleFiles(files);
};

const onFileChange = (e) => {
  const files = e.target.files;
  handleFiles(files);
  e.target.value = ''; // Reset input
};

const handleFiles = async (files) => {
  const validFiles = Array.from(files).filter(file => {
    // Check file type
    if (!file.type.startsWith('image/')) {
      alert(`${file.name} 不是图片文件`);
      return false;
    }
    // Check file size (5MB limit)
    if (file.size > 5 * 1024 * 1024) {
      alert(`${file.name} 超过 5MB 限制`);
      return false;
    }
    return true;
  });

  if (validFiles.length === 0) return;

  uploading.value = true;

  try {
    for (const file of validFiles) {
      const res = await attachmentApi.uploadImage(file);
      if (res.data.success) {
        const imgData = {
          id: res.data.data.id,
          url: res.data.data.url,
          name: file.name
        };
        images.value.push(imgData);
        emit('upload-success', imgData);
      }
    }
  } catch (e) {
    console.error('Upload error:', e);
    alert('上传失败，请重试');
  } finally {
    uploading.value = false;
  }
};

const insertImage = (img) => {
  emit('insert', img);
};

const removeImage = (index) => {
  images.value.splice(index, 1);
};
</script>

<style scoped>
.image-uploader {
  margin-top: 10px;
}

.upload-area {
  border: 2px dashed #e0e0e0;
  border-radius: 8px;
  padding: 20px;
  text-align: center;
  cursor: pointer;
  transition: all 0.3s;
}

.upload-area:hover {
  border-color: #667eea;
  background: #f8f9ff;
}

.upload-placeholder .icon {
  width: 48px;
  height: 48px;
  color: #999;
  margin-bottom: 10px;
}

.upload-placeholder p {
  color: #666;
  margin: 5px 0;
}

.upload-placeholder .hint {
  color: #999;
  font-size: 12px;
}

.uploading-state {
  padding: 20px;
}

.spinner {
  width: 30px;
  height: 30px;
  border: 3px solid #e0e0e0;
  border-top-color: #667eea;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin: 0 auto 10px;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.image-list {
  display: flex;
  gap: 10px;
  margin-top: 10px;
  flex-wrap: wrap;
}

.image-item {
  position: relative;
  width: 100px;
  height: 100px;
  border-radius: 6px;
  overflow: hidden;
  border: 1px solid #e0e0e0;
}

.image-item img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.image-actions {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  display: flex;
  justify-content: space-between;
  padding: 5px;
  background: rgba(0,0,0,0.5);
}

.insert-btn {
  padding: 3px 8px;
  background: #667eea;
  color: white;
  border: none;
  border-radius: 3px;
  cursor: pointer;
  font-size: 12px;
}

.remove-btn {
  padding: 3px 8px;
  background: #ff4444;
  color: white;
  border: none;
  border-radius: 3px;
  cursor: pointer;
  font-size: 12px;
}

.upload-more {
  width: 100px;
  height: 100px;
  border: 2px dashed #e0e0e0;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.3s;
}

.upload-more:hover {
  border-color: #667eea;
  background: #f8f9ff;
}

.upload-more svg {
  width: 24px;
  height: 24px;
  color: #999;
}
</style>