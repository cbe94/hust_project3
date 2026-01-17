import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import PostCard from '../components/feed/PostCard';
import { MapPin, Link as LinkIcon, Calendar, X, Camera, UserPlus, UserCheck, MessageCircle, Ban, Unlock } from 'lucide-react';
import { usersApi, socialApi, postsApi, API_URL, type User as ApiUser } from '../services/api';

const ProfilePage: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { currentUser, posts, updateUser, refreshFeed, refreshCurrentUser, toggleFollow, blockUser, unblockUser } = useStore();
    const [profileUser, setProfileUser] = useState<ApiUser | null>(null);
    const [loading, setLoading] = useState(true);
    const [showFollowingModal, setShowFollowingModal] = useState(false);
    const [showFollowersModal, setShowFollowersModal] = useState(false);
    const [showBlockModal, setShowBlockModal] = useState(false);
    const [isBlocking, setIsBlocking] = useState(false);
    const [followingList, setFollowingList] = useState<ApiUser[]>([]);
    const [followersList, setFollowersList] = useState<ApiUser[]>([]);
    const [loadingList, setLoadingList] = useState(false);
    const [activeTab, setActiveTab] = useState<'posts' | 'media' | 'likes'>('posts');

    // Determine which user profile to show
    const isOwner = !id || (currentUser && id === currentUser.id);

    useEffect(() => {
        const fetchProfile = async () => {
            if (isOwner && currentUser) {
                setProfileUser(currentUser);
                setLoading(false);
            } else if (id) {
                try {
                    setLoading(true);
                    const user = await usersApi.getById(id);
                    setProfileUser(user);
                } catch (error) {
                    console.error('Failed to fetch user profile:', error);
                    setProfileUser(null);
                } finally {
                    setLoading(false);
                }
            }
        };

        if (currentUser) {
            fetchProfile();
        }
    }, [id, currentUser, isOwner]);

    const fetchFollowing = async () => {
        if (!profileUser) return;
        try {
            setLoadingList(true);
            const user = await usersApi.getById(profileUser.id);
            setFollowingList(user.following || []);
        } catch (error) {
            console.error('Failed to fetch following:', error);
        } finally {
            setLoadingList(false);
        }
    };

    const fetchFollowers = async () => {
        if (!profileUser) return;
        try {
            setLoadingList(true);
            const user = await usersApi.getById(profileUser.id);
            setFollowersList(user.followers || []);
        } catch (error) {
            console.error('Failed to fetch followers:', error);
        } finally {
            setLoadingList(false);
        }
    };

    const handleShowFollowing = () => {
        setShowFollowingModal(true);
        fetchFollowing();
    };

    const handleShowFollowers = () => {
        setShowFollowersModal(true);
        fetchFollowers();
    };

    const [isEditing, setIsEditing] = useState(false);
    const [editForm, setEditForm] = useState({
        fullName: currentUser?.fullName || '',
        bio: currentUser?.bio || '',
        avatar: currentUser?.avatar || '',
        coverImage: currentUser?.coverImage || '',
        location: currentUser?.location || '',
        website: currentUser?.website || ''
    });
    const [avatarFile, setAvatarFile] = useState<File | null>(null);
    const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
    const [coverFile, setCoverFile] = useState<File | null>(null);
    const [coverPreview, setCoverPreview] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const coverInputRef = useRef<HTMLInputElement>(null);

    // Update editForm when profileUser changes
    useEffect(() => {
        if (isOwner && profileUser) {
            setEditForm({
                fullName: profileUser.fullName || '',
                bio: profileUser.bio || '',
                avatar: profileUser.avatar || '',
                coverImage: profileUser.coverImage || '',
                location: profileUser.location || '',
                website: profileUser.website || ''
            });
            // Reset previews when form resets
            setAvatarPreview(null);
            setAvatarFile(null);
            setCoverPreview(null);
            setCoverFile(null);
        }
    }, [profileUser, isOwner]);

    useEffect(() => {
        if (isOwner && currentUser) {
            setEditForm({
                fullName: currentUser.fullName || '',
                bio: currentUser.bio || '',
                avatar: currentUser.avatar || '',
                coverImage: currentUser.coverImage || ''
            });
        }
    }, [currentUser, isOwner]);

    if (loading) {
        return <div className="p-8 text-center text-muted">Loading...</div>;
    }

    if (!profileUser || !currentUser) {
        return <div className="p-8 text-center text-muted">User not found</div>;
    }

    const userPosts = posts.filter(p => p.author.id === profileUser.id);
    
    // Calculate isFollowing and isBlocked - these will be recalculated on every render
    const isFollowing = currentUser?.following?.some((u: any) => {
        const userId = typeof u === 'string' ? u : u.id;
        return userId === profileUser.id;
    }) || false;
    
    const isBlocked = currentUser?.blockedUsers?.some((u: any) => {
        const userId = typeof u === 'string' ? u : u.id;
        return userId === profileUser.id;
    }) || false;

    const handleFollow = async () => {
        if (!profileUser) return;
        try {
            await toggleFollow(profileUser.id);
            // Refresh profile to update following/followers count
            const updatedUser = await usersApi.getById(profileUser.id);
            setProfileUser(updatedUser);
        } catch (error) {
            console.error('Failed to toggle follow:', error);
        }
    };

    const handleBlock = () => {
        // Don't show modal if already blocked
        if (isBlocked) {
            return;
        }
        setShowBlockModal(true);
    };

    const confirmBlock = async () => {
        if (!profileUser) return;
        // Check if already blocked before making API call
        if (isBlocked) {
            setShowBlockModal(false);
            return;
        }
        try {
            setIsBlocking(true);
            await blockUser(profileUser.id);
            setShowBlockModal(false);
            // Refresh current user first to update blockedUsers list
            await refreshCurrentUser();
            // Refresh profile
            const updatedUser = await usersApi.getById(profileUser.id);
            setProfileUser(updatedUser);
            // Refresh feed
            await refreshFeed();
        } catch (error: any) {
            console.error('Failed to block user:', error);
            // If user is already blocked, just close modal and refresh
            if (error?.response?.status === 400 && error?.response?.data?.message?.includes('already blocked')) {
                setShowBlockModal(false);
                await refreshCurrentUser();
            }
        } finally {
            setIsBlocking(false);
        }
    };

    const handleUnblock = async () => {
        if (!profileUser) return;
        try {
            await unblockUser(profileUser.id);
            // Refresh profile
            const updatedUser = await usersApi.getById(profileUser.id);
            setProfileUser(updatedUser);
            // Refresh current user to update blockedUsers list
            await refreshCurrentUser();
            await refreshFeed();
        } catch (error) {
            console.error('Failed to unblock user:', error);
        }
    };

    const handleAvatarClick = () => {
        fileInputRef.current?.click();
    };

    const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setAvatarFile(file);
            const reader = new FileReader();
            reader.onloadend = () => {
                setAvatarPreview(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };

    const handleCoverClick = () => {
        coverInputRef.current?.click();
    };

    const handleCoverChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setCoverFile(file);
            const reader = new FileReader();
            reader.onloadend = () => {
                setCoverPreview(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };

    const handleSave = async () => {
        if (!profileUser) return;
        try {
            let avatarUrl = editForm.avatar;
            let coverImageUrl = editForm.coverImage;
            
            // Upload avatar if new file selected
            if (avatarFile) {
                try {
                    const uploadRes = await postsApi.uploadImage(avatarFile);
                    // Ensure full URL if relative path
                    avatarUrl = uploadRes.url.startsWith('http') 
                        ? uploadRes.url 
                        : `${API_URL}${uploadRes.url}`;
                } catch (error) {
                    console.error('Failed to upload avatar:', error);
                    alert('Failed to upload avatar. Please try again.');
                    return;
                }
            }

            // Upload cover image if new file selected
            if (coverFile) {
                try {
                    const uploadRes = await postsApi.uploadImage(coverFile);
                    // Ensure full URL if relative path
                    coverImageUrl = uploadRes.url.startsWith('http') 
                        ? uploadRes.url 
                        : `${API_URL}${uploadRes.url}`;
                } catch (error) {
                    console.error('Failed to upload cover image:', error);
                    alert('Failed to upload cover image. Please try again.');
                    return;
                }
            }

            const updatedUser = await usersApi.update(profileUser.id, {
                ...editForm,
                avatar: avatarUrl,
                coverImage: coverImageUrl
            });
            setProfileUser(updatedUser);
            // Update currentUser in context
            await refreshCurrentUser();
            setIsEditing(false);
            // Reset file states
            setAvatarFile(null);
            setAvatarPreview(null);
            setCoverFile(null);
            setCoverPreview(null);
        } catch (error) {
            console.error('Failed to update profile:', error);
            alert('Failed to update profile. Please try again.');
        }
    };

    return (
        <div className="pb-20 relative">
            {/* Validation/Edit Modal - Only render if Owner */}
            {isOwner && isEditing && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
                    <div className="bg-surface w-full max-w-md rounded-2xl border border-secondary shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
                        <div className="flex items-center justify-between p-4 border-b border-secondary">
                            <div className="flex items-center gap-2">
                                <button onClick={() => setIsEditing(false)} className="p-1 hover:bg-secondary rounded-full">
                                    <X className="w-5 h-5 text-text" />
                                </button>
                                <h2 className="font-bold text-lg text-text">Edit Profile</h2>
                            </div>
                            <button
                                onClick={handleSave}
                                className="bg-text text-surface font-bold px-4 py-1.5 rounded-full hover:opacity-90 transition-opacity text-sm"
                            >
                                Save
                            </button>
                        </div>

                        <div className="p-4 flex flex-col gap-4 max-h-[80vh] overflow-y-auto">
                            {/* Cover Image Edit */}
                            <div className="relative w-full h-32 rounded-lg overflow-hidden bg-secondary/50">
                                <img
                                    src={coverPreview || editForm.coverImage || ''}
                                    alt="Cover"
                                    className="w-full h-full object-cover"
                                    style={{ display: coverPreview || editForm.coverImage ? 'block' : 'none' }}
                                />
                                <div 
                                    className="absolute inset-0 flex items-center justify-center bg-black/30 cursor-pointer hover:bg-black/50 transition-colors"
                                    onClick={handleCoverClick}
                                >
                                    <Camera className="w-6 h-6 text-white" />
                                </div>
                                <input
                                    type="file"
                                    ref={coverInputRef}
                                    onChange={handleCoverChange}
                                    accept="image/*"
                                    className="hidden"
                                />
                            </div>

                            {/* Avatar Edit */}
                            <div className="relative self-center">
                                <img
                                    src={avatarPreview || editForm.avatar || `https://ui-avatars.com/api/?name=${editForm.fullName || profileUser?.username || ''}&background=random`}
                                    alt="Avatar"
                                    className="w-24 h-24 rounded-full object-cover border-4 border-surface"
                                />
                                <div 
                                    className="absolute inset-0 flex items-center justify-center bg-black/30 rounded-full cursor-pointer hover:bg-black/50 transition-colors"
                                    onClick={handleAvatarClick}
                                >
                                    <Camera className="w-6 h-6 text-white" />
                                </div>
                                <input
                                    type="file"
                                    ref={fileInputRef}
                                    onChange={handleAvatarChange}
                                    accept="image/*"
                                    className="hidden"
                                />
                            </div>

                            {/* Fields */}
                            <div className="flex flex-col gap-1">
                                <label className="text-xs font-bold text-muted uppercase">Name</label>
                                <input
                                    type="text"
                                    value={editForm.fullName}
                                    onChange={e => setEditForm({ ...editForm, fullName: e.target.value })}
                                    className="bg-secondary/50 border border-secondary rounded-lg p-3 text-text focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                                />
                            </div>

                            <div className="flex flex-col gap-1">
                                <label className="text-xs font-bold text-muted uppercase">Username</label>
                                <input
                                    type="text"
                                    value={profileUser?.username || ''}
                                    disabled
                                    className="bg-secondary/30 border border-secondary rounded-lg p-3 text-text/50 cursor-not-allowed"
                                />
                                <p className="text-xs text-muted mt-1">Username cannot be changed</p>
                            </div>

                            <div className="flex flex-col gap-1">
                                <label className="text-xs font-bold text-muted uppercase">Bio</label>
                                <textarea
                                    value={editForm.bio}
                                    onChange={e => setEditForm({ ...editForm, bio: e.target.value })}
                                    placeholder="Tell us about yourself..."
                                    className="bg-secondary/50 border border-secondary rounded-lg p-3 text-text focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary h-24 resize-none"
                                />
                            </div>

                            <div className="flex flex-col gap-1">
                                <label className="text-xs font-bold text-muted uppercase">Location</label>
                                <input
                                    type="text"
                                    value={editForm.location}
                                    onChange={e => setEditForm({ ...editForm, location: e.target.value })}
                                    placeholder="City, Country"
                                    className="bg-secondary/50 border border-secondary rounded-lg p-3 text-text focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                                />
                            </div>

                            <div className="flex flex-col gap-1">
                                <label className="text-xs font-bold text-muted uppercase">Website</label>
                                <input
                                    type="url"
                                    value={editForm.website}
                                    onChange={e => setEditForm({ ...editForm, website: e.target.value })}
                                    placeholder="https://example.com"
                                    className="bg-secondary/50 border border-secondary rounded-lg p-3 text-text focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                                />
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Banner */}
            <div 
                className="h-48 rounded-b-2xl mb-12 relative bg-gradient-to-r from-primary to-purple-500"
                style={{
                    backgroundImage: profileUser.coverImage 
                        ? `url(${profileUser.coverImage.startsWith('http') ? profileUser.coverImage : `${API_URL}${profileUser.coverImage}`})`
                        : undefined,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center'
                }}
            >
                {isOwner && (
                    <div 
                        className="absolute inset-0 flex items-center justify-center bg-black/0 hover:bg-black/30 transition-colors cursor-pointer rounded-b-2xl"
                        onClick={handleCoverClick}
                    >
                        <Camera className="w-6 h-6 text-white opacity-0 hover:opacity-100 transition-opacity" />
                    </div>
                )}
                <input
                    type="file"
                    ref={coverInputRef}
                    onChange={handleCoverChange}
                    accept="image/*"
                    className="hidden"
                />
                <div className="absolute -bottom-10 left-6 p-1 bg-surface rounded-full">
                    <img
                        src={profileUser.avatar || `https://ui-avatars.com/api/?name=${profileUser.fullName || profileUser.username}&background=random`}
                        alt={profileUser.fullName || profileUser.username}
                        className="w-24 h-24 rounded-full bg-secondary border-4 border-surface object-cover"
                    />
                </div>
                <div className="absolute bottom-4 right-4 flex gap-3">
                    {isOwner ? (
                        <button
                            onClick={() => setIsEditing(true)}
                            className="bg-surface/20 backdrop-blur-md text-white border border-white/20 px-4 py-1.5 rounded-full font-bold hover:bg-surface/30 transition-colors"
                        >
                            Edit Profile
                        </button>
                    ) : (
                        <>
                            <button
                                onClick={() => navigate(`/messages?userId=${profileUser.id}`)}
                                className="bg-surface/20 backdrop-blur-md text-white border border-white/20 p-2 rounded-full hover:bg-surface/30 transition-colors"
                                title="Nhắn tin"
                            >
                                <MessageCircle className="w-5 h-5" />
                            </button>
                            {isBlocked ? (
                                <button
                                    onClick={handleUnblock}
                                    className="px-6 py-1.5 rounded-full font-bold transition-all flex items-center gap-2 bg-transparent border border-white text-white hover:bg-white/10"
                                >
                                    <Unlock className="w-4 h-4" />
                                    Unblock
                                </button>
                            ) : (
                                <>
                                    <button
                                        onClick={handleFollow}
                                        className={`px-6 py-1.5 rounded-full font-bold transition-all flex items-center gap-2 ${isFollowing
                                                ? 'bg-transparent border border-white text-white hover:bg-white/10'
                                                : 'bg-white text-black hover:bg-gray-100'
                                            }`}
                                    >
                                        {isFollowing ? (
                                            <>
                                                <UserCheck className="w-4 h-4" />
                                                Following
                                            </>
                                        ) : (
                                            <>
                                                <UserPlus className="w-4 h-4" />
                                                Follow
                                            </>
                                        )}
                                    </button>
                                    {!isBlocked && (
                                        <button
                                            onClick={handleBlock}
                                            className="bg-surface/20 backdrop-blur-md text-white border border-white/20 px-4 py-1.5 rounded-full font-bold hover:bg-red-500/20 transition-colors flex items-center gap-2"
                                            title="Chặn người dùng"
                                        >
                                            <Ban className="w-4 h-4" />
                                        </button>
                                    )}
                                </>
                            )}
                        </>
                    )}
                </div>
            </div>

            {/* User Info */}
            <div className="px-6 mb-6">
                <h1 className="text-2xl font-bold text-text">{profileUser.fullName || profileUser.username}</h1>
                <p className="text-muted">@{profileUser.username}</p>

                {profileUser.bio && (
                    <p className="mt-3 text-text leading-relaxed whitespace-pre-wrap">
                        {profileUser.bio}
                    </p>
                )}

                <div className="flex flex-wrap gap-4 mt-4 text-sm text-muted">
                    {profileUser.location && (
                        <div className="flex items-center gap-1">
                            <MapPin className="w-4 h-4" />
                            <span>{profileUser.location}</span>
                        </div>
                    )}
                    {profileUser.website && (
                        <div className="flex items-center gap-1">
                            <LinkIcon className="w-4 h-4" />
                            <a 
                                href={profileUser.website.startsWith('http') ? profileUser.website : `https://${profileUser.website}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-primary hover:underline"
                            >
                                {profileUser.website.replace(/^https?:\/\//, '')}
                            </a>
                        </div>
                    )}
                    {profileUser.createdAt && (
                        <div className="flex items-center gap-1">
                            <Calendar className="w-4 h-4" />
                            <span>Tham gia {new Date(profileUser.createdAt).toLocaleDateString('vi-VN', { month: 'long', year: 'numeric' })}</span>
                        </div>
                    )}
                </div>

                <div className="flex gap-6 mt-4 pb-4 border-b border-secondary">
                    <button
                        onClick={handleShowFollowing}
                        className="hover:underline cursor-pointer"
                    >
                        <span className="font-bold text-text">{profileUser.following?.length || 0}</span> <span className="text-muted">Đang theo dõi</span>
                    </button>
                    <button
                        onClick={handleShowFollowers}
                        className="hover:underline cursor-pointer"
                    >
                        <span className="font-bold text-text">{profileUser.followers?.length || 0}</span> <span className="text-muted">Người theo dõi</span>
                    </button>
                </div>
            </div>

            {/* Tabs */}
            <div className="flex items-center justify-around border-b border-secondary mb-4 sticky top-16 bg-background/95 backdrop-blur z-10">
                <button 
                    onClick={() => setActiveTab('posts')}
                    className={`py-3 px-6 font-semibold border-b-2 transition-colors ${
                        activeTab === 'posts' 
                            ? 'border-primary text-text' 
                            : 'border-transparent text-muted hover:text-text'
                    }`}
                >
                    Posts
                </button>
                <button 
                    onClick={() => setActiveTab('media')}
                    className={`py-3 px-6 font-semibold border-b-2 transition-colors ${
                        activeTab === 'media' 
                            ? 'border-primary text-text' 
                            : 'border-transparent text-muted hover:text-text'
                    }`}
                >
                    Media
                </button>
                <button 
                    onClick={() => setActiveTab('likes')}
                    className={`py-3 px-6 font-semibold border-b-2 transition-colors ${
                        activeTab === 'likes' 
                            ? 'border-primary text-text' 
                            : 'border-transparent text-muted hover:text-text'
                    }`}
                >
                    Likes
                </button>
            </div>

            {/* Content based on active tab */}
            {activeTab === 'posts' && (
                <div className="flex flex-col gap-4">
                    {userPosts.length > 0 ? (
                        userPosts.map(post => <PostCard key={post.id} post={post} />)
                    ) : (
                        <div className="text-center py-10 text-muted">
                            Chưa có bài viết nào
                        </div>
                    )}
                </div>
            )}

            {activeTab === 'media' && (
                <div className="grid grid-cols-3 gap-1">
                    {userPosts.filter(post => post.imageUrl).length > 0 ? (
                        userPosts
                            .filter(post => post.imageUrl)
                            .map(post => (
                                <div 
                                    key={post.id}
                                    onClick={() => navigate(`/post/${post.id}`)}
                                    className="aspect-square bg-secondary cursor-pointer overflow-hidden group relative"
                                >
                                    <img
                                        src={post.imageUrl?.startsWith('http') ? post.imageUrl : `${API_URL}${post.imageUrl}`}
                                        alt="Post media"
                                        className="w-full h-full object-cover group-hover:opacity-80 transition-opacity"
                                    />
                                </div>
                            ))
                    ) : (
                        <div className="col-span-3 text-center py-10 text-muted">
                            Chưa có ảnh nào
                        </div>
                    )}
                </div>
            )}

            {activeTab === 'likes' && (
                <div className="flex flex-col gap-4">
                    {currentUser && profileUser.id === currentUser.id ? (
                        // Show posts liked by current user
                        posts.filter(post => 
                            post.likedBy?.some(u => {
                                const userId = typeof u === 'string' ? u : u.id;
                                return userId === currentUser.id;
                            })
                        ).length > 0 ? (
                            posts
                                .filter(post => 
                                    post.likedBy?.some(u => {
                                        const userId = typeof u === 'string' ? u : u.id;
                                        return userId === currentUser.id;
                                    })
                                )
                                .map(post => <PostCard key={post.id} post={post} />)
                        ) : (
                            <div className="text-center py-10 text-muted">
                                Chưa có bài viết nào được thích
                            </div>
                        )
                    ) : (
                        // For other users, show posts they liked (if we have that data)
                        <div className="text-center py-10 text-muted">
                            Chưa có thông tin
                        </div>
                    )}
                </div>
            )}

            {/* Following Modal */}
            {showFollowingModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
                    <div className="bg-surface w-full max-w-md rounded-2xl border border-secondary shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
                        <div className="flex items-center justify-between p-4 border-b border-secondary">
                            <h2 className="font-bold text-lg text-text">Đang theo dõi</h2>
                            <button
                                onClick={() => setShowFollowingModal(false)}
                                className="p-1 hover:bg-secondary rounded-full"
                            >
                                <X className="w-5 h-5 text-text" />
                            </button>
                        </div>
                        <div className="max-h-[60vh] overflow-y-auto">
                            {loadingList ? (
                                <div className="flex justify-center py-10">
                                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                                </div>
                            ) : followingList.length > 0 ? (
                                <div className="flex flex-col">
                                    {followingList.map((user) => (
                                        <div
                                            key={user.id}
                                            onClick={() => {
                                                navigate(`/profile/${user.id}`);
                                                setShowFollowingModal(false);
                                            }}
                                            className="flex items-center gap-3 p-4 hover:bg-secondary/50 cursor-pointer transition-colors border-b border-secondary/50"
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
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-center py-10 text-muted">
                                    Chưa theo dõi ai
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Followers Modal */}
            {showFollowersModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
                    <div className="bg-surface w-full max-w-md rounded-2xl border border-secondary shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
                        <div className="flex items-center justify-between p-4 border-b border-secondary">
                            <h2 className="font-bold text-lg text-text">Người theo dõi</h2>
                            <button
                                onClick={() => setShowFollowersModal(false)}
                                className="p-1 hover:bg-secondary rounded-full"
                            >
                                <X className="w-5 h-5 text-text" />
                            </button>
                        </div>
                        <div className="max-h-[60vh] overflow-y-auto">
                            {loadingList ? (
                                <div className="flex justify-center py-10">
                                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                                </div>
                            ) : followersList.length > 0 ? (
                                <div className="flex flex-col">
                                    {followersList.map((user) => (
                                        <div
                                            key={user.id}
                                            onClick={() => {
                                                navigate(`/profile/${user.id}`);
                                                setShowFollowersModal(false);
                                            }}
                                            className="flex items-center gap-3 p-4 hover:bg-secondary/50 cursor-pointer transition-colors border-b border-secondary/50"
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
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-center py-10 text-muted">
                                    Chưa có người theo dõi
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Block Confirmation Modal */}
            {showBlockModal && profileUser && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
                    <div className="bg-surface w-full max-w-md rounded-2xl border border-secondary shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
                        <div className="p-6">
                            <div className="flex items-center gap-4 mb-4">
                                <div className="w-12 h-12 rounded-full bg-red-500/20 flex items-center justify-center">
                                    <Ban className="w-6 h-6 text-red-500" />
                                </div>
                                <div>
                                    <h2 className="font-bold text-lg text-text">Chặn người dùng</h2>
                                    <p className="text-sm text-muted">Bạn có chắc chắn muốn chặn người này?</p>
                                </div>
                            </div>
                            
                            <div className="bg-secondary/50 rounded-lg p-4 mb-4">
                                <div className="flex items-center gap-3">
                                    <img
                                        src={profileUser.avatar || `https://ui-avatars.com/api/?name=${profileUser.fullName || profileUser.username}&background=random`}
                                        alt={profileUser.fullName || profileUser.username}
                                        className="w-10 h-10 rounded-full bg-secondary object-cover"
                                    />
                                    <div>
                                        <p className="font-semibold text-text">{profileUser.fullName || profileUser.username}</p>
                                        <p className="text-sm text-muted">@{profileUser.username}</p>
                                    </div>
                                </div>
                            </div>

                            <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg p-3 mb-4">
                                <p className="text-sm text-yellow-600 dark:text-yellow-400">
                                    <strong>Lưu ý:</strong> Bạn sẽ không thể xem bài viết, bình luận hoặc tương tác với người dùng này. Họ cũng sẽ không thể tìm thấy hoặc xem hồ sơ của bạn.
                                </p>
                            </div>

                            <div className="flex gap-3">
                                <button
                                    onClick={() => setShowBlockModal(false)}
                                    disabled={isBlocking}
                                    className="flex-1 px-4 py-2 rounded-lg font-medium bg-secondary text-text hover:bg-secondary/80 transition-colors disabled:opacity-50"
                                >
                                    Hủy
                                </button>
                                <button
                                    onClick={confirmBlock}
                                    disabled={isBlocking}
                                    className="flex-1 px-4 py-2 rounded-lg font-medium bg-red-500 text-white hover:bg-red-600 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                                >
                                    {isBlocking ? (
                                        <>
                                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                            Đang chặn...
                                        </>
                                    ) : (
                                        <>
                                            <Ban className="w-4 h-4" />
                                            Chặn
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ProfilePage;
