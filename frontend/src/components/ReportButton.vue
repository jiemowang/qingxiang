<template>
  <button class="report-btn" @click="showModal = true" :disabled="disabled">
    <span class="icon">🚨</span>
    <span>举报</span>
  </button>

  <div v-if="showModal" class="modal">
    <div class="modal-content">
      <h2>举报内容</h2>
      <p class="target-info">
        举报对象: {{ targetType === 'post' ? '帖子' : '评论' }}
      </p>

      <div class="reason-select">
        <label>举报原因</label>
        <div class="reason-options">
          <label>
            <input type="radio" v-model="reason" value="spam" />
            广告/垃圾内容
          </label>
          <label>
            <input type="radio" v-model="reason" value="abuse" />
            辱骂/人身攻击
          </label>
          <label>
            <input type="radio" v-model="reason" value="adult" />
            色情/低俗内容
          </label>
          <label>
            <input type="radio" v-model="reason" value="political" />
            政治/敏感话题
          </label>
          <label>
            <input type="radio" v-model="reason" value="other" />
            其他
          </label>
        </div>
      </div>

      <div class="notes-input">
        <label>备注（可选）</label>
        <textarea v-model="notes" placeholder="请补充举报详情..."></textarea>
      </div>

      <div class="actions">
        <button @click="submitReport" class="submit-btn" :disabled="!reason">提交举报</button>
        <button @click="showModal = false" class="cancel-btn">取消</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { reportApi } from '../api';

const props = defineProps({
  targetType: { type: String, required: true },
  targetId: { type: Number, required: true },
  disabled: { type: Boolean, default: false }
});

const showModal = ref(false);
const reason = ref('');
const notes = ref('');

const submitReport = async () => {
  if (!reason.value) return;

  try {
    await reportApi.submit({
      target_type: props.targetType,
      target_id: props.targetId,
      reason: reason.value,
      notes: notes.value
    });
    showModal.value = false;
    reason.value = '';
    notes.value = '';
    alert('举报已提交，我们会尽快处理');
  } catch (e) {
    if (e.response?.data?.error) {
      alert(e.response.data.error);
    } else {
      alert('提交失败，请稍后重试');
    }
  }
};
</script>

<style scoped>
.report-btn {
  display: flex;
  gap: 5px;
  align-items: center;
  padding: 4px 8px;
  border: 1px solid #e0e0e0;
  background: white;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
}

.report-btn:hover {
  background: #f5f5f5;
}

.report-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.icon {
  font-size: 14px;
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
  padding: 20px;
  border-radius: 12px;
  width: 400px;
  max-width: 90vw;
}

.modal-content h2 {
  margin: 0 0 15px;
}

.target-info {
  color: #666;
  margin-bottom: 15px;
}

.reason-select {
  margin-bottom: 15px;
}

.reason-select label {
  display: block;
  font-weight: 500;
  margin-bottom: 10px;
}

.reason-options label {
  display: flex;
  gap: 8px;
  padding: 8px 0;
  font-size: 14px;
}

.notes-input {
  margin-bottom: 15px;
}

.notes-input label {
  display: block;
  font-weight: 500;
  margin-bottom: 5px;
}

.notes-input textarea {
  width: 100%;
  padding: 8px;
  border: 1px solid #e0e0e0;
  border-radius: 4px;
  resize: none;
  height: 60px;
}

.actions {
  display: flex;
  gap: 10px;
}

.submit-btn {
  padding: 8px 16px;
  background: #ff4d4f;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.submit-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.cancel-btn {
  padding: 8px 16px;
  background: #f0f0f0;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}
</style>