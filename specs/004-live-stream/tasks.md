# Tasks: 直播模块

**Input**: Design documents from `/specs/004-live-stream/`
**Prerequisites**: plan.md, spec.md, data-model.md, contracts/api-contract.md

**Tests**: 手动功能测试，无自动化测试任务

**Organization**: Tasks grouped by user story for independent implementation.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1-US7)
- Include exact file paths in descriptions

## Path Conventions

- **Web app**: `backend/src/`, `frontend/src/`

---

## Phase 1: Setup (Database)

**Purpose**: Create database tables and install dependencies for live feature

- [X] T001 Create lives, live_reservations, live_chats, live_stats, live_view_logs tables in backend/src/database.js
- [X] T002 [P] Create indexes for live tables in backend/src/database.js
- [X] T003 Install socket.io dependency in backend/package.json
- [X] T004 [P] Install socket.io-client and flv.js dependencies in frontend/package.json
- [X] T005 Register lives router in backend/src/index.js

---

## Phase 2: Foundational (WebSocket + API Structure)

**Purpose**: Create WebSocket service and backend route structure that all user stories depend on

**⚠️ CRITICAL**: Frontend work can begin after this phase (backend API available)

- [X] T006 Create backend/src/socket.js with Socket.io server setup
- [X] T007 Initialize Socket.io in backend/src/index.js and integrate with Express server
- [X] T008 Create backend/src/routes/lives.js with Express router setup

---

## Phase 3: User Story 1 - 创建与管理直播 (Priority: P1) 🎯 MVP

**Goal**: 用户可以创建直播活动，设置标题和时间，并管理直播状态

**Independent Test**: 登录用户进入直播列表，点击创建，填写内容后提交，能在列表看到新直播；创建者可以开始/结束直播

### Backend Implementation for US1

- [X] T009 [US1] Implement POST /api/lives endpoint in backend/src/routes/lives.js
- [X] T010 [US1] Implement GET /api/lives (list) endpoint in backend/src/routes/lives.js
- [X] T011 [US1] Implement GET /api/lives/:id endpoint in backend/src/routes/lives.js
- [X] T012 [US1] Implement PUT /api/lives/:id endpoint in backend/src/routes/lives.js
- [X] T013 [US1] Implement DELETE /api/lives/:id endpoint in backend/src/routes/lives.js
- [X] T014 [US1] Implement PUT /api/lives/:id/start endpoint in backend/src/routes/lives.js
- [X] T015 [US1] Implement PUT /api/lives/:id/end endpoint in backend/src/routes/lives.js

### Frontend Implementation for US1

- [X] T016 [P] [US1] Add liveApi to frontend/src/api/index.js (getLives, getLive, createLive, updateLive, deleteLive, startLive, endLive)
- [X] T017 [P] [US1] Create frontend/src/views/LiveList.vue (直播列表页)
- [X] T018 [P] [US1] Create frontend/src/views/NewLive.vue (创建直播页)
- [X] T019 [P] [US1] Create frontend/src/views/EditLive.vue (编辑直播页)
- [X] T020 [US1] Add live routes to frontend/src/router/index.js

**Checkpoint**: User Story 1 complete - users can create, view, edit, delete, start and end lives

---

## Phase 4: User Story 2 - 观看直播 (Priority: P1)

**Goal**: 用户可以进入直播详情页，观看正在进行的直播视频

**Independent Test**: 登录用户进入正在进行的直播，能看到视频画面，WebSocket连接成功

### Backend Implementation for US2

- [X] T021 [US2] Add join_live/leave_live WebSocket events to backend/src/socket.js
- [X] T022 [US2] Add viewer_count broadcast to backend/src/socket.js
- [X] T023 [US2] Add live_started/live_ended WebSocket events to backend/src/socket.js

### Frontend Implementation for US2

