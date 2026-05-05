<template>
  <div class="rich-text-editor">
    <!-- Toolbar -->
    <div class="editor-toolbar" v-if="editor">
      <button @click="editor.chain().focus().toggleBold().run()" :class="{ 'is-active': editor.isActive('bold') }" title="加粗">
        <strong>B</strong>
      </button>
      <button @click="editor.chain().focus().toggleItalic().run()" :class="{ 'is-active': editor.isActive('italic') }" title="斜体">
        <em>I</em>
      </button>
      <button @click="editor.chain().focus().toggleStrike().run()" :class="{ 'is-active': editor.isActive('strike') }" title="删除线">
        <span style="text-decoration: line-through">S</span>
      </button>
      <button @click="editor.chain().focus().toggleHeading({ level: 2 }).run()" :class="{ 'is-active': editor.isActive('heading', { level: 2 }) }" title="标题">
        H2
      </button>
      <button @click="editor.chain().focus().toggleHeading({ level: 3 }).run()" :class="{ 'is-active': editor.isActive('heading', { level: 3 }) }" title="小标题">
        H3
      </button>
      <button @click="editor.chain().focus().toggleBulletList().run()" :class="{ 'is-active': editor.isActive('bulletList') }" title="无序列表">
        <svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M4 6h2v2H4zm0 5h2v2H4zm0 5h2v2H4zm4-11h12v2H8zm0 5h12v2H8zm0 5h12v2H8z"/></svg>
      </button>
      <button @click="editor.chain().focus().toggleOrderedList().run()" :class="{ 'is-active': editor.isActive('orderedList') }" title="有序列表">
        <svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M7 8h2v1H7V8zm0 3h2v1H7v-1zm0 3h2v1H7v-1zm4-8h8v2h-8V6zm0 4h8v2h-8v-2zm0 4h8v2h-8v-2z"/></svg>
      </button>
      <button @click="editor.chain().focus().toggleBlockquote().run()" :class="{ 'is-active': editor.isActive('blockquote') }" title="引用">
        <svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M6 17h3l2-4V7H5v6h3zm8 0h3l2-4V7h-6v6h3z"/></svg>
      </button>
      <button @click="setLink" :class="{ 'is-active': editor.isActive('link') }" title="插入链接">
        <svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M3.9 12c0-1.71 1.39-3.1 3.1-3.1h4V7H7c-2.76 0-5 2.24-5 5s2.24 5 5 5h4v-1.9H7c-1.71 0-3.1-1.39-3.1-3.1zM8 13h8v-2H8v2zm9-6h-4v1.9h4c1.71 0 3.1 1.39 3.1 3.1s-1.39 3.1-3.1 3.1h-4V17h4c2.76 0 5-2.24 5-5s-2.24-5-5-5z"/></svg>
      </button>
      <button @click="editor.chain().focus().unsetLink().run()" v-if="editor.isActive('link')" title="移除链接">
        <svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M17 17h-4v-1.9h4c1.71 0 3.1-1.39 3.1-3.1s-1.39-3.1-3.1-3.1h-4V7h4c2.76 0 5 2.24 5 5s-2.24 5-5 5zm-6-4V7H7c-2.76 0-5 2.24-5 5s2.24 5 5 5h4v-1.9H7c-1.71 0-3.1-1.39-3.1-3.1s1.39-3.1 3.1-3.1h4v2.1z"/></svg>
      </button>
      <button @click="showImageUploader = true" title="插入图片">
        <svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V5h14v14zm-5-7l-3 3-2-2-3 3h10z"/></svg>
      </button>
      <button @click="editor.chain().focus().toggleCodeBlock().run()" :class="{ 'is-active': editor.isActive('codeBlock') }" title="代码块">
        <svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M9.4 16.6L4.8 12l4.6-4.6L8 6l-6 6 6 6 1.4-1.4zm5.2 0l4.6-4.6-4.6-4.6L16 6l6 6-6 6-1.4-1.4z"/></svg>
      </button>
      <button @click="editor.chain().focus().horizontalRule().run()" title="分割线">
        <svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M3 11h18v2H3z"/></svg>
      </button>
      <button @click="showAttachmentUploader = true" title="插入附件">
        <svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6zm4 18H6V4h7v5h5v11z"/></svg>
      </button>
      <span class="toolbar-divider"></span>
      <button @click="togglePreview" :class="{ 'is-active': isPreviewMode }" title="预览模式">
        <svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z"/></svg>
      </button>
    </div>

    <!-- Editor Content or Preview -->
    <div v-if="!isPreviewMode">
      <EditorContent :editor="editor" class="editor-content" />
    </div>
    <div v-else class="preview-content">
      <div class="preview-label">预览效果</div>
      <div class="preview-body" v-html="previewHtml"></div>
    </div>

    <!-- Image Uploader Modal -->
    <div v-if="showImageUploader" class="image-modal" @click.self="showImageUploader = false">
      <div class="image-modal-content">
        <h3>插入图片</h3>
        <ImageUploader @insert="handleInsertImage" />
        <button class="close-modal-btn" @click="showImageUploader = false">关闭</button>
      </div>
    </div>

    <!-- Attachment Uploader Modal -->
    <div v-if="showAttachmentUploader" class="image-modal" @click.self="showAttachmentUploader = false">
      <div class="image-modal-content">
        <h3>插入附件</h3>
        <AttachmentUploader @insert="handleInsertAttachment" />
        <button class="close-modal-btn" @click="showAttachmentUploader = false">关闭</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, onBeforeUnmount, computed, defineProps, defineEmits } from 'vue';
