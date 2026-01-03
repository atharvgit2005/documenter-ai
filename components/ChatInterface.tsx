"use client";

import { useState, useRef, useEffect, useMemo } from "react";
import { Send, UploadCloud, Terminal as TerminalIcon, FileEdit, Check, X, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import ReactMarkdown from 'react-markdown';
import { DiffViewer } from "@/components/DiffViewer";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Mermaid } from "@/components/Mermaid";

interface DocFile {
    name: string;
    path: string;
    content?: string;
}

interface DocToolCall {
    name: string;
    args: {
        filePath: string;
        content?: string;
    };
}

interface Message {
    role: 'user' | 'model';
    content?: string;
    toolCall?: DocToolCall;
}

interface ChatInterfaceProps {
    messages: Message[];
    files: DocFile[]; // Added files prop to access original content
    onSendMessage: (content: string) => void;
    onApproveTool: (toolCall: DocToolCall) => void;
    onRejectTool: (toolCall: DocToolCall) => void;
    onSyncToGithub: () => void;
    isSending: boolean;
    onSettingsClick?: () => void;
    isRemoteMode?: boolean;
}

export function ChatInterface({ messages, files, onSendMessage, onApproveTool, onRejectTool, onSyncToGithub, isSending, onSettingsClick, isRemoteMode }: ChatInterfaceProps) {
    const [input, setInput] = useState("");
    const scrollRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollIntoView({ behavior: 'smooth' });
        }
    }, [messages]);

    const [gitStatus, setGitStatus] = useState<{ isSynced: boolean; hasPendingChanges: boolean } | null>(null);

    const checkGitStatus = async () => {
        try {
            const res = await fetch('/api/git-status');
            const data = await res.json();
            if (res.ok) setGitStatus(data);
        } catch (e: any) {
            console.error("Failed to check git status:", e.message || e);
        }
    };

    useEffect(() => {
        checkGitStatus();
        const interval = setInterval(checkGitStatus, 15000); // Poll every 15s
        return () => clearInterval(interval);
    }, [messages]); // Also refresh when messages change (implying updates)

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!input.trim() || isSending) return;
        onSendMessage(input);
        setInput("");
    };

    const getOriginalContent = (filePath: string) => {
        const file = files.find(f => f.path === filePath || `docs/${f.name}` === filePath);
        return file?.content || "";
    };

    return (
        <div className="flex flex-col h-full bg-background">
            {/* Header */}
            <div className="border-b p-4 flex items-center justify-between bg-background/95 backdrop-blur z-10 sticky top-0">
                <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2">
                        <Avatar className="h-8 w-8 ring-2 ring-primary/20">
                            <AvatarFallback className="bg-primary text-primary-foreground font-bold">AI</AvatarFallback>
                        </Avatar>
                        <div>
                            <h3 className="font-semibold text-sm text-foreground">Gemini 3 Pro</h3>
                            <p className="text-xs text-muted-foreground">Analyst Mode</p>
                        </div>
                    </div>
                    {gitStatus && (
                        <div className={`text-xs px-2 py-0.5 rounded-full border flex items-center gap-1 ${gitStatus.hasPendingChanges
                            ? "bg-yellow-500/10 text-yellow-500 border-yellow-500/20"
                            : gitStatus.isSynced
                                ? "bg-green-500/10 text-green-500 border-green-500/20"
                                : "bg-blue-500/10 text-blue-500 border-blue-500/20"
                            }`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${gitStatus.hasPendingChanges ? "bg-yellow-500" : gitStatus.isSynced ? "bg-green-500" : "bg-blue-500"
                                }`} />
                            {gitStatus.hasPendingChanges ? "Unsynced Changes" : gitStatus.isSynced ? "Synced" : "Behind Remote"}
                        </div>
                    )}
                </div>
                <div className="flex items-center gap-2">
                    <ThemeToggle />
                    <Button variant="ghost" size="icon" onClick={onSettingsClick} className="text-muted-foreground hover:text-foreground">
                        <Settings className="w-5 h-5" />
                    </Button>
                    {isRemoteMode ? (
                        <div className="flex items-center gap-2 px-3 py-1.5 bg-green-500/10 text-green-500 rounded-md border border-green-500/20 text-xs font-medium">
                            <UploadCloud className="w-4 h-4" />
                            Auto-Sync Active
                        </div>
                    ) : (
                        <Button variant="outline" size="sm" className="gap-2 border-primary/20 hover:bg-primary/10 hover:text-primary transition-all" onClick={onSyncToGithub}>
                            <UploadCloud className="w-4 h-4" />
                            Sync to GitHub
                        </Button>
                    )}
                </div>
            </div>

            {/* Messages */}
            <div className="flex-1 min-h-0 overflow-hidden">
                <ScrollArea className="h-full p-4">
                    <div className="space-y-6 max-w-4xl mx-auto pb-4">
                        {messages.length === 0 && (
                            <div className="text-center text-muted-foreground mt-20 flex flex-col items-center gap-2">
                                <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                                    <FileEdit className="w-8 h-8 text-primary" />
                                </div>
                                <h2 className="text-xl font-semibold text-foreground">Documenter v2.0</h2>
                                <p className="max-w-sm">
                                    Ready to analyze your documentation. Ask me to review, draft, or update specific files.
                                </p>
                            </div>
                        )}
                        {messages.map((m, i) => (
                            <div key={i} className={`flex gap-4 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                {m.role === 'model' && (
                                    <Avatar className="h-8 w-8 mt-1 ring-1 ring-border">
                                        <AvatarFallback className="bg-muted text-muted-foreground">AI</AvatarFallback>
                                    </Avatar>
                                )}

                                {/* Text Content */}
                                {m.content && (
                                    <div className={`rounded-2xl px-5 py-3 max-w-[85%] shadow-sm ${m.role === 'user'
                                        ? 'bg-primary text-primary-foreground rounded-tr-sm'
                                        : 'bg-muted/50 rounded-tl-sm border border-border/50'
                                        }`}>
                                        <div className={`text-sm prose dark:prose-invert max-w-none break-words ${m.role === 'user' ? 'text-primary-foreground' : ''}`}>
                                            <ReactMarkdown
                                                components={{
                                                    code: ({ node, inline, className, children, ...props }: any) => {
                                                        const match = /language-(\w+)/.exec(className || "");
                                                        const isMermaid = match && match[1] === "mermaid";

                                                        if (!inline && isMermaid) {
                                                            return <Mermaid chart={String(children).replace(/\n$/, "")} />;
                                                        }

                                                        return (
                                                            <code className={className} {...props}>
                                                                {children}
                                                            </code>
                                                        );
                                                    }
                                                }}
                                            >
                                                {m.content}
                                            </ReactMarkdown>
                                        </div>
                                    </div>
                                )}

                                {/* Tool Call (Diff View) */}
                                {m.toolCall && (
                                    <div className="w-full max-w-3xl pt-2">
                                        <Card className={`border shadow-lg ${m.toolCall.name === 'delete_file' ? 'border-destructive/50 shadow-destructive/5' : 'border-primary/50 shadow-primary/5'}`}>
                                            <CardHeader className="bg-muted/30 py-3 border-b border-border flex flex-row items-center justify-between">
                                                <CardTitle className="text-sm font-medium flex items-center gap-2">
                                                    {m.toolCall.name === 'delete_file' ? (
                                                        <>
                                                            <FileEdit className="w-4 h-4 text-destructive" />
                                                            <span className="text-destructive">Proposed Deletion:</span>
                                                            <code className="bg-background px-1 py-0.5 rounded text-xs">{m.toolCall.args.filePath}</code>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <FileEdit className="w-4 h-4 text-primary" />
                                                            Proposed Update: <code className="bg-background px-1 py-0.5 rounded text-xs">{m.toolCall.args.filePath}</code>
                                                        </>
                                                    )}
                                                </CardTitle>
                                            </CardHeader>
                                            <CardContent className="p-0">
                                                {m.toolCall.name === 'delete_file' ? (
                                                    <div className="p-6 text-center">
                                                        <p className="text-muted-foreground mb-2">Are you sure you want to delete this file?</p>
                                                        <p className="font-mono text-sm bg-muted inline-block px-2 py-1 rounded">{m.toolCall.args.filePath}</p>
                                                        <p className="text-xs text-destructive mt-4 font-semibold">⚠️ This action cannot be undone.</p>
                                                    </div>
                                                ) : (
                                                    <div className="max-h-[400px] overflow-y-auto">
                                                        <DiffViewer
                                                            oldCode={getOriginalContent(m.toolCall.args.filePath)}
                                                            newCode={m.toolCall.args.content || ""}
                                                            fileName={m.toolCall.args.filePath}
                                                        />
                                                    </div>
                                                )}
                                            </CardContent>
                                            <CardFooter className="flex justify-end gap-3 p-3 bg-muted/30 border-t border-border">
                                                <Button size="sm" variant="ghost" onClick={() => onRejectTool(m.toolCall!)} className="h-8 text-muted-foreground hover:text-foreground">
                                                    <X className="w-4 h-4 mr-1" /> Reject
                                                </Button>
                                                <Button
                                                    size="sm"
                                                    onClick={() => onApproveTool(m.toolCall!)}
                                                    className={`h-8 text-white ${m.toolCall.name === 'delete_file' ? 'bg-destructive hover:bg-destructive/90' : 'bg-green-600 hover:bg-green-700'}`}
                                                >
                                                    <Check className="w-4 h-4 mr-1" /> {m.toolCall.name === 'delete_file' ? 'Confirm Delete' : 'Approve & Save'}
                                                </Button>
                                            </CardFooter>
                                        </Card>
                                    </div>
                                )}

                                {m.role === 'user' && (
                                    <Avatar className="h-8 w-8 mt-1 ring-1 ring-primary">
                                        <AvatarFallback className="bg-background text-primary">Me</AvatarFallback>
                                    </Avatar>
                                )}
                            </div>
                        ))}
                        {isSending && (
                            <div className="flex gap-4">
                                <Avatar className="h-8 w-8 mt-1">
                                    <AvatarFallback>AI</AvatarFallback>
                                </Avatar>
                                <div className="bg-muted/50 rounded-2xl rounded-tl-sm px-4 py-3 border border-border/50">
                                    <div className="flex gap-1 items-center h-5">
                                        <div className="w-1.5 h-1.5 bg-foreground/50 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                                        <div className="w-1.5 h-1.5 bg-foreground/50 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                                        <div className="w-1.5 h-1.5 bg-foreground/50 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                                    </div>
                                </div>
                            </div>
                        )}
                        <div ref={scrollRef} className="h-1" />
                    </div>
                </ScrollArea>
            </div>

            {/* Input */}
            <div className="p-4 border-t bg-background/50 backdrop-blur z-20">
                <div className="max-w-4xl mx-auto">
                    <form onSubmit={handleSubmit} className="flex gap-2 relative">
                        <Input
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder="Ask specific questions or request changes..."
                            className="flex-1 pr-12 h-12 bg-muted/20 border-border focus-visible:ring-primary/50"
                        />
                        <Button type="submit" disabled={isSending} className="absolute right-1 top-1 h-10 w-10 p-0 rounded-md">
                            <Send className="w-4 h-4" />
                            <span className="sr-only">Send</span>
                        </Button>
                    </form>
                </div>
            </div>
        </div>
    );
}
