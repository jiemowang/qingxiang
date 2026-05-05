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

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, 'Open Sans', 'Helvetica Neue', sans-serif;
}

a {
  text-decoration: none;
}

button {
  font-family: inherit;
}

input, textarea, select {
  font-family: inherit;
}

/* 全局响应式样式 */
@media (max-width: 768px) {
  body {
    font-size: 14px;
  }

  .container {
    padding: 10px !important;
  }

  .page-container {
    padding: 10px !important;
  }

  /* 通用按钮适配 */
  .btn {
    padding: 8px 16px !important;
    font-size: 14px !important;
  }

  /* 通用输入框适配 */
  input, textarea, select {
    font-size: 16px !important; /* 防止 iOS 自动缩放 */
  }

  /* 卡片适配 */
  .card {
    margin: 8px 0 !important;
    border-radius: 8px !important;
  }

  /* 表格横向滚动 */
  .table-container {
    overflow-x: auto;
  }

  /* 弹窗适配 */
  .modal-content {
    width: 95% !important;
    max-width: none !important;
    margin: 10px !important;
  }

  /* 隐藏桌面端专用元素 */
  .desktop-only {
    display: none !important;
  }
}

@media (min-width: 769px) {
  /* 隐藏移动端专用元素 */
  .mobile-only {
    display: none !important;
  }
}
</style>