import { useEditor, EditorContent } from '@tiptap/vue-3';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import Link from '@tiptap/extension-link';
import Placeholder from '@tiptap/extension-placeholder';
import ImageUploader from './ImageUploader.vue';
import AttachmentUploader from './AttachmentUploader.vue';

const props = defineProps({
  modelValue: {
    type: String,
    default: ''
  }
});

const emit = defineEmits(['update:modelValue']);

const showImageUploader = ref(false);
const showAttachmentUploader = ref(false);
const isPreviewMode = ref(false);

const previewHtml = computed(() => {
  return editor.value?.getHTML() || '';
});

const togglePreview = () => {
  isPreviewMode.value = !isPreviewMode.value;
};

const editor = useEditor({
  content: props.modelValue,
  extensions: [
    StarterKit,
    Image.configure({
      inline: true,
      allowBase64: false,
    }),
    Link.configure({
      openOnClick: false,
    }),
    Placeholder.configure({
      placeholder: '请输入内容，支持富文本格式。也可直接输入 Markdown 语法...',
    }),
  ],
  onUpdate: ({ editor }) => {
    emit('update:modelValue', editor.getHTML());
  },
});

// Watch for external content changes
watch(() => props.modelValue, (val) => {
  if (editor.value && editor.value.getHTML() !== val) {
    editor.value.commands.setContent(val, false);
  }
});

onBeforeUnmount(() => {
  editor.value?.destroy();
});

const setLink = () => {
  const previousUrl = editor.value.getAttributes('link').href;
  const url = window.prompt('输入链接地址:', previousUrl);

  if (url === null) {
    return;
  }

  if (url === '') {
    editor.value.chain().focus().unsetLink().run();
    return;
  }

  editor.value.chain().focus().setLink({ href: url }).run();
};

const handleInsertImage = (img) => {
  editor.value.chain().focus().setImage({ src: img.url }).run();
  showImageUploader.value = false;
};

const handleInsertAttachment = (attachment) => {
  // Insert attachment as a link
  const linkHtml = `<a href="${attachment.url}" class="attachment-link" download="${attachment.filename}">📎 ${attachment.filename}</a>`;
  editor.value.chain().focus().insertContent(linkHtml).run();
  showAttachmentUploader.value = false;
};
</script>

<style scoped>
.rich-text-editor {
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  overflow: hidden;
}

.editor-toolbar {
  display: flex;
  gap: 2px;
  padding: 8px;
  background: #f5f5f5;
  border-bottom: 1px solid #e0e0e0;
}

.editor-toolbar button {
  padding: 6px 10px;
  background: white;
  border: 1px solid #ddd;
  border-radius: 4px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 32px;
  transition: all 0.2s;
}

.editor-toolbar button:hover {
  background: #e8e8e8;
}

