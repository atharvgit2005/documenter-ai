
import { useMemo } from "react";
import { Loader2 } from "lucide-react";

import { ScrollArea } from "@/components/ui/scroll-area";
import { FileTree } from "@/components/FileTree";
import { buildFileTree } from "@/lib/tree-utils";
import { RepoPicker } from "@/components/RepoPicker";
import { LoginButton } from "@/components/LoginButton";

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
    currentRepo?: string;
    onSelectRepo?: (repo: string) => void;
}

export function Sidebar({ files, selectedFile, onSelectFile, onDeleteFile, isLoading, currentRepo, onSelectRepo }: SidebarProps) {
    const treeData = useMemo(() => buildFileTree(files), [files]);

    const handleDelete = (path: string) => {
        if (confirm("Are you sure you want to delete this file?")) {
            onDeleteFile(path);
        }
    };

    return (
        <div className="w-64 border-r bg-sidebar h-full flex flex-col">
            <div className="p-4 border-b space-y-3">
                <h2 className="font-semibold flex items-center gap-3">
                    <div className="relative w-8 h-8 rounded-lg overflow-hidden border bg-background shadow-sm">
                        <img
                            src="/logo.jpg"
                            alt="Documenter Logo"
                            className="w-full h-full object-cover"
                        />
                    </div>
                    <span className="tracking-tight text-lg">Documenter</span>
                </h2>

                {onSelectRepo && (
                    <RepoPicker onSelect={onSelectRepo} currentRepo={currentRepo} />
                )}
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

            <div className="p-4 border-t text-xs text-muted-foreground flex flex-col gap-2">
                <div className="flex justify-between items-center w-full">
                    <p>Documenter v2.0</p>
                    <a href="/history" className="hover:underline hover:text-primary">History</a>
                </div>
                <LoginButton />
            </div>
        </div>
    );
}
