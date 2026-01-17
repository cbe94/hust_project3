import React from 'react';
import { useTheme } from '../context/ThemeContext';
import { Sun, Moon, Bell, Lock, HelpCircle, LogOut } from 'lucide-react';

const SettingsPage: React.FC = () => {
    const { theme, toggleTheme } = useTheme();

    return (
        <div className="pb-20">
            <h2 className="text-xl font-bold mb-6 px-2 text-text">Settings</h2>

            <div className="bg-surface rounded-xl border border-secondary overflow-hidden">
                {/* Theme Toggle */}
                <div
                    onClick={toggleTheme}
                    className="p-4 flex items-center justify-between cursor-pointer hover:bg-secondary transition-colors border-b border-secondary"
                >
                    <div className="flex items-center gap-3">
                        {theme === 'dark' ? <Moon className="w-5 h-5 text-purple-500" /> : <Sun className="w-5 h-5 text-orange-500" />}
                        <span className="font-medium text-text">Appearance</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="text-sm text-muted capitalize">{theme} mode</span>
                        <div className={`w-10 h-6 rounded-full p-1 transition-colors ${theme === 'dark' ? 'bg-primary' : 'bg-gray-300'}`}>
                            <div className={`w-4 h-4 rounded-full bg-white shadow-sm transition-transform ${theme === 'dark' ? 'translate-x-4' : 'translate-x-0'}`} />
                        </div>
                    </div>
                </div>

                {/* Notifications */}
                <div className="p-4 flex items-center gap-3 hover:bg-secondary transition-colors cursor-pointer border-b border-secondary">
                    <Bell className="w-5 h-5 text-blue-500" />
                    <span className="font-medium text-text">Notifications</span>
                </div>

                {/* Privacy */}
                <div className="p-4 flex items-center gap-3 hover:bg-secondary transition-colors cursor-pointer border-b border-secondary">
                    <Lock className="w-5 h-5 text-green-500" />
                    <span className="font-medium text-text">Privacy & Security</span>
                </div>

                {/* Help */}
                <div className="p-4 flex items-center gap-3 hover:bg-secondary transition-colors cursor-pointer border-b border-secondary">
                    <HelpCircle className="w-5 h-5 text-yellow-500" />
                    <span className="font-medium text-text">Help Center</span>
                </div>

                {/* Logout */}
                <div className="p-4 flex items-center gap-3 hover:bg-red-500/10 cursor-pointer transition-colors text-red-500">
                    <LogOut className="w-5 h-5" />
                    <span className="font-medium">Log out</span>
                </div>
            </div>

            <div className="text-center text-xs text-muted mt-8">
                Version 1.0.0 • Built with React & Tailwind
            </div>
        </div>
    );
};

export default SettingsPage;