.editor-toolbar button.is-active {
  background: #667eea;
  color: white;
  border-color: #667eea;
}

.editor-content {
  min-height: 200px;
  padding: 15px;
  background: white;
}

.editor-content :deep(.tiptap) {
  outline: none;
  min-height: 180px;
}

.editor-content :deep(.tiptap p.is-editor-empty:first-child::before) {
  content: attr(data-placeholder);
  float: left;
  color: #aaa;
  pointer-events: none;
  height: 0;
}

.editor-content :deep(.tiptap h2) {
  font-size: 1.5em;
  margin: 1em 0 0.5em;
  font-weight: bold;
}

.editor-content :deep(.tiptap h3) {
  font-size: 1.25em;
  margin: 0.8em 0 0.4em;
  font-weight: bold;
}

.editor-content :deep(.tiptap ul),
.editor-content :deep(.tiptap ol) {
  padding-left: 1.5em;
  margin: 0.5em 0;
}

.editor-content :deep(.tiptap li) {
  margin: 0.25em 0;
}

.editor-content :deep(.tiptap blockquote) {
  border-left: 3px solid #667eea;
  padding-left: 1em;
  margin: 1em 0;
  color: #666;
}

.editor-content :deep(.tiptap pre) {
  background: #f5f5f5;
  padding: 1em;
  border-radius: 4px;
  overflow-x: auto;
}

.editor-content :deep(.tiptap code) {
  background: #f5f5f5;
  padding: 2px 4px;
  border-radius: 2px;
  font-family: monospace;
}

.editor-content :deep(.tiptap a) {
  color: #667eea;
  text-decoration: underline;
}

.editor-content :deep(.tiptap img) {
  max-width: 100%;
  height: auto;
  border-radius: 4px;
  margin: 1em 0;
}

.editor-content :deep(.tiptap hr) {
  border: none;
  border-top: 2px solid #e0e0e0;
  margin: 2em 0;
}

.image-modal {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 100;
}

.image-modal-content {
  background: white;
  padding: 20px;
  border-radius: 8px;
  max-width: 500px;
  width: 90%;
}

.image-modal-content h3 {
  margin-bottom: 15px;
}

.close-modal-btn {
  margin-top: 15px;
  padding: 8px 20px;
  background: #667eea;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.toolbar-divider {
  width: 1px;
  height: 24px;
  background: #ddd;
  margin: 0 8px;
}

.preview-content {
  min-height: 200px;
  padding: 15px;
  background: #fffef5;
  border-top: 2px solid #667eea;
}

.preview-label {
  font-size: 12px;
  color: #667eea;
  margin-bottom: 10px;
  font-weight: 500;
}

.preview-body {
  line-height: 1.6;
}

.preview-body :deep(h2) {
  font-size: 1.5em;
  margin: 1em 0 0.5em;
  font-weight: bold;
}

.preview-body :deep(h3) {
  font-size: 1.25em;
  margin: 0.8em 0 0.4em;
  font-weight: bold;
}

.preview-body :deep(ul),
.preview-body :deep(ol) {
  padding-left: 1.5em;
  margin: 0.5em 0;
}

.preview-body :deep(blockquote) {
  border-left: 3px solid #667eea;
  padding-left: 1em;
  margin: 1em 0;
  color: #666;
  background: #f5f5f5;
}

.preview-body :deep(pre) {
  background: #f5f5f5;
  padding: 1em;
  border-radius: 4px;
  overflow-x: auto;
}

.preview-body :deep(code) {
  background: #f5f5f5;
  padding: 2px 4px;
  border-radius: 2px;
  font-family: monospace;
}

.preview-body :deep(a) {
  color: #667eea;
  text-decoration: underline;
}

.preview-body :deep(img) {
  max-width: 100%;
  height: auto;
  border-radius: 4px;
  margin: 1em 0;
}

.preview-body :deep(.attachment-link) {
  display: inline-block;
  padding: 8px 16px;
  background: #f0f0f0;
  border-radius: 4px;
  color: #333;
  text-decoration: none;
  margin: 0.5em 0;
}

.preview-body :deep(.attachment-link:hover) {
  background: #667eea;
  color: white;
}
</style>