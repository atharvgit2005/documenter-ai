"use client";

import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { X, FileText, Pencil, Save, Trash2 } from "lucide-react";
import ReactMarkdown from 'react-markdown';
import { Textarea } from "@/components/ui/textarea";  // Assuming this exists or I'll use native if it errors, but better to check or just use standard textarea class
import { Badge } from "@/components/ui/badge";
import { useEffect, useState } from "react";
import { Mermaid } from "@/components/Mermaid";

interface FileViewerProps {
    file: {
        name: string;
        path: string;
        content?: string;
    };
    onClose: () => void;
    onDelete?: (path: string) => void;
    onSave?: (path: string, newContent: string) => void;
}

export function FileViewer({ file, onClose, onDelete, onSave }: FileViewerProps) {
    const [isDeleting, setIsDeleting] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [editContent, setEditContent] = useState(file.content || "");
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        setEditContent(file.content || "");
        setIsEditing(false);
    }, [file]);

    const handleDelete = async () => {
        if (!onDelete) return;
        if (!confirm(`Are you sure you want to delete ${file.name}?`)) return;
        setIsDeleting(true);
        await onDelete(file.path);
        setIsDeleting(false);
    }

    const handleSave = async () => {
        if (!onSave) return;
        setIsSaving(true);
        try {
            await onSave(file.path, editContent);
            setIsEditing(false);
        } catch (e) {
            console.error(e);
        } finally {
            setIsSaving(false);
        }
    }

    return (
        <div className="flex flex-col h-full bg-background relative z-10">
            {/* Header */}
            <div className="border-b p-4 flex items-center justify-between bg-muted/20 backdrop-blur sticky top-0">
                <div className="flex items-center gap-3">
                    <div className="p-2 bg-primary/10 rounded-md">
                        <FileText className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                        <h3 className="font-semibold text-sm flex items-center gap-2">
                            {file.path}
                            {isEditing ? (
                                <Badge variant="default" className="text-[10px] h-5 bg-yellow-500/10 text-yellow-500 hover:bg-yellow-500/20 border-yellow-500/20">Editing</Badge>
                            ) : (
                                <Badge variant="outline" className="text-[10px] h-5 border-primary/20 text-primary">Read Only</Badge>
                            )}
                        </h3>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    {onSave && !isEditing && (
                        <Button variant="ghost" size="sm" onClick={() => setIsEditing(true)} className="gap-2 h-8">
                            <Pencil className="w-4 h-4" /> Edit
                        </Button>
                    )}
                    {isEditing && (
                        <>
                            <Button variant="ghost" size="sm" onClick={() => { setIsEditing(false); setEditContent(file.content || "") }} className="h-8">
                                Cancel
                            </Button>
                            <Button size="sm" onClick={handleSave} disabled={isSaving} className="gap-2 h-8">
                                <Save className="w-4 h-4" /> {isSaving ? 'Saving...' : 'Save'}
                            </Button>
                        </>
                    )}
                    <div className="w-px h-4 bg-border mx-1" />
                    {onDelete && !isEditing && (
                        <Button variant="ghost" size="icon" disabled={isDeleting} onClick={handleDelete} className="h-8 w-8 hover:bg-destructive/10 hover:text-destructive text-muted-foreground mr-1">
                            <Trash2 className="w-4 h-4" />
                        </Button>
                    )}
                    <Button variant="ghost" size="icon" onClick={onClose} className="h-8 w-8 hover:bg-destructive/10 hover:text-destructive">
                        <X className="w-4 h-4" />
                    </Button>
                </div>
            </div>

            {/* Content */}
            <div className="flex-1 min-h-0 overflow-hidden">
                <ScrollArea className="h-full p-8">
                    <div className="max-w-4xl mx-auto h-full">
                        {isEditing ? (
                            <Textarea
                                value={editContent}
                                onChange={(e) => setEditContent(e.target.value)}
                                className="min-h-[80vh] font-mono text-sm bg-muted/30 border-none focus-visible:ring-0 resize-none p-4"
                            />
                        ) : (
                            <article className="prose dark:prose-invert prose-headings:font-bold prose-h1:text-3xl prose-h2:text-2xl prose-p:leading-7 prose-pre:bg-muted/50 prose-pre:border prose-pre:border-border max-w-none">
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
                                    {file.content || "*Empty File*"}
                                </ReactMarkdown>
                            </article>
                        )}
                    </div>
                </ScrollArea>
            </div>
        </div>
    );
}