- [X] T024 [P] [US2] Create frontend/src/components/VideoPlayer.vue (视频播放器组件)
- [X] T025 [P] [US2] SKIP - Using local ref() state in LiveDetail.vue instead of dedicated store
- [X] T026 [US2] Create frontend/src/views/LiveDetail.vue (直播观看页，包含视频播放器和WebSocket连接)
- [X] T027 [US2] Integrate VideoPlayer and WebSocket connection in LiveDetail.vue

**Checkpoint**: User Stories 1 & 2 complete - full live creation and viewing cycle works

---

## Phase 5: User Story 3 - 直播预约与提醒 (Priority: P2)

**Goal**: 用户可以预约即将开始的直播，系统在直播开始前提醒

**Independent Test**: 用户进入即将开始的直播页面，点击预约，系统显示已预约状态

### Backend Implementation for US3

- [X] T028 [P] [US3] Implement POST /api/lives/:id/reserve endpoint in backend/src/routes/lives.js
- [X] T029 [P] [US3] Implement DELETE /api/lives/:id/reserve endpoint in backend/src/routes/lives.js
- [ ] T030 [US3] DEFERRED - Reservation reminder scheduler to backend/src/index.js (would integrate with existing notification system, can be implemented later)

### Frontend Implementation for US3

- [X] T031 [US3] Add liveApi.reserve and cancelReserve to frontend/src/api/index.js
- [X] T032 [US3] Add reserve/cancel buttons to LiveDetail.vue (pending status)

**Checkpoint**: User Story 3 complete - reservation and reminder work

---

## Phase 6: User Story 4 - 聊天互动 (Priority: P2)

**Goal**: 观看直播时，用户可以通过聊天区与主播和其他观众实时互动

**Independent Test**: 用户观看直播时，在聊天区发送消息，其他观众能看到

### Backend Implementation for US4

- [X] T033 [US4] Implement GET /api/lives/:id/chats endpoint in backend/src/routes/lives.js
- [X] T034 [US4] Add send_chat WebSocket event to backend/src/socket.js
- [X] T035 [US4] Add chat broadcast to backend/src/socket.js (broadcast to room)
- [X] T036 [US4] Add chat rate limiting to backend/src/socket.js (5 messages per second max)

### Frontend Implementation for US4

- [X] T037 [P] [US4] Create frontend/src/components/LiveChat.vue (直播聊天组件)
- [X] T038 [US4] Integrate LiveChat component into LiveDetail.vue
- [X] T039 [US4] Add chat history loading to LiveDetail.vue (on mount)

**Checkpoint**: User Story 4 complete - real-time chat works

---

## Phase 7: User Story 5 - 录制与回放 (Priority: P2)

**Goal**: 直播结束后，用户可以观看回放视频

**Independent Test**: 直播结束后，用户进入直播页面，点击"观看回放"能播放录制视频

### Backend Implementation for US5

- [X] T040 [US5] Update endLive endpoint to set has_recording and recording_url in backend/src/routes/lives.js

### Frontend Implementation for US5

- [X] T041 [US5] Add playback mode to VideoPlayer.vue (support recorded video)
- [X] T042 [US5] Add "观看回放" button to LiveDetail.vue (ended status with recording)

**Checkpoint**: User Story 5 complete - playback works

---

## Phase 8: User Story 6 - 观看统计 (Priority: P3)

**Goal**: 直播发起者可以查看直播的统计数据

**Independent Test**: 直播发起者进入直播详情页，点击"统计"能看到观看人数、峰值、时长数据

### Backend Implementation for US6

- [X] T043 [US6] Implement GET /api/lives/:id/stats endpoint in backend/src/routes/lives.js
- [X] T044 [US6] Add view_logs recording to join_live/leave_live in backend/src/socket.js
- [X] T045 [US6] Add peak_viewers tracking to backend/src/socket.js

### Frontend Implementation for US6

- [X] T046 [P] [US6] Create frontend/src/views/LiveStats.vue (统计页面)
- [X] T047 [US6] Add liveApi.getStats to frontend/src/api/index.js
- [X] T048 [US6] Add stats route to frontend/src/router/index.js
- [X] T049 [US6] Add "统计数据" button to LiveDetail.vue (for creator/admin)

