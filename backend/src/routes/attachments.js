const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const { db, saveDatabase } = require('../database');

// 文件类型白名单
const IMAGE_WHITELIST = ['jpg', 'jpeg', 'png', 'gif', 'webp'];
const ATTACHMENT_WHITELIST = ['pdf', 'doc', 'docx', 'xlsx', 'txt', 'zip'];
const MIME_MAP = {
  'jpg': 'image/jpeg', 'jpeg': 'image/jpeg', 'png': 'image/png',
  'gif': 'image/gif', 'webp': 'image/webp',
  'pdf': 'application/pdf', 'doc': 'application/msword',
  'docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'txt': 'text/plain', 'zip': 'application/zip'
};

// 上传目录
const UPLOAD_DIR = path.join(__dirname, '../../uploads');

// 确保上传目录存在
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

// Multer 配置 - 先上传到临时目录，后续处理中移动
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = path.join(UPLOAD_DIR, 'pending');
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase().slice(1);
    cb(null, `${uuidv4()}.${ext}`);
  }
});

// 文件过滤
const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase().slice(1);
  const allowed = [...IMAGE_WHITELIST, ...ATTACHMENT_WHITELIST];
  if (allowed.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error('不支持的文件格式'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB max
  }
});

// 上传图片
router.post('/images', upload.single('file'), (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    // 删除已上传的临时文件
    if (req.file) fs.unlinkSync(req.file.path);
    return res.status(401).json({ error: '请先登录' });
  }

  if (!req.file) {
    return res.status(400).json({ error: '未上传文件或文件格式不支持' });
  }

  const ext = path.extname(req.file.originalname).toLowerCase().slice(1);
  if (!IMAGE_WHITELIST.includes(ext)) {
    fs.unlinkSync(req.file.path);
    return res.status(400).json({ error: '不支持的图片格式，仅支持 jpg, png, gif, webp' });
  }

  if (req.file.size > 5 * 1024 * 1024) {
    fs.unlinkSync(req.file.path);
    return res.status(400).json({ error: '图片大小超过限制（最大 5MB）' });
  }

  const relatedType = req.body.related_type || 'post';
  const relatedId = parseInt(req.body.related_id) || 0;

  // 移动文件到正确目录
  const targetDir = path.join(UPLOAD_DIR, relatedType, String(relatedId || 'temp'));
  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
  }

  const storedName = req.file.filename;
  const targetPath = path.join(targetDir, storedName);
  fs.renameSync(req.file.path, targetPath);

  const relativePath = `/uploads/${relatedType}/${relatedId || 'temp'}/${storedName}`;

  // 保存到数据库
  db.run(`
    INSERT INTO attachments (filename, stored_name, filepath, filetype, mimetype, filesize, uploader_id, related_type, related_id)
    VALUES (?, ?, ?, 'image', ?, ?, ?, ?, ?)
  `, [req.file.originalname, storedName, relativePath, MIME_MAP[ext] || 'image/*', req.file.size, parseInt(userId), relatedType, relatedId]);
  saveDatabase();

  const attachment = db.get('SELECT id, filename, filepath FROM attachments WHERE id = (SELECT MAX(id) FROM attachments)');

  res.json({
    success: true,
    message: '图片上传成功',
    data: {
      id: attachment.id,
      filename: req.file.originalname,
      url: relativePath
    }
  });
});

