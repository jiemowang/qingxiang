const { db, saveDatabase } = require('../database');

// 解析内容中的 @提及用户
function parseMentions(content) {
  const mentionRegex = /@([^\s@]+)/g;
  const mentions = [];
  let match;

  while ((match = mentionRegex.exec(content)) !== null) {
    mentions.push(match[1]);
  }

  return mentions;
}

// 创建@提及通知
function createMentionNotifications(postId, commentId, content, authorId) {
  const mentions = parseMentions(content);
  if (mentions.length === 0) return;

  for (const username of mentions) {
    // 查找被提及的用户
    const user = db.get('SELECT id FROM users WHERE username = ? OR nickname = ?', [username, username]);
    if (!user || user.id === authorId) continue; // 不通知自己

    // 创建通知
    db.run(`
      INSERT INTO notifications (user_id, type, content, post_id, comment_id, trigger_user_id)
      VALUES (?, 'mention', '在帖子中提及了你', ?, ?, ?)
    `, [user.id, postId, commentId || null, authorId]);
  }
  saveDatabase();
}

// 创建回复通知
function createReplyNotification(postId, commentId, content, authorId, parentCommentId, postAuthorId) {
  // 如果是回复帖子，通知帖子作者
  if (!parentCommentId && postAuthorId !== authorId) {
    db.run(`
      INSERT INTO notifications (user_id, type, content, post_id, comment_id, trigger_user_id, trigger_comment_content)
      VALUES (?, 'comment_reply', '回复了你的帖子', ?, ?, ?, ?)
    `, [postAuthorId, postId, commentId, authorId, content.substring(0, 100)]);
  }

  // 如果是回复评论，通知评论作者
  if (parentCommentId) {
    const parentComment = db.get('SELECT author_id FROM comments WHERE id = ?', [parentCommentId]);
    if (parentComment && parentComment.author_id !== authorId) {
      db.run(`
        INSERT INTO notifications (user_id, type, content, post_id, comment_id, trigger_user_id, trigger_comment_content)
        VALUES (?, 'reply_reply', '回复了你的评论', ?, ?, ?, ?)
      `, [parentComment.author_id, postId, commentId, authorId, content.substring(0, 100)]);
    }
  }

  // 处理@提及
  createMentionNotifications(postId, commentId, content, authorId);

  saveDatabase();
}

// 创建点赞通知
function createLikeNotification(targetType, targetId, likerId) {
  // 获取被点赞内容的作者
  let authorId;
  let postId;

  if (targetType === 'post') {
    const post = db.get('SELECT author_id, id FROM posts WHERE id = ?', [targetId]);
    authorId = post?.author_id;
    postId = targetId;
  } else if (targetType === 'comment') {
    const comment = db.get('SELECT author_id, post_id FROM comments WHERE id = ?', [targetId]);
    authorId = comment?.author_id;
    postId = comment?.post_id;
  }

  if (!authorId || authorId === likerId) return; // 不通知自己

  db.run(`
    INSERT INTO notifications (user_id, type, content, post_id, trigger_user_id)
    VALUES (?, 'like', '点赞了你的${targetType === 'post' ? '帖子' : '评论'}', ?, ?)
  `, [authorId, postId, likerId]);
  saveDatabase();
}

module.exports = {
  parseMentions,
  createMentionNotifications,
  createReplyNotification,
  createLikeNotification
};