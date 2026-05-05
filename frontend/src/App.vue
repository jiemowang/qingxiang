<template>
  <router-view />
</template>

<script setup>
// 移动端检测
const isMobile = () => {
  return window.innerWidth <= 768;
};

// 提供给全局使用
window.isMobile = isMobile;

// 响应式检测
window.addEventListener('resize', () => {
  window.isMobile = isMobile();
});
</script>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

html {
  /* 平滑滚动 */
  scroll-behavior: smooth;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, 'Open Sans', 'Helvetica Neue', sans-serif;
  /* 防止 iOS Safari 中页面被拖动 */
  overscroll-behavior: none;
}

a {
  text-decoration: none;
}

button {
  font-family: inherit;
  cursor: pointer;
  /* 触摸优化 */
  touch-action: manipulation;
}

input, textarea, select {
  font-family: inherit;
}

/* 全局响应式样式 */
@media (max-width: 768px) {
  html {
    /* 移动端基础字号 */
    font-size: 15px;
  }

  body {
    /* 禁止横向滚动 */
    overflow-x: hidden;
    /* 安全区域适配（iOS） */
    padding-bottom: env(safe-area-inset-bottom);
  }

  /* 通用容器适配 */
  .container, .page-container, .content {
    padding: 12px !important;
    max-width: 100% !important;
  }

  /* 通用按钮适配 - 更大更易触摸 */
  .btn, button {
    min-height: 44px !important;
    padding: 10px 20px !important;
    font-size: 15px !important;
    border-radius: 8px !important;
  }

  /* 通用输入框适配 */
  input, textarea, select {
    font-size: 16px !important; /* 防止 iOS 自动缩放 */
    min-height: 44px !important;
    padding: 12px !important;
    border-radius: 8px !important;
  }

  /* 卡片适配 */
  .card {
    margin: 8px 0 !important;
    border-radius: 12px !important;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08) !important;
  }

  /* 表格横向滚动 */
  .table-container, table {
    overflow-x: auto;
    display: block;
  }

  /* 弹窗适配 */
  .modal, .modal-content {
    width: 95% !important;
    max-width: none !important;
    margin: 10px !important;
    border-radius: 12px !important;
  }

  /* 隐藏桌面端专用元素 */
  .desktop-only {
    display: none !important;
  }

  /* 标题适配 */
  h1 {
    font-size: 1.5rem !important;
  }
  h2 {
    font-size: 1.25rem !important;
  }
  h3 {
    font-size: 1.1rem !important;
  }

  /* 间距统一 */
  .margin-20 {
    margin: 12px !important;
  }
  .padding-20 {
    padding: 12px !important;
  }

  /* 触摸反馈 */
  .touchable {
    -webkit-tap-highlight-color: rgba(0, 0, 0, 0.1);
  }

  /* 防止文字太小 */
  .text-sm, .small {
    font-size: 14px !important;
    min-font-size: 12px;
  }
}

@media (min-width: 769px) {
  /* 隐藏移动端专用元素 */
  .mobile-only {
    display: none !important;
  }

  /* 桌面端优化 */
  .container, .content {
    max-width: 900px;
    margin: 0 auto;
    padding: 20px;
  }
}

/* 超小屏幕适配（如 iPhone SE） */
@media (max-width: 375px) {
  html {
    font-size: 14px;
  }

  .container, .page-container {
    padding: 8px !important;
  }
}
</style>