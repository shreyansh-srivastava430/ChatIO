import React from 'react';
import { X, Download } from 'lucide-react';

export const MediaPreviewModal = ({ isOpen, onClose, src, title }) => {
  if (!isOpen || !src) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4 animate-fade-in">
      <div className="relative max-w-4xl max-h-[90vh] flex flex-col items-center">
        <div className="absolute top-3 right-3 flex items-center gap-2 z-10">
          <a
            href={src}
            download={title || 'image'}
            target="_blank"
            rel="noopener noreferrer"
            className="p-2 text-white/80 hover:text-white bg-black/50 hover:bg-black/75 rounded-full transition"
            title="Download full image"
          >
            <Download className="w-5 h-5" />
          </a>
          <button
            onClick={onClose}
            className="p-2 text-white/80 hover:text-white bg-black/50 hover:bg-black/75 rounded-full transition"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <img
          src={src}
          alt={title || 'Full view'}
          className="max-h-[85vh] max-w-full rounded-lg object-contain shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        />
        {title && (
          <p className="text-white/80 text-sm mt-3 bg-black/40 px-3 py-1 rounded-full">
            {title}
          </p>
        )}
      </div>
    </div>
  );
};

export default MediaPreviewModal;

