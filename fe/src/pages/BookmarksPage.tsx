import React, { useState, useEffect } from 'react';
import PostCard from '../components/feed/PostCard';
import { postsApi, type Post as ApiPost } from '../services/api';
import { Loader2 } from 'lucide-react';

const BookmarksPage: React.FC = () => {
    const [bookmarkedPosts, setBookmarkedPosts] = useState<ApiPost[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchBookmarks = async () => {
            try {
                setLoading(true);
                const posts = await postsApi.getBookmarks();
                setBookmarkedPosts(posts);
            } catch (error) {
                console.error('Failed to fetch bookmarks:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchBookmarks();
    }, []);

    return (
        <div className="pb-20">
            <h2 className="text-xl font-bold mb-4 px-2 text-text">Bookmarks</h2>
            {loading ? (
                <div className="flex justify-center py-10">
                    <Loader2 className="w-8 h-8 animate-spin text-primary" />
                </div>
            ) : bookmarkedPosts.length > 0 ? (
                <div className="flex flex-col gap-4">
                    {bookmarkedPosts.map(post => <PostCard key={post.id} post={post} />)}
                </div>
            ) : (
                <div className="text-center py-20 text-muted">
                    <p>Bạn chưa lưu bài viết nào.</p>
                </div>
            )}
        </div>
    );
};

export default BookmarksPage;
