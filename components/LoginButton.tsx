
"use client";

import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Github, LogOut } from "lucide-react";

export function LoginButton() {
    const { login, logout, loading, user } = useAuth();

    if (loading) return <div className="h-9 w-full bg-muted animate-pulse rounded-md" />;

    if (user) {
        return (
            <div className="flex items-center gap-2 w-full p-2 bg-muted/50 rounded-md border">
                <Avatar className="h-8 w-8">
                    <AvatarImage src={user.avatarUrl} />
                    <AvatarFallback>{user.username.slice(0, 2).toUpperCase()}</AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{user.name}</p>
                    <p className="text-xs text-muted-foreground truncate">@{user.username}</p>
                </div>
                <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground" onClick={logout} title="Sign Out">
                    <LogOut className="w-4 h-4" />
                </Button>
            </div>
        );
    }

    return (
        <Button onClick={login} className="w-full gap-2" variant="outline">
            <Github className="w-4 h-4" />
            Login with GitHub
        </Button>
    );
}
