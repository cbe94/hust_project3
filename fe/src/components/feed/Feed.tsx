import CreatePost from './CreatePost';
import PostCard from './PostCard';
import { useStore } from '../../context/StoreContext';

const Feed: React.FC = () => {
    const { posts, postsLoading, currentUser } = useStore();

    return (
        <div className="pb-20">
            <h2 className="text-xl font-bold mb-4 px-2 hidden sm:block text-text">Home</h2>

            {/* Show CreatePost box if user is logged in, regardless of posts loading state */}
            <CreatePost />

            <div className="flex flex-col gap-4">
                {postsLoading ? (
                    <div className="flex justify-center py-10">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                    </div>
                ) : (
                    <>
                        {posts.map((post) => (
                            <PostCard key={post.id} post={post} />
                        ))}
                        {posts.length === 0 && (
                            <div className="text-center py-10 text-muted">
                                No posts yet. Start the conversation!
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
};

export default Feed;