// 上传附件
router.post('/files', upload.single('file'), (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    if (req.file) fs.unlinkSync(req.file.path);
    return res.status(401).json({ error: '请先登录' });
  }

  if (!req.file) {
    return res.status(400).json({ error: '未上传文件或文件格式不支持' });
  }

  const ext = path.extname(req.file.originalname).toLowerCase().slice(1);
  if (!ATTACHMENT_WHITELIST.includes(ext)) {
    fs.unlinkSync(req.file.path);
    return res.status(400).json({ error: '不支持的附件格式' });
  }

  if (req.file.size > 10 * 1024 * 1024) {
    fs.unlinkSync(req.file.path);
    return res.status(400).json({ error: '附件大小超过限制（最大 10MB）' });
  }

  const relatedType = req.body.related_type || 'post';
  const relatedId = parseInt(req.body.related_id) || 0;

  // 移动文件到正确目录
  const targetDir = path.join(UPLOAD_DIR, relatedType, String(relatedId || 'temp'));
  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
  }

  const storedName = req.file.filename;
  const targetPath = path.join(targetDir, storedName);
  fs.renameSync(req.file.path, targetPath);

  const relativePath = `/uploads/${relatedType}/${relatedId || 'temp'}/${storedName}`;

  db.run(`
    INSERT INTO attachments (filename, stored_name, filepath, filetype, mimetype, filesize, uploader_id, related_type, related_id)
    VALUES (?, ?, ?, 'attachment', ?, ?, ?, ?, ?)
  `, [req.file.originalname, storedName, relativePath, MIME_MAP[ext] || 'application/*', req.file.size, parseInt(userId), relatedType, relatedId]);
  saveDatabase();

  const attachment = db.get('SELECT id, filename, filepath FROM attachments WHERE id = (SELECT MAX(id) FROM attachments)');

  res.json({
    success: true,
    message: '附件上传成功',
    data: {
      id: attachment.id,
      filename: req.file.originalname,
      url: relativePath,
      filesize: req.file.size
    }
  });
});

// 获取附件列表
router.get('/', (req, res) => {
  const { related_type, related_id } = req.query;

  if (!related_type || !related_id) {
    return res.status(400).json({ error: '缺少关联信息' });
  }

  const attachments = db.all(`
    SELECT * FROM attachments
    WHERE related_type = ? AND related_id = ?
    ORDER BY created_at DESC
  `, [related_type, parseInt(related_id)]);

  const images = attachments.filter(a => a.filetype === 'image');
  const files = attachments.filter(a => a.filetype === 'attachment');

  res.json({ success: true, data: { images, attachments: files } });
});

// 下载附件（增加下载计数）
router.get('/:id/download', (req, res) => {
  const id = parseInt(req.params.id);
  const attachment = db.get('SELECT * FROM attachments WHERE id = ?', [id]);

  if (!attachment) {
    return res.status(404).json({ error: '附件不存在' });
  }

  // 更新下载计数
  db.run('UPDATE attachments SET download_count = download_count + 1 WHERE id = ?', [id]);
  saveDatabase();

  const fullPath = path.join(__dirname, '../../', attachment.filepath);
  if (!fs.existsSync(fullPath)) {
    return res.status(404).json({ error: '文件不存在' });
  }

  res.download(fullPath, attachment.filename);
});

// 删除附件
router.delete('/:id', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  const id = parseInt(req.params.id);
  const attachment = db.get('SELECT * FROM attachments WHERE id = ?', [id]);

  if (!attachment) {
    return res.status(404).json({ error: '附件不存在' });
  }

  // 验证权限（上传者或管理员）
  const user = db.get('SELECT role FROM users WHERE id = ?', [parseInt(userId)]);
  if (attachment.uploader_id !== parseInt(userId) && user?.role !== 'admin') {
    return res.status(403).json({ error: '无权限删除此附件' });
  }

  // 删除文件
  const fullPath = path.join(__dirname, '../../', attachment.filepath);
  if (fs.existsSync(fullPath)) {
    fs.unlinkSync(fullPath);
  }

  // 删除数据库记录
  db.run('DELETE FROM attachments WHERE id = ?', [id]);
  saveDatabase();

  res.json({ success: true, message: '附件已删除' });
});

// 获取上传统计（管理员）
router.get('/stats', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  const user = db.get('SELECT role FROM users WHERE id = ?', [parseInt(userId)]);
  if (!user || user.role !== 'admin') {
    return res.status(403).json({ error: '无权限访问' });
  }

  const totalFiles = db.get('SELECT COUNT(*) as total FROM attachments');
  const byType = db.all('SELECT filetype, COUNT(*) as count, SUM(filesize) as total_size FROM attachments GROUP BY filetype');

  res.json({
    success: true,
    data: {
      total_files: totalFiles?.total || 0,
      by_type: byType
    }
  });
});

module.exports = router;