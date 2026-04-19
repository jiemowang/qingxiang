# API Contract: 文件上传

**Module**: Attachments (FR-IA-001 ~ FR-IA-010)
**Base Path**: `/api/attachments`
**Auth**: Header `X-User-Id`

---

## 文件限制

| 类型 | 格式 | 最大大小 |
|------|------|----------|
| 图片 | jpg, jpeg, png, gif, webp | 5MB |
| 附件 | pdf, doc, docx, xlsx, txt, zip | 10MB |

---

## Endpoints

### 1. 上传图片

**Endpoint**: `POST /api/attachments/images`

**Request Body**: `multipart/form-data`
| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `file` | file | 是 | 图片文件 |
| `related_type` | string | 是 | 关联类型 (post, comment) |
| `related_id` | integer | 否 | 关联 ID (编辑时提供) |

**Response** (200 OK):
```json
{
  "success": true,
  "message": "图片上传成功",
  "data": {
    "id": 1,
    "filename": "image.jpg",
    "url": "/uploads/posts/123/abc123.jpg",
    "thumbnail_url": "/uploads/posts/123/abc123_thumb.jpg",
    "width": 800,
    "height": 600
  }
}
```

**Error** (400 Bad Request):
```json
{
  "success": false,
  "error": "图片大小超过限制（最大 5MB）"
}
```

```json
{
  "success": false,
  "error": "不支持的图片格式，仅支持 jpg, png, gif, webp"
}
```

---

### 2. 上传附件

**Endpoint**: `POST /api/attachments/files`

**Request Body**: `multipart/form-data`
| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `file` | file | 是 | 附件文件 |
| `related_type` | string | 是 | 关联类型 |
| `related_id` | integer | 否 | 关联 ID |

**Response** (200 OK):
```json
{
  "success": true,
  "message": "附件上传成功",
  "data": {
    "id": 2,
    "filename": "document.pdf",
    "url": "/uploads/posts/123/def456.pdf",
    "filesize": 1024000,
    "mimetype": "application/pdf"
  }
}
```

---

### 3. 获取附件列表

**Endpoint**: `GET /api/attachments`

**Query Parameters**:
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `related_type` | string | 是 | 关联类型 |
| `related_id` | integer | 是 | 关联 ID |

**Response** (200 OK):
```json
{
  "success": true,
  "data": {
    "images": [
      {
        "id": 1,
        "filename": "image.jpg",
        "url": "/uploads/posts/123/abc123.jpg",
        "width": 800,
        "height": 600,
        "created_at": "2026-04-18T10:00:00Z"
      }
    ],
    "attachments": [
      {
        "id": 2,
        "filename": "document.pdf",
        "url": "/uploads/posts/123/def456.pdf",
        "filesize": 1024000,
        "download_count": 5
      }
    ]
  }
}
```

---

### 4. 下载附件

**Endpoint**: `GET /api/attachments/:id/download`

**Response**: 文件流 (Content-Disposition header)

---

### 5. 删除附件

**Endpoint**: `DELETE /api/attachments/:id`

**Response** (200 OK):
```json
{
  "success": true,
  "message": "附件已删除"
}
```

**Error** (403 Forbidden):
```json
{
  "success": false,
  "error": "无权限删除此附件"
}
```

---

### 6. 获取上传统计 (管理员)

**Endpoint**: `GET /api/attachments/stats`

**Response** (200 OK):
```json
{
  "success": true,
  "data": {
    "total_files": 1000,
    "total_size": "500MB",
    "by_type": {
      "image": 800,
      "attachment": 200
    },
    "storage_used": {
      "images": "200MB",
      "attachments": "300MB"
    }
  }
}
```

---

## 存储路径规则

```
uploads/
├── posts/
│   └── {post_id}/
│       ├── {uuid}.jpg
│       ├── {uuid}_thumb.jpg  (缩略图，可选)
│       └── {uuid}.pdf
├── comments/
│   └── {comment_id}/
│       └── {uuid}.jpg
└── temp/
    └── {uuid}.jpg  (临时文件，发帖前)
```

---

## 安全验证流程

```
1. 扩展名白名单验证
2. MIME 类型验证
3. 文件大小检查
4. UUID 重命名
5. 存储到指定目录
```

---

## 错误码

| 状态码 | 说明 |
|--------|------|
| 200 | 成功 |
| 400 | 文件格式/大小错误 |
| 401 | 未登录 |
| 403 | 无权限 |
| 404 | 文件不存在 |
| 413 | 文件过大 |
| 500 | 服务器错误 |

---

*本契约文档支持文件上传模块开发。*