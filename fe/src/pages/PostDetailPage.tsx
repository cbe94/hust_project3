import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import PostCard from '../components/feed/PostCard';
import { postsApi, type Post as ApiPost } from '../services/api';

const PostDetailPage: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { posts } = useStore();
    const [post, setPost] = useState<ApiPost | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchPost = async () => {
            if (!id) {
                setLoading(false);
                return;
            }

            // First try to get from local state
            const localPost = posts.find(p => p.id === id);
            if (localPost) {
                setPost(localPost);
                setLoading(false);
                return;
            }

            // If not found, fetch from API
            try {
                setLoading(true);
                const fetchedPost = await postsApi.getById(id);
                setPost(fetchedPost);
            } catch (error) {
                console.error('Failed to fetch post:', error);
                setPost(null);
            } finally {
                setLoading(false);
            }
        };

        fetchPost();
    }, [id, posts]);

    if (loading) {
        return (
            <div className="flex justify-center items-center h-screen">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
        );
    }

    if (!post) {
        return (
            <div className="p-8 text-center">
                <p className="text-muted mb-4">Bài viết không tồn tại</p>
                <button
                    onClick={() => navigate('/')}
                    className="text-primary hover:underline"
                >
                    Quay lại trang chủ
                </button>
            </div>
        );
    }

    return (
        <div className="pb-20">
            {/* Header */}
            <div className="sticky top-16 bg-background/95 backdrop-blur z-10 border-b border-secondary px-4 py-3 flex items-center gap-4">
                <button
                    onClick={() => navigate(-1)}
                    className="p-2 rounded-full hover:bg-secondary transition-colors"
                >
                    <ArrowLeft className="w-5 h-5 text-text" />
                </button>
                <h1 className="text-xl font-bold text-text">Bài viết</h1>
            </div>

            {/* Post */}
            <div className="max-w-2xl mx-auto">
                <PostCard post={post} />
            </div>
        </div>
    );
};

export default PostDetailPage;

