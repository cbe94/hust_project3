import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import CreatePost from './CreatePost';

interface CreatePostModalProps {
    isOpen: boolean;
    onClose: () => void;
}

const CreatePostModal: React.FC<CreatePostModalProps> = ({ isOpen, onClose }) => {
    const modalRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleEscape = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };

        if (isOpen) {
            document.body.style.overflow = 'hidden';
            window.addEventListener('keydown', handleEscape);
        }

        return () => {
            document.body.style.overflow = 'unset';
            window.removeEventListener('keydown', handleEscape);
        };
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    const handleBackdropClick = (e: React.MouseEvent) => {
        if (e.target === e.currentTarget) onClose();
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 backdrop-blur-sm p-4 sm:pt-20"
            onClick={handleBackdropClick}
        >
            <div
                ref={modalRef}
                className="bg-surface w-full max-w-xl rounded-2xl shadow-2xl overflow-hidden border border-secondary animate-in fade-in zoom-in duration-200"
            >
                <div className="flex items-center justify-between p-4 border-b border-secondary">
                    <button
                        onClick={onClose}
                        className="p-2 hover:bg-secondary rounded-full transition-colors text-muted hover:text-text"
                    >
                        <X className="w-5 h-5" />
                    </button>
                    <h3 className="font-bold text-lg">Create Post</h3>
                    <div className="w-9" /> {/* Spacer */}
                </div>
                <div className="p-4">
                    {/* Wrap CreatePost to remove its default margin/padding if needed */}
                    <div className="reset-create-post-margins">
                        <CreatePost />
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CreatePostModal;
