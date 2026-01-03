
"use client";

import React, { createContext, useContext, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

interface User {
    id: string;
    username: string;
    name: string;
    email: string;
    avatarUrl: string;
}

interface AuthContextType {
    user: User | null;
    loading: boolean;
    login: () => void;
    logout: () => void;
    checkAuth: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);
    const router = useRouter();

    const login = () => {
        // Full page redirect to OAuth endpoint
        window.location.href = '/api/auth/github';
    };

    const checkAuth = async () => {
        try {
            setLoading(true);

            // 1. Try Cookie Session first (Legacy/Secure way)
            const res = await fetch('/api/auth/me');
            if (res.ok) {
                const data = await res.json();
                if (data.authenticated) {
                    setUser(data.user);
                    setLoading(false);
                    return;
                }
            }

            // 2. Try LocalStorage Token (New Approach)
            const stored = localStorage.getItem("documenter_config");
            if (stored) {
                const config = JSON.parse(stored);
                if (config.githubToken) {
                    // Fetch user from GitHub directly
                    const ghRes = await fetch('https://api.github.com/user', {
                        headers: {
                            'Authorization': `Bearer ${config.githubToken}`
                        }
                    });
                    if (ghRes.ok) {
                        const ghUser = await ghRes.json();
                        setUser({
                            id: ghUser.id.toString(),
                            username: ghUser.login,
                            name: ghUser.name || ghUser.login,
                            email: ghUser.email || '',
                            avatarUrl: ghUser.avatar_url
                        });
                        setLoading(false);
                        return;
                    }
                }
            }

            setUser(null);
        } catch (e) {
            setUser(null);
        } finally {
            setLoading(false);
        }
    };

    const logout = async () => {
        try {
            await fetch('/api/auth/logout', { method: 'POST' });
            // Clear local config as well for the new flow
            const stored = localStorage.getItem("documenter_config");
            if (stored) {
                const config = JSON.parse(stored);
                // Keep Gemini key, clear GitHub
                const newConfig = { ...config, githubToken: '', githubRepo: '' };
                localStorage.setItem("documenter_config", JSON.stringify(newConfig));
                // Force reload to update page state
                window.location.reload();
            }
            setUser(null);
            router.push('/');
        } catch (e) {
            console.error("Logout failed", e);
        }
    };

    useEffect(() => {
        checkAuth();
    }, []);

    return (
        <AuthContext.Provider value={{ user, loading, login, logout, checkAuth }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}
