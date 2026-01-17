import React, { useState, useEffect } from 'react';
import { useStore } from '../../context/StoreContext';
import { useNavigate } from 'react-router-dom';
import { socialApi, type User as ApiUser } from '../../services/api';
import { UserPlus, UserCheck, Loader2 } from 'lucide-react';

const RightPanel: React.FC = () => {
    const { currentUser, refreshFeed } = useStore();
    const navigate = useNavigate();
    const [whoToFollow, setWhoToFollow] = useState<ApiUser[]>([]);
    const [loading, setLoading] = useState(true);
    const [followingIds, setFollowingIds] = useState<Set<string>>(new Set());

    useEffect(() => {
        const fetchWhoToFollow = async () => {
            if (!currentUser) return;
            try {
                setLoading(true);
                const users = await socialApi.getWhoToFollow();
                setWhoToFollow(users);
                // Initialize following state from currentUser
                if (currentUser?.following) {
                    const followingSet = new Set<string>(
                        currentUser.following.map((u: any) => (typeof u === 'string' ? u : u.id))
                    );
                    setFollowingIds(followingSet);
                }
            } catch (error) {
                console.error('Failed to fetch who to follow:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchWhoToFollow();
    }, [currentUser]);

    const handleFollow = async (userId: string, e: React.MouseEvent) => {
        e.stopPropagation();
        try {
            const isFollowing = followingIds.has(userId);
            if (isFollowing) {
                await socialApi.unfollow(userId);
                setFollowingIds(prev => {
                    const newSet = new Set(prev);
                    newSet.delete(userId);
                    return newSet;
                });
            } else {
                await socialApi.follow(userId);
                setFollowingIds(prev => new Set(prev).add(userId));
            }
            // Refresh feed to show/hide posts from followed/unfollowed users
            await refreshFeed();
        } catch (error) {
            console.error('Failed to toggle follow:', error);
        }
    };


    return (
        <div className="sticky top-20 flex flex-col gap-6">
            {/* Who to follow */}
            <div className="bg-surface rounded-2xl p-4 border border-secondary shadow-sm">
                <h3 className="font-bold text-lg mb-4 px-2 text-text">Có thể bạn biết</h3>
                {loading ? (
                    <div className="flex justify-center py-4">
                        <Loader2 className="w-5 h-5 text-muted animate-spin" />
                    </div>
                ) : whoToFollow.length > 0 ? (
                    <div className="flex flex-col gap-4">
                        {whoToFollow.map((user) => {
                            const isFollowing = followingIds.has(user.id);
                            return (
                                <div
                                    key={user.id}
                                    onClick={() => navigate(`/profile/${user.id}`)}
                                    className="flex items-center gap-3 p-2 hover:bg-secondary/50 rounded-lg transition-colors cursor-pointer"
                                >
                                    <img
                                        src={user.avatar || `https://ui-avatars.com/api/?name=${user.fullName || user.username}&background=random`}
                                        alt={user.fullName || user.username}
                                        className="w-10 h-10 rounded-full bg-secondary object-cover"
                                    />
                                    <div className="flex-1 min-w-0">
                                        <div className="font-semibold text-sm truncate text-text">
                                            {user.fullName || user.username}
                                        </div>
                                        <div className="text-xs text-muted truncate">@{user.username}</div>
                                    </div>
                                    <button
                                        onClick={(e) => handleFollow(user.id, e)}
                                        className={`text-xs font-bold px-3 py-1.5 rounded-full hover:opacity-80 transition-opacity flex items-center gap-1 ${
                                            isFollowing
                                                ? 'bg-transparent border border-secondary text-text hover:bg-secondary'
                                                : 'bg-text text-surface'
                                        }`}
                                    >
                                        {isFollowing ? (
                                            <>
                                                <UserCheck className="w-3 h-3" />
                                                Đã theo dõi
                                            </>
                                        ) : (
                                            <>
                                                <UserPlus className="w-3 h-3" />
                                                Theo dõi
                                            </>
                                        )}
                                    </button>
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    <div className="text-center py-4 text-muted text-sm">
                        Không có gợi ý nào
                    </div>
                )}
            </div>

        </div>
    );
};

export default RightPanel;
