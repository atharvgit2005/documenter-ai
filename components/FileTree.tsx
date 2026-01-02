
import React, { useState, useMemo, useCallback } from "react";
import { ChevronRight, ChevronDown, FileText, Folder, FolderOpen, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { TreeNode } from "@/lib/tree-utils";
import { Button } from "@/components/ui/button";

// --- Types ---

interface FileTreeProps {
    data: TreeNode[];
    selectedDetails: string | null; // path
    onFileSelect: (path: string) => void;
    onDelete?: (path: string) => void;
}

interface FileNodeProps {
    node: TreeNode;
    level: number;
    expandedFolders: Set<string>;
    onToggleFolder: (path: string) => void;
    selectedDetails: string | null;
    onFileSelect: (path: string) => void;
    onDelete?: (path: string) => void;
}

// --- FileNode Component (Recursive & Memoized) ---

const FileNode = React.memo(({
    node,
    level,
    expandedFolders,
    onToggleFolder,
    selectedDetails,
    onFileSelect,
    onDelete
}: FileNodeProps) => {
    const isExpanded = expandedFolders.has(node.path);
    const isSelected = selectedDetails === node.path;
    const isFolder = node.type === 'folder';

    const handleClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (isFolder) {
            onToggleFolder(node.path);
        } else {
            onFileSelect(node.path);
        }
    };

    const handleDelete = (e: React.MouseEvent) => {
        e.stopPropagation();
        onDelete?.(node.path);
    };

    return (
        <div className="select-none">
            {/* Node Row */}
            <div
                onClick={handleClick}
                className={cn(
                    "group flex items-center py-1.5 px-2 cursor-pointer transition-colors rounded-md mx-2 text-sm",
                    isSelected ? "bg-accent text-accent-foreground font-medium" : "hover:bg-muted/50 text-muted-foreground hover:text-foreground"
                )}
                style={{ paddingLeft: `${level * 12 + 8}px` }}
            >
                {/* Icon Area */}
                <div className="flex items-center gap-2 flex-1 overflow-hidden">
                    <span className="shrink-0 w-4 h-4 flex items-center justify-center">
                        {isFolder ? (
                            isExpanded ? (
                                <ChevronDown className="w-3.5 h-3.5 opacity-70" />
                            ) : (
                                <ChevronRight className="w-3.5 h-3.5 opacity-70" />
                            )
                        ) : (
                            <FileText className="w-3.5 h-3.5 opacity-70" />
                        )}
                    </span>

                    {/* Folder/File Icon */}
                    {isFolder && (
                        <span className="shrink-0 w-4 h-4 text-blue-500/80">
                            {isExpanded ? <FolderOpen className="w-3.5 h-3.5" /> : <Folder className="w-3.5 h-3.5" />}
                        </span>
                    )}

                    <span className="truncate">{node.name}</span>
                </div>

                {/* Actions (Delete) */}
                {!isFolder && onDelete && (
                    <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-all hover:bg-destructive/10 hover:text-destructive shrink-0"
                        onClick={handleDelete}
                    >
                        <Trash2 className="w-3 h-3" />
                    </Button>
                )}
            </div>

            {/* Children (Recursive) */}
            {isFolder && isExpanded && node.children && (
                <div>
                    {node.children.map((child) => (
                        <FileNode
                            key={child.path}
                            node={child}
                            level={level + 1}
                            expandedFolders={expandedFolders}
                            onToggleFolder={onToggleFolder}
                            selectedDetails={selectedDetails}
                            onFileSelect={onFileSelect}
                            onDelete={onDelete}
                        />
                    ))}
                </div>
            )}
        </div>
    );
});

FileNode.displayName = "FileNode";

// --- FileTree Container ---

export function FileTree({ data, selectedDetails, onFileSelect, onDelete }: FileTreeProps) {
    const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set());

    const handleToggleFolder = useCallback((path: string) => {
        setExpandedFolders(prev => {
            const next = new Set(prev);
            if (next.has(path)) {
                next.delete(path);
            } else {
                next.add(path);
            }
            return next;
        });
    }, []);

    // Initial expansion: Expand all folders by default or basic logic? 
    // Usually IDEs start collapsed or Root expanded. Let's keep it collapsed or maybe expand root?
    // For now, start empty (collapsed).
    // Actually, user experience is better if paths to the selected file are auto-expanded. 
    // I won't implement auto-expand-to-selection right now to adhere strictly to requirements efficiently, 
    // unless requested, to keep complexity low.

    return (
        <div className="w-full">
            {data.map((node) => (
                <FileNode
                    key={node.path}
                    node={node}
                    level={0}
                    expandedFolders={expandedFolders}
                    onToggleFolder={handleToggleFolder}
                    selectedDetails={selectedDetails}
                    onFileSelect={onFileSelect}
                    onDelete={onDelete}
                />
            ))}
            {data.length === 0 && (
                <div className="text-xs text-muted-foreground p-4 text-center">
                    No files found.
                </div>
            )}
        </div>
    );
}
