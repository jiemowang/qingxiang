# Tasks: 投票问卷模块

**Input**: Design documents from `/specs/003-vote-survey/`
**Prerequisites**: plan.md, spec.md, data-model.md, contracts/api-contract.md

**Tests**: 手动功能测试，无自动化测试任务

**Organization**: Tasks grouped by user story for independent implementation.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1-US6)
- Include exact file paths in descriptions

## Path Conventions

- **Web app**: `backend/src/`, `frontend/src/`

---

## Phase 1: Setup (Database)

**Purpose**: Create database tables for voting feature

- [X] T001 Create votes, vote_options, vote_records tables in backend/src/database.js
- [X] T002 [P] Create indexes for vote tables in backend/src/database.js
- [X] T003 Register votes router in backend/src/index.js

---

## Phase 2: Foundational (Backend API Structure)

**Purpose**: Create backend route file structure that all user stories depend on

**⚠️ CRITICAL**: Frontend work can begin after this phase (backend API available)

- [X] T004 Create backend/src/routes/votes.js with Express router setup

---

## Phase 3: User Story 1 - 创建投票 (Priority: P1) 🎯 MVP

**Goal**: 用户可以创建投票活动，设置标题和选项

**Independent Test**: 登录用户进入投票列表，点击创建，填写内容后提交，能在列表看到新投票

### Backend Implementation for US1

- [X] T005 [US1] Implement POST /api/votes endpoint in backend/src/routes/votes.js
- [X] T006 [US1] Implement GET /api/votes (list) endpoint in backend/src/routes/votes.js

### Frontend Implementation for US1

- [X] T007 [P] [US1] Add voteApi to frontend/src/api/index.js (getVotes, createVote)
- [X] T008 [P] [US1] Create frontend/src/views/VoteList.vue (投票列表页)
- [X] T009 [P] [US1] Create frontend/src/views/NewVote.vue (创建投票页)
- [X] T010 [US1] Add vote routes to frontend/src/router/index.js

**Checkpoint**: User Story 1 complete - users can create and view votes

---

## Phase 4: User Story 2 - 参与投票 (Priority: P1)

**Goal**: 用户可以进入投票详情页，选择选项并提交投票

**Independent Test**: 登录用户进入投票详情，选择选项提交，显示已投票状态

### Backend Implementation for US2

- [X] T011 [US2] Implement GET /api/votes/:id endpoint in backend/src/routes/votes.js
- [X] T012 [US2] Implement POST /api/votes/:id/vote endpoint in backend/src/routes/votes.js

### Frontend Implementation for US2

- [X] T013 [US2] Add voteApi.getVote and submitVote to frontend/src/api/index.js
- [X] T014 [US2] Create frontend/src/views/VoteDetail.vue (投票详情/参与页)

**Checkpoint**: User Stories 1 & 2 complete - full voting cycle works

---

## Phase 5: User Story 3 - 查看投票结果 (Priority: P2)

**Goal**: 用户可以查看投票统计结果和可视化图表

**Independent Test**: 进入有投票数据的投票，查看结果页面显示票数和图表

### Backend Implementation for US3

- [X] T015 [US3] Implement GET /api/votes/:id/results endpoint in backend/src/routes/votes.js

### Frontend Implementation for US3

- [X] T016 [P] [US3] Create frontend/src/components/VoteChart.vue (图表组件)
- [X] T017 [US3] Add voteApi.getResults to frontend/src/api/index.js
- [X] T018 [US3] Integrate VoteChart into VoteDetail.vue results section

**Checkpoint**: User Story 3 complete - results visualization works

---

## Phase 6: User Story 4 - 设置投票参数 (Priority: P2)

**Goal**: 创建投票时可设置截止时间、匿名、多选等参数

**Independent Test**: 创建投票时设置参数，投票按参数运行

### Frontend Implementation for US4

- [X] T019 [US4] Enhance NewVote.vue with deadline, anonymous, multiple choice settings
- [X] T020 [US4] Add validation for max_choices in multi-select mode

**Checkpoint**: User Story 4 complete - voting settings work

---

## Phase 7: User Story 5 - 管理投票 (Priority: P3)

**Goal**: 投票发起者可以编辑、删除、提前结束投票

**Independent Test**: 发起者编辑投票内容、删除投票、提前结束投票

