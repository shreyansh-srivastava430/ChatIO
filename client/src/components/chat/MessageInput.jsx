import React, { useState, useRef, useEffect } from 'react';
import { Send, Smile, Paperclip, X, Image as ImageIcon, Loader2 } from 'lucide-react';
import { messageService } from '../../services/messageService';

const EMOJI_PALETTE = [
  '😀', '😂', '😍', '🔥', '👍', '🎉', '🙌', '😎',
  '❤️', '✨', '🚀', '👏', '🥳', '💯', '🙏', '😊',
  '🤔', '👀', '💡', '🌟', '💪', '👋', '🤩', '☕'
];

export const MessageInput = ({ onSendMessage, onTypingChange, disabled = false }) => {
  const [content, setContent] = useState('');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [filePreview, setFilePreview] = useState(null);
  const [isUploading, setIsUploading] = useState(false);

  const fileInputRef = useRef(null);
  const textareaRef = useRef(null);
  const typingTimerRef = useRef(null);
  const isTypingRef = useRef(false);

  // Clean up typing timer on unmount
  useEffect(() => {
    return () => {
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    };
  }, []);

  const handleInputChange = (e) => {
    const val = e.target.value;
    setContent(val);

    // Typing debouncing
    if (!isTypingRef.current) {
      isTypingRef.current = true;
      if (onTypingChange) onTypingChange(true);
    }

    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);

    typingTimerRef.current = setTimeout(() => {
      isTypingRef.current = false;
      if (onTypingChange) onTypingChange(false);
    }, 2000);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      alert('File size exceeds 10MB limit.');
      return;
    }

    setSelectedFile(file);

    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = () => setFilePreview(reader.result);
      reader.readAsDataURL(file);
    } else {
      setFilePreview(null);
    }
  };

  const handleRemoveFile = () => {
    setSelectedFile(null);
    setFilePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleAddEmoji = (emoji) => {
    setContent((prev) => prev + emoji);
    if (textareaRef.current) {
      textareaRef.current.focus();
    }
  };

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    if ((!content.trim() && !selectedFile) || disabled || isUploading) return;

    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    if (isTypingRef.current) {
      isTypingRef.current = false;
      if (onTypingChange) onTypingChange(false);
    }

    let mediaUrl = '';
    let mediaName = '';
    let mediaSize = 0;
    let messageType = 'text';

    if (selectedFile) {
      setIsUploading(true);
      try {
        const formData = new FormData();
        formData.append('media', selectedFile);
        const uploadRes = await messageService.uploadMedia(formData);

        if (uploadRes.success) {
          mediaUrl = uploadRes.mediaUrl;
          mediaName = uploadRes.mediaName;
          mediaSize = uploadRes.mediaSize;
          messageType = uploadRes.mediaType;
        }
      } catch (err) {
        console.error('Failed to upload attachment:', err);
        alert('Failed to upload file. Please try again.');
        setIsUploading(false);
        return;
      } finally {
        setIsUploading(false);
      }
    }

    const trimmed = content.trim();
    setContent('');
    handleRemoveFile();
    setShowEmojiPicker(false);

    onSendMessage({
      content: trimmed,
      mediaUrl,
      mediaName,
      mediaSize,
      messageType,
    });
  };

  return (
    <div className="relative p-3 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800">
      {/* File Preview Attachment */}
      {selectedFile && (
        <div className="flex items-center gap-3 p-2 mb-2 bg-slate-50 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700">
          {filePreview ? (
            <img
              src={filePreview}
              alt="Preview"
              className="w-12 h-12 object-cover rounded-lg border border-slate-200 dark:border-slate-700"
            />
          ) : (
            <div className="w-12 h-12 flex items-center justify-center bg-indigo-100 dark:bg-indigo-900/50 rounded-lg text-indigo-600 dark:text-indigo-400">
              <ImageIcon className="w-6 h-6" />
            </div>
          )}
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium text-slate-800 dark:text-slate-200 truncate">
              {selectedFile.name}
            </p>
            <p className="text-[10px] text-slate-500">
              {(selectedFile.size / 1024).toFixed(1)} KB
            </p>
          </div>
          <button
            onClick={handleRemoveFile}
            className="p-1 text-slate-400 hover:text-rose-500 rounded-full hover:bg-slate-200 dark:hover:bg-slate-700 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Emoji Picker Popover */}
      {showEmojiPicker && (
        <div className="absolute bottom-full mb-2 left-4 z-30 p-3 bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 w-72 animate-fade-in">
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100 dark:border-slate-700/60">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Pick an Emoji
            </span>
            <button
              onClick={() => setShowEmojiPicker(false)}
              className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-6 gap-2 text-xl max-h-48 overflow-y-auto">
            {EMOJI_PALETTE.map((emoji) => (
              <button
                key={emoji}
                onClick={() => handleAddEmoji(emoji)}
                className="hover:scale-125 transition-transform p-1.5 flex items-center justify-center rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700"
              >
                {emoji}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Composer Row */}
      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        {/* Attachment button */}
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileSelect}
          className="hidden"
          accept="image/*,application/pdf"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current && fileInputRef.current.click()}
          disabled={disabled || isUploading}
          className="p-2 text-slate-500 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          title="Attach image or file"
        >
          <Paperclip className="w-5 h-5" />
        </button>

        {/* Emoji toggle */}
        <button
          type="button"
          onClick={() => setShowEmojiPicker(!showEmojiPicker)}
          disabled={disabled || isUploading}
          className={`p-2 rounded-full transition ${
            showEmojiPicker
              ? 'text-indigo-600 bg-indigo-50 dark:bg-indigo-950/50'
              : 'text-slate-500 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
          title="Insert emoji"
        >
          <Smile className="w-5 h-5" />
        </button>

        {/* Text Input */}
        <div className="flex-1 relative">
          <input
            type="text"
            ref={textareaRef}
            value={content}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            placeholder="Type your message..."
            disabled={disabled || isUploading}
            className="w-full px-4 py-2.5 rounded-full bg-slate-100 dark:bg-slate-800 border-none focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:focus:ring-indigo-400 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
          />
        </div>

        {/* Send Button */}
        <button
          type="submit"
          disabled={(!content.trim() && !selectedFile) || disabled || isUploading}
          className={`p-2.5 rounded-full text-white transition shadow-sm ${
            (!content.trim() && !selectedFile) || disabled || isUploading
              ? 'bg-slate-300 dark:bg-slate-700 cursor-not-allowed opacity-60'
              : 'bg-indigo-600 hover:bg-indigo-700 active:scale-95 shadow-indigo-500/20'
          }`}
          title="Send message (Enter)"
        >
          {isUploading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Send className="w-4 h-4" />
          )}
        </button>
      </form>
    </div>
  );
};

export default MessageInput;

