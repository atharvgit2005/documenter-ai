
"use client";

import { useEffect, useState } from 'react';
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Github, Search, Lock, Book } from "lucide-react";

interface Repo {
    id: number;
    name: string;
    full_name: string;
    private: boolean;
    updated_at: string;
}

interface RepoPickerProps {
    onSelect: (repoFullName: string) => void;
    currentRepo?: string;
}

export function RepoPicker({ onSelect, currentRepo }: RepoPickerProps) {
    const { user } = useAuth();
    const [open, setOpen] = useState(false);
    const [repos, setRepos] = useState<Repo[]>([]);
    const [loading, setLoading] = useState(false);
    const [search, setSearch] = useState("");

    const fetchRepos = async () => {
        setLoading(true);
        try {
            // Get token from config (Client-side token flow)
            const stored = localStorage.getItem("documenter_config");
            const config = stored ? JSON.parse(stored) : null;
            const token = config?.githubToken;

            const headers: HeadersInit = {};
            if (token) {
                headers['x-github-token'] = token;
            }

            const res = await fetch('/api/github/repos', {
                headers
            });

            if (!res.ok) {
                if (res.status === 401) {
                    console.error("RepoPicker: Unauthorized. Token invalid.");
                }
                return;
            }

            const data = await res.json();
            if (data.repos) {
                setRepos(data.repos);
            }
        } catch (e) {
            console.error(e);
            // Optionally add error state to show in UI
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (open && repos.length === 0) {
            fetchRepos();
        }
    }, [open]);

    const filtered = repos.filter(r => r.full_name.toLowerCase().includes(search.toLowerCase()));

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="outline" className="w-full justify-start gap-2">
                    <Github className="w-4 h-4" />
                    {currentRepo || "Select Repository"}
                </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md h-[500px] flex flex-col">
                <DialogHeader>
                    <DialogTitle>Select Repository</DialogTitle>
                    <DialogDescription>
                        Scanning repositories for {user?.username}
                    </DialogDescription>
                </DialogHeader>

                <div className="relative">
                    <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder="Search repos..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="pl-8"
                    />
                </div>

                <div className="flex-1 overflow-y-auto mt-2 min-h-0 px-1">
                    <div className="flex flex-col gap-1">
                        {loading && <div className="text-center p-4 text-sm text-muted-foreground">Loading repositories...</div>}

                        {!loading && filtered.length === 0 && (
                            <div className="text-center p-4 text-sm text-muted-foreground">No repositories found.</div>
                        )}

                        {filtered.map(repo => (
                            <button
                                key={repo.id}
                                onClick={() => {
                                    onSelect(repo.full_name);
                                    setOpen(false);
                                }}
                                title={repo.full_name}
                                className={`flex items-center justify-between p-3 rounded-md hover:bg-accent hover:text-accent-foreground text-sm text-left transition-colors w-full ${currentRepo === repo.full_name ? 'bg-accent/50 font-medium' : ''}`}
                            >
                                <div className="flex items-center gap-3 overflow-hidden flex-1 min-w-0">
                                    {repo.private ? <Lock className="w-4 h-4 text-amber-500 shrink-0" /> : <Book className="w-4 h-4 text-muted-foreground shrink-0" />}
                                    <span className="truncate font-medium">{repo.name}</span>
                                </div>
                                <span className="text-xs text-muted-foreground shrink-0 pl-3">
                                    {new Date(repo.updated_at).toLocaleDateString()}
                                </span>
                            </button>
                        ))}
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}