### Backend Implementation for US5

- [X] T021 [P] [US5] Implement PUT /api/votes/:id endpoint in backend/src/routes/votes.js
- [X] T022 [P] [US5] Implement DELETE /api/votes/:id endpoint in backend/src/routes/votes.js
- [X] T023 [P] [US5] Implement PUT /api/votes/:id/close endpoint in backend/src/routes/votes.js
- [X] T024 [P] [US5] Implement PUT /api/votes/:id/extend endpoint in backend/src/routes/votes.js

### Frontend Implementation for US5

- [X] T025 [US5] Add voteApi update, delete, close, extend methods to frontend/src/api/index.js
- [X] T026 [US5] Create frontend/src/views/EditVote.vue (编辑投票页)
- [X] T027 [US5] Add management buttons to VoteDetail.vue (delete, close, extend)
- [X] T028 [US5] Add EditVote route to frontend/src/router/index.js

**Checkpoint**: User Story 5 complete - vote management works

---

## Phase 8: User Story 6 - 数据导出 (Priority: P3)

**Goal**: 用户可以导出投票结果为CSV文件

**Independent Test**: 点击导出按钮，下载CSV文件包含投票数据

### Backend Implementation for US6

- [X] T029 [US6] Implement GET /api/votes/:id/export endpoint in backend/src/routes/votes.js

### Frontend Implementation for US6

- [X] T030 [US6] Add voteApi.exportVote to frontend/src/api/index.js
- [X] T031 [US6] Add export button to VoteDetail.vue results section

**Checkpoint**: User Story 6 complete - export works

---

## Phase 9: Polish & Integration

**Purpose**: Navigation and final integration

- [X] T032 [P] Add voteApi for all endpoints in frontend/src/api/index.js (complete)
- [X] T033 [P] Add all vote routes to frontend/src/router/index.js (complete)
- [X] T034 Add "投票" navigation link to frontend/src/views/Home.vue header
- [X] T035 Run quickstart.md validation - test complete voting flow

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: No dependencies - creates database tables
- **Phase 2 (Foundational)**: Depends on Phase 1 - creates backend route file
- **Phase 3 (US1)**: Depends on Phase 2 - backend API available
- **Phase 4 (US2)**: Depends on Phase 2 - can run parallel with US1
- **Phase 5 (US3)**: Depends on US2 completion (need voting data for results)
- **Phase 6 (US4)**: Depends on US1 - enhances create vote functionality
- **Phase 7 (US5)**: Depends on US1, US2 - management features
- **Phase 8 (US6)**: Depends on US3 - export results data
- **Phase 9 (Polish)**: Depends on all user stories

### User Story Dependencies

- **US1 (P1)**: Independent - core create functionality
- **US2 (P1)**: Independent - can be tested with existing votes
- **US3 (P2)**: Depends on US2 having vote data
- **US4 (P2)**: Depends on US1 - enhances creation
- **US5 (P3)**: Depends on US1, US2 - manages existing votes
- **US6 (P3)**: Depends on US3 - exports results

### Parallel Opportunities

- T001, T002 can run together (same file but different operations)
- T007, T008, T009 can run together (different frontend files)
- T021, T022, T023, T024 can run together (different endpoints)
- T032, T033, T034 can run together (different files)

---

## Parallel Example: User Story 1 Frontend

```bash
# Launch frontend tasks together:
Task: "Add voteApi to frontend/src/api/index.js"
Task: "Create frontend/src/views/VoteList.vue"
Task: "Create frontend/src/views/NewVote.vue"
```

---

## Implementation Strategy

### MVP First (US1 + US2)

1. Complete Phase 1: Database Setup
2. Complete Phase 2: Backend Route Structure
3. Complete Phase 3: User Story 1 (创建投票)
4. Complete Phase 4: User Story 2 (参与投票)
5. **STOP and VALIDATE**: Test complete voting cycle
6. Deploy/demo if ready

### Full Feature

1. MVP (US1 + US2) → 核心投票功能可用
2. US3 + US4 → 结果查看和参数设置
3. US5 + US6 → 管理和导出
4. Polish → 导航入口完善

---

## Notes

- Backend endpoints are in single file (backend/src/routes/votes.js)
- Frontend has multiple Vue files, can parallelize
- Each user story is independently testable
- No automated tests, manual validation via quickstart.md