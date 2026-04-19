# Tasks: 论坛模块完善与增强

**Feature**: 001-forum-enhancements
**Date**: 2026-04-18
**Status**: Ready for Implementation

---

## 任务总览

| 阶段 | 任务数 | 预估工时 |
|------|--------|----------|
| P1 核心模块 | 12 | 16h |
| P2 重要模块 | 18 | 24h |
| P3 增值模块 | 4 | 8h |
| **总计** | **34** | **48h** |

---

## P1: 核心模块 (Week 1)

### T001: 创建通知表结构

**描述**: 在 database.js 中创建 notifications 表

**依赖**: 无

**验收标准**:
- [ ] notifications 表创建成功
- [ ] 包含所有字段 (id, user_id, type, title, content, related_type, related_id, sender_id, is_read, created_at)
- [ ] 索引创建成功

**预估工时**: 1h

---

### T002: 实现通知 API 路由

**描述**: 创建 backend/src/routes/notifications.js

**依赖**: T001

**验收标准**:
- [ ] GET /api/notifications - 获取通知列表
- [ ] GET /api/notifications/unread-count - 获取未读数量
- [ ] PUT /api/notifications/:id/read - 标记已读
- [ ] PUT /api/notifications/read-all - 全部标记已读
- [ ] DELETE /api/notifications/:id - 删除通知

**预估工时**: 2h

---

### T003: 实现通知生成工具

**描述**: 创建 backend/src/utils/notification-helper.js

**依赖**: T001

**验收标准**:
- [ ] createMentionNotification() - @提及通知
- [ ] createReplyNotification() - 回复通知
- [ ] createLikeNotification() - 点赞通知
- [ ] createSystemNotification() - 系统通知

**预估工时**: 1h

---

### T004: 在帖子创建时触发通知

**描述**: 修改 posts.js 和 comments.js，集成通知触发

**依赖**: T002, T003

**验收标准**:
- [ ] 发帖时检测@提及，发送通知
- [ ] 回复帖子时，通知帖子作者
- [ ] 回复评论时，通知评论作者
- [ ] 点赞时，通知被点赞者

**预估工时**: 1h

---

### T005: 完善前端通知页面

**描述**: 修改 frontend/src/views/Notifications.vue

**依赖**: T002

**验收标准**:
- [ ] 显示通知列表（分页）
- [ ] 未读通知高亮显示
- [ ] 点击通知跳转到相关内容
- [ ] 标记已读功能
- [ ] 导航栏显示未读数量

**预估工时**: 2h

---

### T006: 创建舆情关键词表结构

**描述**: 在 database.js 中创建 sentiment_keywords 和 sentiment_posts 表

**依赖**: 无

**验收标准**:
- [ ] sentiment_keywords 表创建成功
- [ ] sentiment_posts 表创建成功
- [ ] 初始化默认关键词数据

**预估工时**: 1h

---

### T007: 实现舆情检测工具

**描述**: 创建 backend/src/utils/sentiment.js

**依赖**: T006

**验收标准**:
- [ ] detectSentiment() - 内容检测函数
- [ ] 支持正则匹配
- [ ] 返回匹配关键词列表
- [ ] 计算最高严重程度

**预估工时**: 1h

---

### T008: 实现舆情 API 路由

**描述**: 创建 backend/src/routes/sentiment.js

**依赖**: T006, T007

**验收标准**:
- [ ] GET /api/sentiment/keywords - 获取关键词列表
- [ ] POST /api/sentiment/keywords - 创建关键词
- [ ] PUT /api/sentiment/keywords/:id - 更新关键词
- [ ] DELETE /api/sentiment/keywords/:id - 删除关键词
- [ ] GET /api/sentiment/posts - 获取舆情帖子列表
- [ ] PUT /api/sentiment/posts/:id/process - 处理舆情

**预估工时**: 2h

---

### T009: 在发帖时集成舆情检测

**描述**: 修改 posts.js，发帖时自动检测舆情

**依赖**: T007, T008

**验收标准**:
- [ ] 发帖时自动检测舆情关键词
- [ ] 匹配时创建 sentiment_posts 记录
- [ ] 通知管理员（舆情预警）

**预估工时**: 1h

---

### T010: 创建舆情监控前端页面

**描述**: 创建 frontend/src/views/Sentiment.vue

**依赖**: T008

**验收标准**:
- [ ] 舆情帖子列表显示
- [ ] 关键词管理界面
- [ ] 舆情处理操作
- [ ] 舆情统计图表

**预估工时**: 2h

---

### T011: 创建舆情 API 服务