**Checkpoint**: User Story 6 complete - statistics work

---

## Phase 9: User Story 7 - 权限控制 (Priority: P3)

**Goal**: 直播创建时可设置观看权限

**Independent Test**: 创建私有直播，只有创建者能看到；创建公开直播，所有人能看到

### Backend Implementation for US7

- [X] T050 [US7] Add permission check to GET /api/lives/:id in backend/src/routes/lives.js
- [X] T051 [US7] Add permission filter to GET /api/lives (list) in backend/src/routes/lives.js

### Frontend Implementation for US7

- [X] T052 [US7] Add permission_type option to NewLive.vue and EditLive.vue

**Checkpoint**: User Story 7 complete - permission control works

---

## Phase 10: Polish & Integration

**Purpose**: Navigation and final integration

- [X] T053 [P] Add liveApi for all endpoints in frontend/src/api/index.js (complete)
- [X] T054 [P] Add all live routes to frontend/src/router/index.js (complete)
- [X] T055 Add "直播" navigation link to frontend/src/views/Home.vue header
- [X] T056 Run quickstart.md validation - user manual testing completed (bugs fixed: avatar, error alerts, navigation, one-user-one-live restriction)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: No dependencies - creates database tables and installs deps
- **Phase 2 (Foundational)**: Depends on Phase 1 - creates WebSocket and backend route file
- **Phase 3 (US1)**: Depends on Phase 2 - backend API available
- **Phase 4 (US2)**: Depends on Phase 2 - can run parallel with US1
- **Phase 5 (US3)**: Depends on US1 (need live entity for reservation)
- **Phase 6 (US4)**: Depends on US2 (need WebSocket connection for chat)
- **Phase 7 (US5)**: Depends on US1 (end live for recording)
- **Phase 8 (US6)**: Depends on US2 (need view_logs from WebSocket)
- **Phase 9 (US7)**: Depends on US1 (permission on live entity)
- **Phase 10 (Polish)**: Depends on all user stories

### User Story Dependencies

- **US1 (P1)**: Independent - core create functionality
- **US2 (P1)**: Independent - can be tested with existing lives
- **US3 (P2)**: Depends on US1 - needs live entity
- **US4 (P2)**: Depends on US2 - needs WebSocket connection
- **US5 (P2)**: Depends on US1 - needs end live functionality
- **US6 (P3)**: Depends on US2 - needs view tracking
- **US7 (P3)**: Depends on US1 - needs permission field

### Parallel Opportunities

- T001, T002 can run together (same file but different operations)
- T003, T004 can run together (different package.json files)
- T016, T017, T018, T019 can run together (different frontend files)
- T028, T029 can run together (different endpoints)
- T046 and T047 can run together (different files)

---

## Parallel Example: User Story 1 Frontend

```bash
# Launch frontend tasks together:
Task: "Add liveApi to frontend/src/api/index.js"
Task: "Create frontend/src/views/LiveList.vue"
Task: "Create frontend/src/views/NewLive.vue"
Task: "Create frontend/src/views/EditLive.vue"
```

---

## Implementation Strategy

### MVP First (US1 + US2)

1. Complete Phase 1: Database Setup
2. Complete Phase 2: WebSocket + Route Structure
3. Complete Phase 3: User Story 1 (创建与管理直播)
4. Complete Phase 4: User Story 2 (观看直播)
5. **STOP and VALIDATE**: Test complete live creation and viewing cycle
6. Deploy/demo if ready

### Full Feature

1. MVP (US1 + US2) → 核心直播功能可用
2. US3 + US4 → 预约和聊天互动
3. US5 + US6 → 回放和统计
4. US7 → 权限控制
5. Polish → 导航入口完善

---

## Notes

- Backend endpoints are in single file (backend/src/routes/lives.js)
- WebSocket events are in backend/src/socket.js
- Frontend has multiple Vue files, can parallelize
- Each user story is independently testable
- No automated tests, manual validation via quickstart.md