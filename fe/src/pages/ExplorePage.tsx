import React, { useState, useEffect } from 'react';
import { useStore } from '../context/StoreContext';
import PostCard from '../components/feed/PostCard';
import { User as UserIcon, Loader2 } from 'lucide-react';
import { searchApi, type User as ApiUser } from '../services/api';
import { useNavigate, useSearchParams } from 'react-router-dom';
import type { Post } from '../context/StoreContext';

const ExplorePage: React.FC = () => {
    const { posts } = useStore();
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    const searchQuery = searchParams.get('q') || '';
    const [searchResults, setSearchResults] = useState<{ users: ApiUser[]; posts: Post[] } | null>(null);
    const [isSearching, setIsSearching] = useState(false);
    const [showResults, setShowResults] = useState(false);

    // Search when query changes from URL
    useEffect(() => {
        if (!searchQuery.trim()) {
            setSearchResults(null);
            setShowResults(false);
            return;
        }

        const timeoutId = setTimeout(async () => {
            setIsSearching(true);
            try {
                const results = await searchApi.search(searchQuery);
                setSearchResults(results);
                setShowResults(true);
            } catch (error) {
                console.error('Search failed:', error);
                setSearchResults({ users: [], posts: [] });
            } finally {
                setIsSearching(false);
            }
        }, 300);

        return () => clearTimeout(timeoutId);
    }, [searchQuery]);

    // Default explore posts when no search - only posts with images
    const explorePosts = !showResults 
        ? [...posts].filter(post => post.imageUrl).sort(() => 0.5 - Math.random()) 
        : [];

    return (
        <div className="pb-20">
            <div className="p-4">
                {isSearching && (
                    <div className="flex justify-center py-10">
                        <Loader2 className="w-6 h-6 text-muted animate-spin" />
                    </div>
                )}

                {!isSearching && showResults && searchResults ? (
                    <>
                        {/* Search Results */}
                        {searchResults.users.length > 0 && (
                            <div className="mb-6">
                                <h2 className="font-bold text-xl mb-4 text-text">Người dùng</h2>
                                <div className="flex flex-col gap-3">
                                    {searchResults.users.map(user => (
                                        <div
                                            key={user.id}
                                            onClick={() => navigate(`/profile/${user.id}`)}
                                            className="flex items-center gap-3 p-3 bg-surface rounded-lg border border-secondary hover:bg-secondary/50 cursor-pointer transition-colors"
                                        >
                                            <img
                                                src={user.avatar || `https://ui-avatars.com/api/?name=${user.fullName || user.username}&background=random`}
                                                alt={user.fullName || user.username}
                                                className="w-12 h-12 rounded-full bg-secondary object-cover"
                                            />
                                            <div className="flex-1 min-w-0">
                                                <div className="font-semibold text-text">{user.fullName || user.username}</div>
                                                <div className="text-sm text-muted">@{user.username}</div>
                                                {user.bio && (
                                                    <div className="text-sm text-text/70 mt-1 truncate">{user.bio}</div>
                                                )}
                                            </div>
                                            <UserIcon className="w-5 h-5 text-muted" />
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {searchResults.posts.filter(post => post.imageUrl).length > 0 && (
                            <div>
                                <h2 className="font-bold text-xl mb-4 text-text">Bài viết</h2>
                                <div className="flex flex-col gap-4">
                                    {searchResults.posts
                                        .filter(post => post.imageUrl)
                                        .map(post => (
                                            <PostCard key={post.id} post={post} />
                                        ))}
                                </div>
                            </div>
                        )}

                        {searchResults.users.length === 0 && searchResults.posts.filter(post => post.imageUrl).length === 0 && (
                            <div className="text-center py-10 text-muted">
                                Không tìm thấy kết quả nào cho "{searchQuery}"
                            </div>
                        )}
                    </>
                ) : !isSearching && (
                    <>
                        {/* Default Explore */}
                        <h2 className="font-bold text-xl mb-4 text-text">Khám phá</h2>
                        <div className="flex flex-col gap-4">
                            {explorePosts.length > 0 ? (
                                explorePosts.map(post => (
                                    <PostCard key={post.id} post={post} />
                                ))
                            ) : (
                                <div className="text-center py-10 text-muted">
                                    Chưa có bài viết nào
                                </div>
                            )}
                        </div>
                    </>
                )}
            </div>
        </div>
    );
};
export default ExplorePage;
