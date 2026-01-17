import { Home, Compass, Bell, Mail, Bookmark, User, Settings, LogOut } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import clsx from 'clsx';
import { useAuth } from '../../context/AuthContext';

const Sidebar: React.FC = () => {
    const { user, logout } = useAuth();


    const navItems = [
        { icon: Home, label: 'Home', to: '/' },
        { icon: Compass, label: 'Explore', to: '/explore' },
        { icon: Bell, label: 'Notifications', to: '/notifications' },
        { icon: Mail, label: 'Messages', to: '/messages' },
        { icon: Bookmark, label: 'Bookmarks', to: '/bookmarks' },
        { icon: User, label: 'Profile', to: '/profile' },
        { icon: Settings, label: 'Settings', to: '/settings' },
    ];

    if (!user) return null;

    return (
        <aside className="sticky top-20 flex flex-col gap-2 h-[calc(100vh-5rem)]">
            {/* Navigation */}
            <nav className="flex flex-col gap-1">
                {navItems.map((item) => (
                    <NavLink
                        key={item.label}
                        to={item.to}
                        className={({ isActive }) => clsx(
                            "flex items-center gap-4 px-4 py-3 rounded-xl transition-all duration-200 group",
                            isActive ? "bg-primary text-white shadow-lg shadow-primary/20" : "text-muted hover:bg-secondary hover:text-text"
                        )}
                    >
                        <item.icon className="w-6 h-6" />
                        <span className="font-medium text-[15px]">{item.label}</span>
                    </NavLink>
                ))}
            </nav>

            <div className="h-px bg-secondary my-4 mx-4" />

            {/* Logout */}
            <button
                onClick={logout}
                className="flex items-center gap-4 px-4 py-3 rounded-xl text-muted hover:bg-red-500/10 hover:text-red-500 transition-all duration-200 w-full text-left"
            >
                <LogOut className="w-6 h-6" />
                <span className="font-medium text-[15px]">Logout</span>
            </button>

            {/* Profile Mini Card */}
            <div className="mt-auto pb-6 px-1">
                <div className="p-3 bg-secondary/30 rounded-2xl flex items-center gap-3 hover:bg-secondary/50 transition-colors cursor-pointer border border-transparent hover:border-secondary">
                    <img
                        src={user.avatar || `https://ui-avatars.com/api/?name=${user.fullName || user.username}&background=random`}
                        alt={user.fullName || user.username}
                        className="w-10 h-10 rounded-full object-cover bg-secondary"
                    />
                    <div className="flex-1 overflow-hidden hidden lg:block">
                        <h4 className="font-semibold text-sm truncate">{user.fullName || user.username}</h4>
                        <p className="text-xs text-muted truncate">@{user.username}</p>
                    </div>
                </div>
            </div>
        </aside>
    );
};

export default Sidebar;

