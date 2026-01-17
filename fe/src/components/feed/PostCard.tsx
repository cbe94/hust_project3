import React, { useState, useEffect } from 'react';
import { Heart, MessageCircle, MoreHorizontal, Bookmark, Trash2, Edit2, X, Check } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { Post } from '../../context/StoreContext';
import { useStore } from '../../context/StoreContext';
import clsx from 'clsx';
import CommentSection from './CommentSection';
import { API_URL } from '../../services/api';

interface PostCardProps {
    post: Post;
}

const PostCard: React.FC<PostCardProps> = ({ post: postProp }) => {
    const { deletePost, likePost, unlikePost, bookmarkPost, unbookmarkPost, editPost, currentUser, posts } = useStore();
    const navigate = useNavigate();
    const [showMenu, setShowMenu] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [editContent, setEditContent] = useState(postProp.content);
    const [showComments, setShowComments] = useState(false);
    const [isLiking, setIsLiking] = useState(false);

    // Get the latest post from StoreContext to ensure we have updated like state
    const post = posts.find(p => p.id === postProp.id) || postProp;

    // Update editContent when post content changes
    useEffect(() => {
        setEditContent(post.content);
    }, [post.content]);

    const isAuthor = currentUser && post.author.id === currentUser.id;
    const isLiked = currentUser && post.likedBy?.some(u => {
        const userId = typeof u === 'string' ? u : u.id;
        return userId === currentUser.id;
    });
    const isBookmarked = currentUser && post.bookmarkedBy?.some(u => {
        const userId = typeof u === 'string' ? u : u.id;
        return userId === currentUser.id;
    });
    const likeCount = post.likedBy?.length || 0;
    const commentCount = post.comments?.length || 0;
    const [isBookmarking, setIsBookmarking] = useState(false);

    const handleLike = async () => {
        if (isLiking) return;
        setIsLiking(true);
        try {
            if (isLiked) {
                await unlikePost(post.id);
            } else {
                await likePost(post.id);
            }
        } catch (error) {
            console.error('Failed to toggle like:', error);
        } finally {
            setIsLiking(false);
        }
    };

    const handleBookmark = async () => {
        if (isBookmarking) return;
        setIsBookmarking(true);
        try {
            if (isBookmarked) {
                await unbookmarkPost(post.id);
            } else {
                await bookmarkPost(post.id);
            }
        } catch (error) {
            console.error('Failed to toggle bookmark:', error);
        } finally {
            setIsBookmarking(false);
        }
    };

    const handleDelete = async () => {
        if (window.confirm('Are you sure you want to delete this post?')) {
            await deletePost(post.id);
        }
    };

    const handleSaveEdit = () => {
        editPost(post.id, editContent);
        setIsEditing(false);
    };

    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const renderContent = (content: string) => {
        const parts = content.split(/(@\w+|#\w+)/g);
        return parts.map((part, index) => {
            if (part.startsWith('@')) {
                return (
                    <span
                        key={index}
                        className="text-primary hover:underline cursor-pointer"
                        onClick={(e) => {
                            e.stopPropagation();
                        }}
                    >
                        {part}
                    </span>
                );
            }
            if (part.startsWith('#')) {
                return (
                    <span
                        key={index}
                        className="text-primary hover:underline cursor-pointer"
                        onClick={(e) => {
                            e.stopPropagation();
                        }}
                    >
                        {part}
                    </span>
                );
            }
            return part;
        });
    };

    return (
        <article className="bg-surface rounded-xl border border-secondary overflow-hidden transition-colors shadow-sm">
            <div className="p-4">
                {/* Header */}
                <div className="flex items-start justify-between mb-3 relative">
                    <div className="flex items-center gap-3">
                        <img
                            src={post.author.avatar || `https://ui-avatars.com/api/?name=${post.author.fullName || post.author.username}&background=random`}
                            alt={post.author.fullName || post.author.username}
                            onClick={() => navigate(`/profile/${post.author.id}`)}
                            className="w-10 h-10 rounded-full bg-secondary object-cover cursor-pointer hover:opacity-80 transition-opacity"
                        />
                        <div>
                            <h3 
                                onClick={() => navigate(`/profile/${post.author.id}`)}
                                className="font-semibold text-[15px] hover:underline cursor-pointer text-text"
                            >
                                {post.author.fullName || post.author.username}
                            </h3>
                            <div className="flex items-center gap-1 text-xs text-muted">
                                <span 
                                    onClick={() => navigate(`/profile/${post.author.id}`)}
                                    className="hover:underline cursor-pointer"
                                >
                                    @{post.author.username}
                                </span>
                                <span>•</span>
                                <span>{formatDate(post.createdAt)}</span>
                            </div>
                        </div>
                    </div>

                    <button
                        onClick={() => setShowMenu(!showMenu)}
                        className="text-muted hover:text-text p-1 rounded-full hover:bg-secondary transition-colors"
                    >
                        <MoreHorizontal className="w-5 h-5" />
                    </button>

                    {/* Menu Dropdown */}
                    {showMenu && (
                        <div className="absolute right-0 top-8 bg-surface border border-secondary rounded-lg shadow-xl z-10 w-40 overflow-hidden text-sm">
                            {isAuthor && (
                                <>
                                    <button
                                        onClick={() => { setIsEditing(true); setShowMenu(false); }}
                                        className="w-full text-left px-4 py-2 hover:bg-secondary flex items-center gap-2"
                                    >
                                        <Edit2 className="w-4 h-4" /> Edit
                                    </button>
                                    <button
                                        onClick={() => { handleDelete(); setShowMenu(false); }}
                                        className="w-full text-left px-4 py-2 hover:bg-secondary flex items-center gap-2 text-red-500"
                                    >
                                        <Trash2 className="w-4 h-4" /> Delete
                                    </button>
                                </>
                            )}
                        </div>
                    )}
                </div>

                {/* Content */}
                <div className="mb-3">
                    {isEditing ? (
                        <div className="flex flex-col gap-2">
                            <textarea
                                value={editContent}
                                onChange={(e) => setEditContent(e.target.value)}
                                className="w-full bg-secondary/50 rounded-lg p-3 text-text border border-secondary focus:outline-none focus:border-primary resize-none h-24"
                            />
                            <div className="flex justify-end gap-2">
                                <button
                                    onClick={() => setIsEditing(false)}
                                    className="p-1 rounded-full hover:bg-secondary text-red-500"
                                >
                                    <X className="w-5 h-5" />
                                </button>
                                <button
                                    onClick={handleSaveEdit}
                                    className="p-1 rounded-full hover:bg-secondary text-green-500"
                                >
                                    <Check className="w-5 h-5" />
                                </button>
                            </div>
                        </div>
                    ) : (
                        <p className="text-[15px] whitespace-pre-wrap leading-relaxed text-text">
                            {renderContent(post.content)}
                        </p>
                    )}
                </div>

                {/* Image Attachment */}
                {post.imageUrl && (
                    <div className="rounded-lg overflow-hidden mb-3 border border-secondary/50">
                        <img
                            src={post.imageUrl.startsWith('http') ? post.imageUrl : `${API_URL}${post.imageUrl}`}
                            alt="Post content"
                            className="w-full h-auto object-cover max-h-[500px]"
                        />
                    </div>
                )}

                {/* Actions */}
                <div className="flex items-center justify-between pt-2 mt-2 border-t border-secondary/50">
                    <button
                        onClick={handleLike}
                        disabled={isLiking}
                        className={clsx(
                            "flex items-center gap-2 text-sm font-medium transition-colors p-2 rounded-lg hover:bg-secondary",
                            isLiked ? "text-pink-500" : "text-muted hover:text-pink-500",
                            isLiking && "opacity-50 cursor-not-allowed"
                        )}
                    >
                        <Heart className={clsx("w-5 h-5", isLiked && "fill-current")} />
                        <span>{likeCount}</span>
                    </button>

                    <button
                        onClick={() => setShowComments(!showComments)}
                        className="flex items-center gap-2 text-sm font-medium text-muted hover:text-primary transition-colors p-2 rounded-lg hover:bg-secondary"
                    >
                        <MessageCircle className="w-5 h-5" />
                        <span>{commentCount}</span>
                    </button>

                    <button
                        onClick={handleBookmark}
                        disabled={isBookmarking}
                        className={clsx(
                            "transition-colors p-2 rounded-lg hover:bg-secondary ml-auto",
                            isBookmarked ? "text-primary" : "text-muted hover:text-primary",
                            isBookmarking && "opacity-50 cursor-not-allowed"
                        )}
                    >
                        <Bookmark className={clsx("w-5 h-5", isBookmarked && "fill-current")} />
                    </button>
                </div>
            </div>

            {/* Comment Section */}
            {showComments && <CommentSection postId={post.id} />}
        </article>
    );
};

export default PostCard;
