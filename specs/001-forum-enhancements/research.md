# Research: 论坛模块完善与增强

**Feature**: 001-forum-enhancements
**Date**: 2026-04-18
**Status**: Complete

---

## 研究任务清单

| 任务 | 状态 | 结论 |
|------|------|------|
| R1: 富文本编辑器选型 | ✅ 完成 | 选择 TipTap |
| R2: 文件上传安全策略 | ✅ 完成 | 多层验证 + 安全存储 |
| R3: 舆情关键词检测算法 | ✅ 完成 | 正则匹配 + 配置化管理 |
| R4: 积分防刷策略 | ✅ 完成 | 每日上限 + 唯一操作计数 |
| R5: 前端图片预览方案 | ✅ 完成 | 内置 Lightbox 组件 |

---

## R1: 富文本编辑器选型

### 评估选项

| 编辑器 | 优点 | 缺点 | 推荐度 |
|--------|------|------|--------|
| **TipTap** | 基于 ProseMirror，扩展性强，Markdown 支持，Vue 3 集成好 | 学习曲线稍高 | ⭐⭐⭐⭐⭐ |
| **Quill** | 成熟稳定，API 简单，文档丰富 | 不支持 Markdown，扩展性弱 | ⭐⭐⭐⭐ |
| **MDEditor** | 专为 Markdown 设计，中文支持好 | 非富文本，仅 Markdown | ⭐⭐⭐ |
| **TinyMCE** | 功能最全，企业级 | 商业许可，体积大 | ⭐⭐ |

### Decision

**选择 TipTap**

### Rationale

1. **Vue 3 集成**: TipTap 官方提供 Vue 3 组件，与现有架构无缝集成
2. **Markdown 兼容**: 支持 Markdown 语法输入和输出，满足 FR-RE-010
3. **扩展性**: 可按需添加扩展（图片、代码块、链接等）
4. **开源免费**: MIT 许可，无商业成本
5. **性能**: 基于 ProseMirror，渲染性能优秀

### Alternatives Considered

- **Quill**: 考虑过 Quill，但不支持 Markdown 输入，无法满足 FR-RE-010
- **MDEditor**: 仅支持 Markdown，无法提供富文本工具栏体验
- **TinyMCE**: 功能强大但需要商业许可，超出项目成本考虑

### Implementation Notes

```bash
npm install @tiptap/vue-3 @tiptap/starter-kit @tiptap/extension-image @tiptap/extension-link @tiptap/extension-code-block-lowlight
```

核心扩展：
- `StarterKit`: 基础格式化（加粗、斜体、标题、列表）
- `Image`: 图片插入
- `Link`: 链接插入
- `CodeBlockLowlight`: 代码块高亮

---

## R2: 文件上传安全策略

### 安全威胁分析

| 威胁 | 风险 | 缓解措施 |
|------|------|----------|
| 恶意文件上传 (PHP/EXE) | 高 | 文件扩展名白名单 + MIME 类型验证 |
| 大文件攻击 | 中 | 文件大小限制 (图片 5MB, 附件 10MB) |
| 文件名攻击 (路径穿越) | 高 | 重命名文件，使用 UUID |
| XSS (图片嵌入脚本) | 中 | 强制 Content-Type，禁止执行 |
| 存储路径泄露 | 低 | 独立存储目录，不暴露绝对路径 |

### Decision

**多层验证 + 安全存储策略**

### Implementation

1. **文件验证层**:
   ```javascript
   // 扩展名白名单
   const IMAGE_WHITELIST = ['jpg', 'jpeg', 'png', 'gif', 'webp'];
   const ATTACHMENT_WHITELIST = ['pdf', 'doc', 'docx', 'xlsx', 'txt', 'zip'];

   // MIME 类型映射
   const MIME_MAP = {
     'jpg': 'image/jpeg',
     'jpeg': 'image/jpeg',
     'png': 'image/png',
     'gif': 'image/gif',
     'webp': 'image/webp',
     'pdf': 'application/pdf',
     'doc': 'application/msword',
     'docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
     'xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
     'txt': 'text/plain',
     'zip': 'application/zip'
   };
   ```

2. **存储策略**:
   ```javascript
   // 文件命名: UUID + 原扩展名
   const filename = `${uuidv4()}.${ext}`;
   // 存储路径: uploads/{type}/{postId}/{filename}
   const filepath = `uploads/posts/${postId}/${filename}`;
   ```

3. **中间件实现**:
   - 使用 `multer` 处理文件上传
   - 自定义 `fileFilter` 验证文件类型
   - 自定义 `limits` 限制文件大小

### Rationale

- 白名单比黑名单更安全，防止未知威胁
- UUID 重命名防止路径穿越和文件名冲突
- 独立目录便于清理和权限控制

---

## R3: 舆情关键词检测算法

### 评估选项

