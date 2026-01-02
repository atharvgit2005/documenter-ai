import { useMemo } from "react";
import { Folder, FileText, Loader2, Trash2 } from "lucide-react";

import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { FileTree } from "@/components/FileTree";
import { buildFileTree } from "@/lib/tree-utils";

interface DocFile {
    name: string;
    path: string;
}

interface SidebarProps {
    files: DocFile[];
    selectedFile: string | null;
    onSelectFile: (path: string) => void;
    onDeleteFile: (path: string) => void;
    isLoading: boolean;
}

export function Sidebar({ files, selectedFile, onSelectFile, onDeleteFile, isLoading }: SidebarProps) {
    const treeData = useMemo(() => buildFileTree(files), [files]);

    const handleDelete = (path: string) => {
        if (confirm("Are you sure you want to delete this file?")) {
            onDeleteFile(path);
        }
    };

    return (
        <div className="w-64 border-r bg-sidebar h-full flex flex-col">
            <div className="p-4 border-b">
                <h2 className="font-semibold flex items-center gap-2">
                    <Folder className="w-5 h-5" />
                    Documentation
                </h2>
            </div>

            <ScrollArea className="flex-1">
                <div className="py-2">
                    {isLoading ? (
                        <div className="flex items-center justify-center p-4">
                            <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
                        </div>
                    ) : (
                        <FileTree
                            data={treeData}
                            selectedDetails={selectedFile}
                            onFileSelect={onSelectFile}
                            onDelete={handleDelete}
                        />
                    )}
                </div>
            </ScrollArea>

            <div className="p-4 border-t text-xs text-muted-foreground flex justify-between items-center">
                <p>Documenter v2.0</p>
                <a href="/history" className="hover:underline hover:text-primary">History</a>
            </div>
        </div>
    );
}


