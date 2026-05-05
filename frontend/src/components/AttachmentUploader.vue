<template>
  <div class="attachment-uploader">
    <div class="upload-area" @click="triggerUpload" @dragover.prevent="onDragOver" @dragleave="onDragLeave" @drop.prevent="onDrop">
      <div v-if="!uploading && attachments.length === 0" class="upload-placeholder">
        <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6z"/>
          <polyline points="14 2 14 8 20 8"/>
        </svg>
        <p>点击或拖拽上传附件</p>
        <p class="hint">支持 PDF、DOC、DOCX、XLSX、TXT、ZIP，单个最大 10MB</p>
      </div>

      <div v-if="uploading" class="uploading-state">
        <div class="spinner"></div>
        <p>上传中...</p>
      </div>
    </div>

    <div v-if="attachments.length > 0" class="attachment-list">
      <div v-for="(att, index) in attachments" :key="index" class="attachment-item">
        <div class="file-icon">{{ getFileIcon(att.filename) }}</div>
        <div class="file-info">
          <span class="file-name">{{ att.filename }}</span>
          <span class="file-size">{{ formatSize(att.filesize) }}</span>
        </div>
        <div class="file-actions">
          <button @click="insertAttachment(att)" class="insert-btn">插入</button>
          <button @click="removeAttachment(index)" class="remove-btn">×</button>
        </div>
      </div>
      <div class="upload-more" @click="triggerUpload">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <line x1="12" y1="5" x2="12" y2="19"/>
          <line x1="5" y1="12" x2="19" y2="12"/>
        </svg>
      </div>
    </div>

    <input ref="fileInput" type="file" accept=".pdf,.doc,.docx,.xlsx,.txt,.zip" @change="onFileChange" style="display: none" />
  </div>
</template>

<script setup>
import { ref, defineEmits } from 'vue';
import { attachmentApi } from '../api';

const emit = defineEmits(['insert', 'upload-success']);

const fileInput = ref(null);
const attachments = ref([]);
const uploading = ref(false);

const ALLOWED_TYPES = ['pdf', 'doc', 'docx', 'xlsx', 'txt', 'zip'];

const triggerUpload = () => {
  if (!uploading.value) {
    fileInput.value.click();
  }
};

const onDragOver = () => {};

const onDragLeave = () => {};

const onDrop = (e) => {
  const files = e.dataTransfer.files;
  handleFiles(files);
};

const onFileChange = (e) => {
  const files = e.target.files;
  handleFiles(files);
  e.target.value = '';
};

const handleFiles = async (files) => {
  const validFiles = Array.from(files).filter(file => {
    const ext = file.name.split('.').pop().toLowerCase();
    if (!ALLOWED_TYPES.includes(ext)) {
      alert(`${file.name} 格式不支持，仅支持 PDF、DOC、DOCX、XLSX、TXT、ZIP`);
      return false;
    }
    if (file.size > 10 * 1024 * 1024) {
      alert(`${file.name} 超过 10MB 限制`);
      return false;
    }
    return true;
  });

  if (validFiles.length === 0) return;

  uploading.value = true;

  try {
    for (const file of validFiles) {
      const res = await attachmentApi.uploadFile(file);
      if (res.data.success) {
        const attData = {
          id: res.data.data.id,
          url: res.data.data.url,
          filename: res.data.data.filename,
          filesize: res.data.data.filesize
        };
        attachments.value.push(attData);
        emit('upload-success', attData);
      }
    }
  } catch (e) {
    console.error('Upload error:', e);
    alert('上传失败，请重试');
  } finally {
    uploading.value = false;
  }
};

const insertAttachment = (att) => {
  emit('insert', att);
};

const removeAttachment = (index) => {
  attachments.value.splice(index, 1);
};

const getFileIcon = (filename) => {
  const ext = filename.split('.').pop().toLowerCase();
  const icons = {
    pdf: '📕',
    doc: '📘',
    docx: '📘',
    xlsx: '📊',
    txt: '📝',
    zip: '📦'
  };
  return icons[ext] || '📎';
};

const formatSize = (bytes) => {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
};
</script>

<style scoped>
.attachment-uploader {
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

.attachment-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 10px;
}

.attachment-item {
  display: flex;
  align-items: center;
  padding: 10px;
  background: #f5f5f5;
  border-radius: 6px;
  border: 1px solid #e0e0e0;
}

.file-icon {
  font-size: 24px;
  margin-right: 10px;
}

.file-info {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.file-name {
  font-weight: 500;
  color: #333;
}

.file-size {
  font-size: 12px;
  color: #999;
}

.file-actions {
  display: flex;
  gap: 5px;
}

.insert-btn {
  padding: 5px 10px;
  background: #667eea;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
}

.remove-btn {
  padding: 5px 10px;
  background: #ff4444;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
}

.upload-more {
  padding: 15px;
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