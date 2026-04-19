const express = require('express');
const router = express.Router();
const { db, saveDatabase } = require('../database');
const { awardPoints, revertPoints } = require('../utils/points');

// 创建通知的辅助函数
function createNotification(userId, type, content, postId, commentId, triggerUserId, triggerCommentContent) {
  try {
    db.run(`
      INSERT INTO notifications (user_id, type, content, post_id, comment_id, trigger_user_id, trigger_comment_content)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [userId, type, content, postId, commentId, triggerUserId, triggerCommentContent]);
  } catch (e) {
    console.error('Create notification error:', e);
  }
}

// 解析@提及并创建通知
function processMentions(content, postId, commentId, authorId, isAnonymous) {
  if (isAnonymous) return; // 匿名评论不发通知

  const mentionRegex = /@([\u4e00-\u9fa5a-zA-Z0-9_]+)/g;
  const mentions = content.match(mentionRegex) || [];

  for (const mention of mentions) {
    const username = mention.substring(1); // 去掉@符号

    // 查找用户（支持username或nickname）
    const mentionedUser = db.get(
      'SELECT id FROM users WHERE username = ? OR nickname = ?',
      [username, username]
    );

    if (mentionedUser && mentionedUser.id !== authorId) {
      // 排除自己@自己
      createNotification(
        mentionedUser.id,
        'mention',
        `在评论中提到了你`,
        postId,
        commentId,
        authorId,
        content.substring(0, 50) // 评论摘要
      );
    }
  }
}

// 获取帖子的评论列表（带楼中楼结构）
router.get('/post/:postId', (req, res) => {
  // 获取所有评论，包含父评论的作者信息用于楼中楼显示
  const comments = db.all(`
    SELECT c.*,
           CASE WHEN c.is_anonymous = 1 THEN '匿名用户' ELSE u.nickname END as author_name,
           CASE WHEN c.is_anonymous = 1 THEN '/anonymous-avatar.png' ELSE u.avatar END as author_avatar,
           (SELECT COUNT(*) FROM likes WHERE target_type = 'comment' AND target_id = c.id) as like_count,
           CASE WHEN pc.is_anonymous = 1 THEN '匿名用户' ELSE pu.nickname END as parent_author_name
    FROM comments c
    JOIN users u ON c.author_id = u.id
    LEFT JOIN comments pc ON c.parent_id = pc.id
    LEFT JOIN users pu ON pc.author_id = pu.id
    WHERE c.post_id = ?
    ORDER BY c.created_at ASC
  `, [req.params.postId]);

  res.json(comments);
});

// 创建评论
router.post('/', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    return res.status(401).json({ error: '请先登录' });
  }

  // 检查用户是否被禁言
  const user = db.get('SELECT role, is_banned FROM users WHERE id = ?', [userId]);
  if (!user) {
    return res.status(401).json({ error: '用户不存在' });
  }
  if (user.is_banned === 1) {
    return res.status(403).json({ error: '您已被禁言，无法评论' });
  }

  const { post_id, content, parent_id, is_anonymous } = req.body;
  if (!post_id || !content) {
    return res.status(400).json({ error: '帖子和内容不能为空' });
  }

  // 先获取当前最大ID
  const maxResult = db.get('SELECT MAX(id) as maxId FROM comments');
  const prevMaxId = maxResult?.maxId || 0;

  db.run(
    'INSERT INTO comments (post_id, content, author_id, parent_id, is_anonymous) VALUES (?, ?, ?, ?, ?)',
    [parseInt(post_id), content, parseInt(userId), parent_id || null, is_anonymous ? 1 : 0]
  );

  // 查询新插入的评论
  const newComment = db.get('SELECT * FROM comments WHERE id > ? ORDER BY id DESC LIMIT 1', [prevMaxId]);

  // 积分奖励
  awardPoints(parseInt(userId), 'create_comment', 'comment', newComment?.id);
  saveDatabase();

  // 创建通知（非匿名评论）
  if (!is_anonymous) {
    const authorId = parseInt(userId);

    // 1. 处理@提及通知
    processMentions(content, parseInt(post_id), newComment.id, authorId, is_anonymous);

    // 2. 获取帖子信息
    const post = db.get('SELECT author_id, title FROM posts WHERE id = ?', [parseInt(post_id)]);

    if (post) {
      if (!parent_id) {
        // 直接评论帖子：给帖子作者发通知（排除自己评论自己的帖子）
        if (post.author_id !== authorId) {
          createNotification(
            post.author_id,
            'comment_reply',
            `评论了你的帖子"${post.title}"`,
            parseInt(post_id),
            newComment.id,
            authorId,
            content.substring(0, 50)
          );
        }
      } else {
        // 回复评论：给父评论作者发通知（排除自己回复自己）
        const parentComment = db.get('SELECT author_id, is_anonymous FROM comments WHERE id = ?', [parent_id]);
        if (parentComment && !parentComment.is_anonymous && parentComment.author_id !== authorId) {
          createNotification(
            parentComment.author_id,
            'reply_reply',
            `回复了你的评论`,
            parseInt(post_id),
            newComment.id,
            authorId,
            content.substring(0, 50)
          );
        }
      }
    }
  }

  res.json(newComment);
});

// 删除评论（仅作者或管理员）
router.delete('/:id', (req, res) => {
  const userId = req.headers['x-user-id'];
  const user = db.get('SELECT role FROM users WHERE id = ?', [userId]);
  const comment = db.get('SELECT author_id FROM comments WHERE id = ?', [req.params.id]);

  if (!comment) {
    return res.status(404).json({ error: '评论不存在' });
  }

  if (!user || (user.role !== 'admin' && comment.author_id !== parseInt(userId))) {
    return res.status(403).json({ error: '无权限删除' });
  }

  // 扣回积分（仅作者删除时扣回）
  if (comment.author_id === parseInt(userId)) {
    revertPoints(parseInt(userId), 'create_comment', parseInt(req.params.id));
  }

  db.run('DELETE FROM likes WHERE target_type = \'comment\' AND target_id = ?', [req.params.id]);
  db.run('DELETE FROM comments WHERE id = ?', [req.params.id]);
  saveDatabase();

  res.json({ success: true });
});

// 获取用户的评论列表
router.get('/user/:userId', (req, res) => {
  const comments = db.all(`
    SELECT c.*, p.title as post_title,
           CASE WHEN c.is_anonymous = 1 THEN '匿名用户' ELSE u.nickname END as author_name,
           (SELECT COUNT(*) FROM likes WHERE target_type = 'comment' AND target_id = c.id) as like_count
    FROM comments c
    JOIN posts p ON c.post_id = p.id
    JOIN users u ON c.author_id = u.id
    WHERE c.author_id = ?
    ORDER BY c.created_at DESC
  `, [parseInt(req.params.userId)]);

  res.json(comments);
});

module.exports = router;