| 方案 | 优点 | 缺点 | 推荐度 |
|------|------|------|--------|
| **正则匹配** | 实现简单，性能好，可配置 | 无法检测变形词 | ⭐⭐⭐⭐⭐ |
| **分词匹配** | 更精准，可检测变形词 | 需要分词库，性能差 | ⭐⭐⭐ |
| **全文索引** | 支持模糊匹配 | SQLite 全文索引功能有限 | ⭐⭐ |

### Decision

**正则匹配 + 配置化管理**

### Implementation

```javascript
// 舆情关键词配置表
const sentimentKeywords = [
  { keyword: '离职', category: 'hr', severity: 'high', pattern: /离职|quit|辞职/ },
  { keyword: '投诉', category: 'complaint', severity: 'medium', pattern: /投诉|举报|维权/ },
  { keyword: '罢工', category: 'labor', severity: 'critical', pattern: /罢工|停工|抗议/ },
  // 可动态扩展
];

// 检测函数
function detectSentiment(content) {
  const matches = [];
  for (const kw of sentimentKeywords) {
    if (kw.pattern.test(content)) {
      matches.push({
        keyword: kw.keyword,
        category: kw.category,
        severity: kw.severity,
        position: content.indexOf(kw.keyword)
      });
    }
  }
  return matches;
}
```

### Rationale

- 正则匹配性能优于分词，适合实时检测
- 配置化管理便于管理员动态更新关键词
- 支持多种表达方式（离职/quit/辞职）
- 人工审核作为二次验证，降低误判影响

---

## R4: 积分防刷策略

### 常见刷分手段

| 手段 | 说明 | 防御策略 |
|------|------|----------|
| 快速发帖 | 短时间大量发帖 | 每日发帖积分上限 |
| 自点赞 | 自己点赞自己的帖子 | 点赞不计分给自己 |
| 循环点赞 | 多账号互相点赞 | 唯一点赞计分，重复不计 |
| 删帖重发 | 发帖后删除再发 | 删除帖子扣回积分 |

### Decision

**每日上限 + 唯一操作计数 + 积分回退**

### Implementation

```javascript
// 积分规则配置
const POINTS_RULES = {
  create_post: { points: 5, daily_limit: 20 },
  create_comment: { points: 2, daily_limit: 30 },
  receive_like: { points: 1, daily_limit: 50 },
  marked_essence: { points: 20, daily_limit: null }, // 无上限
};

// 每日积分上限检查
async function canAwardPoints(userId, actionType) {
  const today = new Date().toISOString().split('T')[0];
  const dailyTotal = await getDailyPoints(userId, actionType, today);
  const limit = POINTS_RULES[actionType].daily_limit;
  return limit === null || dailyTotal < limit;
}

// 积分回退（删除帖子时）
async function revertPoints(userId, actionType, points) {
  await deductPoints(userId, points, `回退: ${actionType}`);
}
```

### Rationale

- 每日上限防止短时间内大量刷分
- 唯一操作计数防止重复计分
- 积分回退防止删帖重发循环
- 配置化便于管理员调整规则

---

## R5: 前端图片预览方案

### 评估选项

| 方案 | 优点 | 缺点 | 推荐度 |
|------|------|------|--------|
| **内置 Lightbox** | 无依赖，轻量，可控 | 需自行实现 | ⭐⭐⭐⭐⭐ |
| **vue-easy-lightbox** | 成熟组件，API 简单 | 增加依赖 | ⭐⭐⭐⭐ |
| **原生 CSS 放大** | 最简单 | 体验差，无动画 | ⭐⭐ |

### Decision

**内置 Lightbox 组件**

### Implementation

```vue
<!-- ImageLightbox.vue -->
<template>
  <transition name="fade">
    <div v-if="visible" class="lightbox-overlay" @click="close">
      <div class="lightbox-content">
        <img :src="currentImage" class="lightbox-image" />
        <button class="lightbox-close" @click="close">×</button>
        <div class="lightbox-nav">
          <button @click="prev" v-if="hasPrev">‹</button>
          <button @click="next" v-if="hasNext">›</button>
        </div>
      </div>
    </div>
  </transition>
</template>
```

### Rationale

- 无外部依赖，减少包体积
- 完全可控，可自定义样式和行为
- 支持多图浏览（prev/next）
- 点击背景关闭，体验友好

---

## 研究结论总结

| 研究点 | 决策 | 关键依赖 |
|--------|------|----------|
| 富文本编辑器 | TipTap | `@tiptap/vue-3`, `@tiptap/starter-kit` |
| 文件上传安全 | 多层验证 + UUID 存储 | `multer`, `uuid` |
| 舆情检测 | 正则匹配 + 配置化 | 无额外依赖 |
| 积分防刷 | 每日上限 + 回退机制 | 无额外依赖 |
| 图片预览 | 内置 Lightbox | 无额外依赖 |

---

*本研究文档支持 Phase 1 数据模型设计。*