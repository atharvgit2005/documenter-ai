"use client";

import { useMemo } from 'react';
import { createTwoFilesPatch } from 'diff';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface DiffViewerProps {
    oldCode: string;
    newCode: string;
    fileName: string;
}

export function DiffViewer({ oldCode, newCode, fileName }: DiffViewerProps) {
    const patchLines = useMemo(() => {
        try {
            // Generate standard unified diff
            const patch = createTwoFilesPatch(fileName, fileName, oldCode || "", newCode || "", 'Original', 'New');
            // Split into lines
            return patch.split('\n');
        } catch (e) {
            console.error("Diff generation failed", e);
            return null;
        }
    }, [oldCode, newCode, fileName]);

    if (!patchLines) {
        return (
            <Card className="w-full overflow-hidden border-border bg-card">
                <CardHeader className="py-2 bg-muted/20 border-b border-border">
                    <CardTitle className="text-sm font-medium">Changes: {fileName}</CardTitle>
                </CardHeader>
                <CardContent className="p-4">
                    <p className="text-xs text-muted-foreground">Failed to render diff.</p>
                </CardContent>
            </Card>
        );
    }

    return (
        <Card className="w-full overflow-hidden border-border bg-card">
            <CardHeader className="py-2 bg-muted/20 border-b border-border">
                <CardTitle className="text-sm font-medium">Changes: {fileName}</CardTitle>
            </CardHeader>
            <CardContent className="p-0 overflow-x-auto bg-slate-950">
                <div className="font-mono text-xs w-full">
                    {patchLines.map((line, index) => {
                        let bgClass = "bg-transparent";
                        let textClass = "text-muted-foreground";

                        if (line.startsWith('+') && !line.startsWith('+++')) {
                            bgClass = "bg-green-500/10";
                            textClass = "text-green-500";
                        } else if (line.startsWith('-') && !line.startsWith('---')) {
                            bgClass = "bg-red-500/10";
                            textClass = "text-red-500";
                        } else if (line.startsWith('@@')) {
                            textClass = "text-blue-500";
                        }

                        return (
                            <div key={index} className={`flex px-4 py-0.5 ${bgClass} ${textClass} whitespace-pre`}>
                                <span className="select-none w-6 inline-block opacity-50 text-right mr-4">{index + 1}</span>
                                <span>{line}</span>
                            </div>
                        );
                    })}
                </div>
            </CardContent>
        </Card>
    );
}
