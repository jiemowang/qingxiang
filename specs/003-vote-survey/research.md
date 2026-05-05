# Research: 投票问卷模块

**Date**: 2026-04-26
**Branch**: `003-vote-survey`

## 投票类型与数据结构

### Decision: 单选/多选投票
**Rationale**:
- 单选投票：用户只能选择一个选项，最常见场景
- 多选投票：用户可选择多个选项，需设置最大选择数
- 不实现填空题（问卷调查），保持简单投票功能

**Alternatives Considered**:
- 问卷调查（填空、评分题）：复杂度高，暂不实现
- 投票+评论：可复用现有评论系统模式

### Decision: JSON存储多选选项
**Rationale**:
- 用户投票记录中，选择的选项ID使用JSON数组存储
- 单选时数组长度为1，多选时长度 <= max_choices
- SQLite支持JSON查询，方便统计

## 图表可视化方案

### Decision: 前端Canvas图表
**Rationale**:
- 使用纯前端方案绘制柱状图/饼图
- 无需引入额外图表库，保持轻量
- 可使用HTML Canvas或SVG实现简单图表

**Alternatives Considered**:
- Chart.js：功能强大但增加依赖
- ECharts：过于复杂，不适合简单投票场景
- 后端生成图片：增加服务器负担

## Excel导出方案

### Decision: 前端CSV导出
**Rationale**:
- 使用浏览器原生能力生成CSV文件
- CSV兼容Excel打开，简单可靠
- 无需后端处理，减轻服务器负担

**Alternatives Considered**:
- 后端生成Excel（xlsx库）：增加依赖和服务器负担
- 第三方导出服务：不必要的外部依赖

## 匿名投票实现

### Decision: 数据记录但前端隐藏
**Rationale**:
- 后台仍记录投票者ID用于防重复投票
- 结果页面根据is_anonymous字段决定是否显示投票者名单
- 只有投票发起者可查看实名投票的投票者

## 投票状态管理

### Decision: 基于截止时间自动判定
**Rationale**:
- 不使用显式status字段存储状态
- 状态根据deadline与当前时间动态计算
- 支持发起者手动"提前结束"操作

## 与现有系统集成

### Decision: 复用现有模块
**Rationale**:
- 用户认证：复用Header传递用户ID
- 通知系统：投票创建/截止通知
- 分页搜索：复用论坛帖子列表的模式
- UI风格：复用知识库页面样式（绿色主题可调整为投票主题色）