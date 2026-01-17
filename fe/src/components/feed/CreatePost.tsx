import React, { useState, useRef, useEffect } from 'react';
import { Image as ImageIcon, Smile, Calendar, Send, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext';

const CreatePost: React.FC = () => {
    const { addPost, currentUser } = useStore();
    const [content, setContent] = useState('');
    const [loading, setLoading] = useState(false);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);
    const [showDatePicker, setShowDatePicker] = useState(false);
    const [selectedDate, setSelectedDate] = useState<string>('');
    const fileInputRef = useRef<HTMLInputElement>(null);
    const emojiPickerRef = useRef<HTMLDivElement>(null);
    const datePickerRef = useRef<HTMLDivElement>(null);

    // Common emojis
    const commonEmojis = ['😀', '😂', '❤️', '😍', '🤔', '😊', '👍', '🎉', '🔥', '💯', '✨', '🙌', '😎', '🥳', '😢', '😮', '👏', '💪', '🎊', '🌟'];

    // Close pickers when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (emojiPickerRef.current && !emojiPickerRef.current.contains(event.target as Node)) {
                setShowEmojiPicker(false);
            }
            if (datePickerRef.current && !datePickerRef.current.contains(event.target as Node)) {
                setShowDatePicker(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleSubmit = async () => {
        if ((!content.trim() && !selectedFile) || loading) return;

        setLoading(true);
        try {
            await addPost(content, selectedFile || undefined);
            setContent('');
            setPreviewUrl(null);
            setSelectedFile(null);
        } catch (error) {
            console.error('Failed to create post:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleImageClick = () => {
        fileInputRef.current?.click();
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setSelectedFile(file);
            const reader = new FileReader();
            reader.onloadend = () => {
                setPreviewUrl(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };

    const removeImage = () => {
        setPreviewUrl(null);
        setSelectedFile(null);
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    const handleEmojiClick = (emoji: string) => {
        setContent(prev => prev + emoji);
        setShowEmojiPicker(false);
    };

    const handleDateSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const date = e.target.value;
        setSelectedDate(date);
        if (date) {
            const formattedDate = new Date(date).toLocaleDateString('vi-VN', {
                day: 'numeric',
                month: 'long',
                year: 'numeric'
            });
            setContent(prev => prev + ` 📅 ${formattedDate}`);
        }
        setShowDatePicker(false);
    };

    // Keep it robust: if currentUser is loading or missing, show a skeleton
    if (!currentUser) {
        return (
            <div className="bg-surface rounded-xl border border-secondary p-4 mb-6 shadow-sm animate-pulse">
                <div className="flex gap-4">
                    <div className="w-10 h-10 rounded-full bg-secondary" />
                    <div className="flex-1 space-y-2">
                        <div className="h-4 bg-secondary rounded w-3/4" />
                        <div className="h-4 bg-secondary rounded w-1/2" />
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="bg-surface rounded-xl border border-secondary p-4 mb-6 shadow-sm">
            <div className="flex gap-4">
                <img
                    src={currentUser.avatar || `https://ui-avatars.com/api/?name=${currentUser.fullName || currentUser.username}&background=random`}
                    alt={currentUser.fullName || currentUser.username}
                    className="w-10 h-10 rounded-full bg-secondary object-cover"
                />
                <div className="flex-1">
                    <textarea
                        value={content}
                        onChange={(e) => setContent(e.target.value)}
                        placeholder={`What's happening, ${currentUser.fullName || currentUser.username}?`}
                        className="w-full bg-transparent text-lg text-text border-none focus:ring-0 p-0 placeholder-muted resize-none min-h-[80px]"
                        disabled={loading}
                    />

                    {/* Image Preview */}
                    {previewUrl && (
                        <div className="relative mt-3 mb-2 rounded-2xl overflow-hidden border border-secondary group">
                            <img src={previewUrl} alt="Preview" className="w-full h-auto max-h-80 object-cover" />
                            <button
                                onClick={removeImage}
                                className="absolute top-2 right-2 p-1.5 bg-black/50 hover:bg-black/70 text-white rounded-full transition-colors"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                    )}

                    <input
                        type="file"
                        ref={fileInputRef}
                        onChange={handleFileChange}
                        accept="image/*"
                        className="hidden"
                    />

                    <div className="h-px bg-secondary my-2" />
                    <div className="flex items-center justify-between relative">
                        <div className="flex gap-1 sm:gap-2">
                            <button
                                onClick={handleImageClick}
                                className="p-2 text-primary hover:bg-primary/10 rounded-full transition-colors"
                                title="Thêm ảnh"
                            >
                                <ImageIcon className="w-5 h-5" />
                            </button>
                            <div className="relative" ref={emojiPickerRef}>
                                <button
                                    onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                                    className="p-2 text-primary hover:bg-primary/10 rounded-full transition-colors"
                                    title="Thêm emoji"
                                >
                                    <Smile className="w-5 h-5" />
                                </button>
                                {showEmojiPicker && (
                                    <div className="absolute bottom-full left-0 mb-2 bg-surface border border-secondary rounded-2xl p-3 shadow-xl z-50 w-64 max-h-48 overflow-y-auto">
                                        <div className="grid grid-cols-8 gap-2">
                                            {commonEmojis.map((emoji, index) => (
                                                <button
                                                    key={index}
                                                    onClick={() => handleEmojiClick(emoji)}
                                                    className="text-2xl hover:bg-secondary rounded-lg p-1 transition-colors"
                                                >
                                                    {emoji}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                            <div className="relative hidden sm:block" ref={datePickerRef}>
                                <button
                                    onClick={() => setShowDatePicker(!showDatePicker)}
                                    className="p-2 text-primary hover:bg-primary/10 rounded-full transition-colors"
                                    title="Thêm ngày"
                                >
                                    <Calendar className="w-5 h-5" />
                                </button>
                                {showDatePicker && (
                                    <div className="absolute bottom-full left-0 mb-2 bg-surface border border-secondary rounded-2xl p-4 shadow-xl z-50">
                                        <input
                                            type="date"
                                            value={selectedDate}
                                            onChange={handleDateSelect}
                                            min={new Date().toISOString().split('T')[0]}
                                            className="w-full bg-secondary/50 border border-secondary rounded-lg p-2 text-text focus:outline-none focus:ring-1 focus:ring-primary"
                                        />
                                    </div>
                                )}
                            </div>
                        </div>
                        <button
                            onClick={handleSubmit}
                            disabled={(!content.trim() && !selectedFile) || loading}
                            className="bg-primary text-white font-bold px-6 py-1.5 rounded-full hover:bg-blue-600 transition-all active:scale-95 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:scale-100"
                        >
                            <span>{loading ? 'Posting...' : 'Post'}</span>
                            {!loading && <Send className="w-4 h-4" />}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CreatePost;