**描述**: 创建 frontend/src/api/sentiment.js

**依赖**: T008

**验收标准**:
- [ ] getKeywords() - 获取关键词
- [ ] createKeyword() - 创建关键词
- [ ] getPosts() - 获取舆情帖子
- [ ] processPost() - 处理舆情

**预估工时**: 0.5h

---

### T012: 添加舆情路由配置

**描述**: 在 router 中添加舆情页面路由

**依赖**: T010

**验收标准**:
- [ ] /sentiment 路由配置
- [ ] 管理员权限验证
- [ ] 导航菜单入口

**预估工时**: 0.5h

---

## P2: 重要模块 (Week 2-3)

### T013: 创建附件表结构

**描述**: 在 database.js 中创建 attachments 表

**依赖**: 无

**验收标准**:
- [ ] attachments 表创建成功
- [ ] 索引创建成功

**预估工时**: 0.5h

---

### T014: 创建文件上传中间件

**描述**: 创建 backend/src/middleware/upload.js

**依赖**: T013

**验收标准**:
- [ ] Multer 配置
- [ ] 文件类型验证（白名单）
- [ ] 文件大小限制
- [ ] UUID 重命名
- [ ] 存储路径配置

**预估工时**: 1h

---

### T015: 实现附件上传 API

**描述**: 创建 backend/src/routes/attachments.js

**依赖**: T013, T014

**验收标准**:
- [ ] POST /api/attachments/images - 上传图片
- [ ] POST /api/attachments/files - 上传附件
- [ ] GET /api/attachments - 获取附件列表
- [ ] DELETE /api/attachments/:id - 删除附件

**预估工时**: 2h

---

### T016: 创建图片上传组件

**描述**: 创建 frontend/src/components/ImageUploader.vue

**依赖**: T015

**验收标准**:
- [ ] 图片选择和上传
- [ ] 上传进度显示
- [ ] 图片预览
- [ ] 拖拽上传支持

**预估工时**: 1.5h

---

### T017: 创建图片预览组件

**描述**: 创建 frontend/src/components/ImageLightbox.vue

**依赖**: T016

**验收标准**:
- [ ] 点击图片放大
- [ ] 多图浏览（prev/next）
- [ ] 点击背景关闭

**预估工时**: 1h

---

### T018: 修改帖子表支持图片

**描述**: ALTER posts 和 comments 表添加图片字段

**依赖**: T013

**验收标准**:
- [ ] has_images 字段添加
- [ ] image_count 字段添加
- [ ] content_type 字段添加

**预估工时**: 0.5h

---

### T019: 安装 TipTap 编辑器依赖

**描述**: 在 frontend 安装 TipTap 相关包

**依赖**: 无

**验收标准**:
- [ ] @tiptap/vue-3 安装成功
- [ ] @tiptap/starter-kit 安装成功
- [ ] @tiptap/extension-image 安装成功

**预估工时**: 0.5h

---

### T020: 创建富文本编辑器组件

**描述**: 创建 frontend/src/components/RichTextEditor.vue

**依赖**: T019

**验收标准**:
- [ ] TipTap 编辑器集成
- [ ] 工具栏（加粗、斜体、标题、列表、链接）
- [ ] 图片插入功能
- [ ] Markdown 兼容
- [ ] 预览模式

**预估工时**: 2h

---

### T021: 集成编辑器到发帖页面

**描述**: 修改 NewPost.vue 和 EditPost.vue

**依赖**: T020

**验收标准**:
- [ ] 替换纯文本输入为富文本编辑器
- [ ] 图片上传集成
- [ ] HTML 内容保存
- [ ] 编辑时加载 HTML 内容

**预估工时**: 1.5h

---

### T022: 创建举报表结构

**描述**: 在 database.js 中创建 reports 表

**依赖**: 无

**验收标准**:
- [ ] reports 表创建成功
- [ ] 唯一索引（防重复举报）

**预估工时**: 0.5h

---

### T023: 实现举报 API 路由

**描述**: 创建 backend/src/routes/reports.js

**依赖**: T022

**验收标准**:
- [ ] POST /api/reports - 提交举报
- [ ] GET /api/reports - 获取举报列表（管理员）
- [ ] PUT /api/reports/:id/process - 处理举报

**预估工时**: 1.5h

---

### T024: 创建举报按钮组件

**描述**: 创建 frontend/src/components/ReportButton.vue

**依赖**: T023

**验收标准**:
- [ ] 举报按钮显示
- [ ] 举报原因选择
- [ ] 举报备注输入
- [ ] 提交成功提示

