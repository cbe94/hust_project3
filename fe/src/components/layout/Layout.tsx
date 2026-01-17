import React from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Navbar from './Navbar';
import Sidebar from './Sidebar';
import RightPanel from './RightPanel';
import ChatWidget from '../chat/ChatWidget';

const Layout: React.FC = () => {
    const location = useLocation();
    const isMessagesPage = location.pathname === '/messages';

    return (
        <div className="min-h-screen bg-background text-text">
            <Navbar />
            {isMessagesPage ? (
                // Full width layout for Messages page
                <div className="pt-4 px-4 sm:px-6 lg:px-8">
                    <main className="w-full">
                        <Outlet />
                    </main>
                </div>
            ) : (
                // Standard grid layout for other pages
                <div className="max-w-7xl mx-auto pt-4 px-4 sm:px-6 lg:px-8">
                    <div className="grid grid-cols-12 gap-6">
                        {/* Left Sidebar - Hidden on mobile, visible on lg screens and up */}
                        <div className="hidden lg:block lg:col-span-3">
                            <Sidebar />
                        </div>

                        {/* Main Content */}
                        <main className="col-span-12 lg:col-span-6 xl:col-span-6">
                            <Outlet />
                        </main>

                        {/* Right Sidebar - Hidden on smaller screens */}
                        <div className="hidden xl:block xl:col-span-3">
                            <RightPanel />
                        </div>
                    </div>
                </div>
            )}
            {/* Chat Widget - Show on all pages except messages page */}
            {!isMessagesPage && <ChatWidget />}
        </div>
    );
};

export default Layout;
