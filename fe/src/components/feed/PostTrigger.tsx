import React, { useState } from 'react';
import { Video, Image as ImageIcon, Smile } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import CreatePostModal from './CreatePostModal';

const PostTrigger: React.FC = () => {
    const { user } = useAuth();
    const [isModalOpen, setIsModalOpen] = useState(false);

    if (!user) return null;

    return (
        <>
            <div className="bg-surface rounded-xl border border-secondary p-4 mb-6 shadow-sm">
                <div className="flex gap-3 items-center">
                    <img
                        src={user.avatar || `https://ui-avatars.com/api/?name=${user.fullName || user.username}&background=random`}
                        alt={user.fullName || user.username}
                        className="w-10 h-10 rounded-full bg-secondary object-cover"
                    />
                    <button
                        onClick={() => setIsModalOpen(true)}
                        className="flex-1 bg-secondary/50 hover:bg-secondary rounded-full px-4 py-2.5 text-left text-muted transition-colors cursor-pointer"
                    >
                        What's on your mind, {user.fullName || user.username}?
                    </button>
                </div>

                <div className="h-px bg-secondary my-3" />

                <div className="flex items-center justify-between px-2">
                    <button
                        onClick={() => setIsModalOpen(true)}
                        className="flex items-center gap-2 p-2 hover:bg-secondary rounded-lg transition-colors group flex-1 justify-center"
                    >
                        <Video className="w-5 h-5 text-red-500" />
                        <span className="text-sm font-medium text-muted group-hover:text-text">Live video</span>
                    </button>
                    <button
                        onClick={() => setIsModalOpen(true)}
                        className="flex items-center gap-2 p-2 hover:bg-secondary rounded-lg transition-colors group flex-1 justify-center"
                    >
                        <ImageIcon className="w-5 h-5 text-green-500" />
                        <span className="text-sm font-medium text-muted group-hover:text-text">Photo/video</span>
                    </button>
                    <button
                        onClick={() => setIsModalOpen(true)}
                        className="flex items-center gap-2 p-2 hover:bg-secondary rounded-lg transition-colors group flex-1 justify-center hidden sm:flex"
                    >
                        <Smile className="w-5 h-5 text-yellow-500" />
                        <span className="text-sm font-medium text-muted group-hover:text-text">Feeling/activity</span>
                    </button>
                </div>
            </div>

            <CreatePostModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
        </>
    );
};

export default PostTrigger;