**预估工时**: 1h

---

### T025: 创建举报管理页面

**描述**: 创建 frontend/src/views/Reports.vue

**依赖**: T023

**验收标准**:
- [ ] 举报列表显示
- [ ] 处理操作（删除、忽略、封禁）
- [ ] 处理备注

**预估工时**: 1.5h

---

### T026: 创建积分相关表结构

**描述**: 创建 points_accounts, points_transactions, user_levels, points_rules 表

**依赖**: 无

**验收标准**:
- [ ] 所有积分表创建成功
- [ ] 初始化默认等级配置
- [ ] 初始化默认积分规则

**预估工时**: 1h

---

### T027: 实现积分计算工具

**描述**: 创建 backend/src/utils/points.js

**依赖**: T026

**验收标准**:
- [ ] awardPoints() - 发放积分
- [ ] deductPoints() - 扣除积分
- [ ] calculateLevel() - 计算等级
- [ ] 每日上限检查
- [ ] 积分回退功能

**预估工时**: 1.5h

---

### T028: 实现积分 API 路由

**描述**: 创建 backend/src/routes/points.js

**依赖**: T026, T027

**验收标准**:
- [ ] GET /api/points/me - 获取用户积分
- [ ] GET /api/points/transactions - 积分明细
- [ ] GET /api/points/ranking - 排行榜
- [ ] PUT /api/points/rules/:type - 更新规则（管理员）

**预估工时**: 1.5h

---

### T029: 在关键操作时触发积分

**描述**: 修改 posts.js, comments.js, likes.js 集成积分触发

**依赖**: T027, T028

**验收标准**:
- [ ] 发帖获得积分
- [ ] 评论获得积分
- [ ] 被点赞获得积分
- [ ] 精华帖奖励积分

**预估工时**: 1h

---

### T030: 创建积分中心页面

**描述**: 创建 frontend/src/views/Points.vue

**依赖**: T028

**验收标准**:
- [ ] 积分和等级显示
- [ ] 积分明细列表
- [ ] 排行榜显示
- [ ] 今日积分统计

**预估工时**: 2h

---

---

## P3: 增值模块 (Week 4)

### T031: 实现统计 API 路由

**描述**: 创建 backend/src/routes/stats.js

**依赖**: 所有 P1/P2 任务

**验收标准**:
- [ ] GET /api/stats/overview - 核心指标
- [ ] GET /api/stats/posts/trend - 帖子趋势
- [ ] GET /api/stats/users/trend - 用户趋势
- [ ] GET /api/stats/posts/popular - 热门帖子
- [ ] GET /api/stats/users/active - 活跃用户

**预估工时**: 2h

---

### T032: 创建统计看板页面

**描述**: 创建 frontend/src/views/Stats.vue

**依赖**: T031

**验收标准**:
- [ ] 核心指标卡片显示
- [ ] 趋势图表（Chart.js）
- [ ] 热门帖子排行
- [ ] 活跃用户排行
- [ ] 管理员权限验证

**预估工时**: 3h

---

### T033: 修改 users 表添加积分字段

**描述**: ALTER users 表添加 points, level 字段

**依赖**: T026

**验收标准**:
- [ ] points 字段添加
- [ ] level 字段添加
- [ ] 现有用户初始化积分账户

**预估工时**: 0.5h

---

### T034: 创建积分徽章组件

**描述**: 创建 frontend/src/components/PointsBadge.vue

**依赖**: T028

**验收标准**:
- [ ] 等级图标显示
- [ ] 积分数值显示
- [ ] 在帖子作者信息中显示

**预估工时**: 1h

---

---

## 任务依赖关系图

```
T001 ─→ T002 ─→ T004
  │       │
  └─→ T003 ─→ T004
              │
T005 ←────────┘

T006 ─→ T007 ─→ T009
  │       │
  └─→ T008 ─→ T009 ─→ T010 ─→ T012
                      │
              T011 ←──┘

T013 ─→ T014 ─→ T015 ─→ T016 ─→ T017
  │               │
  └─→ T018 ←──────┘
                  │
T019 ─→ T020 ─→ T021

T022 ─→ T023 ─→ T024
            │
            └─→ T025

T026 ─→ T027 ─→ T028 ─→ T029
  │               │
  └─→ T033        └─→ T030
                  │
          T034 ←──┘

T031 ─→ T032 (依赖所有P1/P2任务完成)
```

---

## 下一步

执行 `/speckit-implement` 开始任务实现。

---

*本任务清单支持论坛模块完善与增强的开发执行。*