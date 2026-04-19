<template>
  <div class="points-badge">
    <span class="level-icon" :class="levelClass">Lv{{ level }}</span>
    <span class="points">{{ points }}</span>
  </div>
</template>

<script setup>
import { computed } from 'vue';

const props = defineProps({
  level: { type: Number, default: 1 },
  points: { type: Number, default: 0 }
});

const levelClass = computed(() => {
  if (props.level >= 7) return 'diamond';
  if (props.level >= 6) return 'master';
  if (props.level >= 5) return 'expert';
  if (props.level >= 4) return 'skilled';
  return '';
});
</script>

<style scoped>
.points-badge {
  display: flex;
  gap: 5px;
  align-items: center;
}

.level-icon {
  padding: 2px 6px;
  border-radius: 4px;
  font-size: 10px;
  font-weight: bold;
  background: #f0f0f0;
  color: #666;
}

.level-icon.skilled {
  background: #667eea;
  color: white;
}

.level-icon.expert {
  background: #52c41a;
  color: white;
}

.level-icon.master {
  background: #fa8c16;
  color: white;
}

.level-icon.diamond {
  background: #722ed1;
  color: white;
}

.points {
  font-size: 12px;
  color: #666;
}
</style>