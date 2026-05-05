<template>
  <div class="vote-chart">
    <!-- 图表类型切换 -->
    <div class="chart-type-switch">
      <button
        :class="['type-btn', { active: chartType === 'bar' }]"
        @click="chartType = 'bar'"
      >
        柱状图
      </button>
      <button
        :class="['type-btn', { active: chartType === 'pie' }]"
        @click="chartType = 'pie'"
      >
        饼图
      </button>
    </div>

    <!-- 柱状图 -->
    <div v-if="chartType === 'bar'" class="bar-chart">
      <div class="bar-container">
        <div v-for="(opt, index) in options" :key="opt.id" class="bar-item">
          <div class="bar-label">{{ opt.content }}</div>
          <div class="bar-wrapper">
            <div
              class="bar-fill"
              :style="{
                width: opt.percentage + '%',
                backgroundColor: colors[index % colors.length]
              }"
            >
              <span class="bar-value">{{ opt.vote_count }}</span>
            </div>
          </div>
          <div class="bar-percent">{{ opt.percentage }}%</div>
        </div>
      </div>
    </div>

    <!-- 饼图 -->
    <div v-if="chartType === 'pie'" class="pie-chart">
      <div class="pie-container">
        <!-- 使用 SVG 绘制饼图 -->
        <svg viewBox="0 0 200 200" class="pie-svg">
          <g transform="translate(100, 100)">
            <!-- 绘制饼图扇区 -->
            <path
              v-for="(segment, index) in pieSegments"
              :key="index"
              :d="segment.path"
              :fill="colors[index % colors.length]"
              class="pie-segment"
              @mouseenter="hoveredIndex = index"
              @mouseleave="hoveredIndex = -1"
            />
            <!-- 中心圆（可选，创建环形图效果） -->
            <circle cx="0" cy="0" r="40" fill="white" />
          </g>
        </svg>
        <!-- 悬浮提示 -->
        <div v-if="hoveredIndex >= 0" class="pie-tooltip">
          <div class="tooltip-label">{{ options[hoveredIndex]?.content }}</div>
          <div class="tooltip-value">{{ options[hoveredIndex]?.vote_count }}票 ({{ options[hoveredIndex]?.percentage }}%)</div>
        </div>
      </div>
      <!-- 饼图图例 -->
      <div class="pie-legend">
        <div v-for="(opt, index) in options" :key="opt.id" class="legend-item">
          <span class="legend-color" :style="{ backgroundColor: colors[index % colors.length] }"></span>
          <span class="legend-label">{{ opt.content }}</span>
          <span class="legend-percent">{{ opt.percentage }}%</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue';

const props = defineProps({
  options: {
    type: Array,
    required: true,
    default: () => []
  }
});

const chartType = ref('bar');
const hoveredIndex = ref(-1);

// 预定义颜色
const colors = [
  '#667eea',
  '#52c41a',
  '#fa8c16',
  '#1890ff',
  '#722ed1',
  '#eb2f96',
  '#13c2c2',
  '#faad14'
];

// 计算饼图扇区路径
const pieSegments = computed(() => {
  const total = props.options.reduce((sum, opt) => sum + (opt.vote_count || 0), 0);
  if (total === 0) return [];

  let currentAngle = -90; // 从顶部开始
  const radius = 80;
  const innerRadius = 40;

  return props.options.map((opt, index) => {
    const percentage = (opt.vote_count || 0) / total;
    const angle = percentage * 360;
    const endAngle = currentAngle + angle;

    // 计算扇区路径（环形图）
    const startRad = (currentAngle * Math.PI) / 180;
    const endRad = (endAngle * Math.PI) / 180;

    const x1 = Math.cos(startRad) * radius;
    const y1 = Math.sin(startRad) * radius;
    const x2 = Math.cos(endRad) * radius;
    const y2 = Math.sin(endRad) * radius;
    const x3 = Math.cos(endRad) * innerRadius;
    const y3 = Math.sin(endRad) * innerRadius;
    const x4 = Math.cos(startRad) * innerRadius;
    const y4 = Math.sin(startRad) * innerRadius;

    const largeArc = angle > 180 ? 1 : 0;

    const path = `
      M ${x1} ${y1}
      A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2}
      L ${x3} ${y3}
      A ${innerRadius} ${innerRadius} 0 ${largeArc} 0 ${x4} ${y4}
      Z
    `;

    currentAngle = endAngle;
    return { path, percentage };
  });
});
</script>

<style scoped>
.vote-chart {
  background: #fff;
  padding: 20px;
  border-radius: 8px;
}

.chart-type-switch {
  display: flex;
  gap: 10px;
  margin-bottom: 20px;
}

.type-btn {
  padding: 8px 16px;
  background: #f5f5f5;
  border: 1px solid #e0e0e0;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  transition: all 0.2s;
}

.type-btn.active {
  background: #667eea;
  color: white;
  border-color: #667eea;
}

/* 柱状图样式 */
.bar-chart {
  padding: 10px 0;
}

.bar-container {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.bar-item {
  display: flex;
  align-items: center;
  gap: 10px;
}

.bar-label {
  min-width: 120px;
  font-size: 14px;
  color: #333;
  text-align: right;
}

.bar-wrapper {
  flex: 1;
  height: 30px;
  background: #f0f0f0;
  border-radius: 4px;
  overflow: hidden;
  position: relative;
}

.bar-fill {
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  padding-right: 10px;
  transition: width 0.5s ease;
  border-radius: 4px;
}

.bar-value {
  color: white;
  font-size: 12px;
  font-weight: bold;
}

.bar-percent {
  min-width: 50px;
  font-size: 14px;
  color: #666;
  text-align: right;
}

/* 饼图样式 */
.pie-chart {
  display: flex;
  gap: 30px;
  align-items: center;
}

.pie-container {
  position: relative;
  width: 200px;
  height: 200px;
}

.pie-svg {
  width: 100%;
  height: 100%;
}

.pie-segment {
  transition: transform 0.2s;
  cursor: pointer;
}

.pie-segment:hover {
  transform: scale(1.05);
  filter: brightness(1.1);
}

.pie-tooltip {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  background: rgba(0, 0, 0, 0.8);
  color: white;
  padding: 10px 15px;
  border-radius: 4px;
  text-align: center;
  z-index: 10;
}

.tooltip-label {
  font-size: 14px;
  margin-bottom: 5px;
}

.tooltip-value {
  font-size: 12px;
}

.pie-legend {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 10px;
}

.legend-color {
  width: 16px;
  height: 16px;
  border-radius: 2px;
}

.legend-label {
  font-size: 14px;
  color: #333;
}

.legend-percent {
  font-size: 13px;
  color: #666;
  margin-left: auto;
}
</style>