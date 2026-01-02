"use client";

import { Terminal, X, ChevronDown, ChevronUp } from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface TerminalPanelProps {
    logs: string[];
    isOpen: boolean;
    onToggle: () => void;
    onExecuteCommand?: (cmd: string) => Promise<void>;
    onClear?: () => void;
}

export function TerminalPanel({ logs, isOpen, onToggle, onExecuteCommand, onClear }: TerminalPanelProps) {
    const scrollRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const [command, setCommand] = useState("");
    const [isExecuting, setIsExecuting] = useState(false);

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollIntoView({ behavior: 'smooth' });
        }
    }, [logs, isOpen]);

    useEffect(() => {
        if (isOpen && inputRef.current) {
            inputRef.current.focus();
        }
    }, [isOpen]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!command.trim() || !onExecuteCommand || isExecuting) return;

        const cmd = command;
        setCommand("");
        setIsExecuting(true);
        await onExecuteCommand(cmd);
        setIsExecuting(false);
    };

    return (
        <div className={cn(
            "border-t bg-black text-green-500 font-mono text-xs transition-all duration-300 ease-in-out font-medium flex flex-col",
            isOpen ? "h-64" : "h-9"
        )}>
            <div
                className="flex items-center justify-between px-4 h-9 bg-muted/10 cursor-pointer hover:bg-muted/20 shrink-0"
                onClick={onToggle}
            >
                <div className="flex items-center gap-2">
                    <Terminal className="w-3 h-3" />
                    <span>Terminal Output</span>
                </div>
                <div className="flex items-center gap-2">
                    {onClear && isOpen && (
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => { e.stopPropagation(); onClear(); }}
                            className="h-6 px-2 text-[10px] text-green-500/50 hover:text-green-500 hover:bg-green-500/10"
                        >
                            Clear
                        </Button>
                    )}
                    {isOpen ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
                </div>
            </div>

            {isOpen && (
                <div className="flex-1 flex flex-col min-h-0">
                    <ScrollArea className="flex-1 p-4">
                        <div className="space-y-1">
                            {logs.length === 0 && <span className="opacity-50">No active processes...</span>}
                            {logs.map((log, i) => (
                                <div key={i} className="break-all whitespace-pre-wrap">
                                    <span className="opacity-50 mr-2">$</span>
                                    {log}
                                </div>
                            ))}
                            <div ref={scrollRef} />
                        </div>
                    </ScrollArea>
                    <form onSubmit={handleSubmit} className="p-2 border-t border-white/10 flex gap-2 bg-black">
                        <span className="text-green-500 font-bold">{'>'}</span>
                        <input
                            ref={inputRef}
                            value={command}
                            onChange={(e) => setCommand(e.target.value)}
                            placeholder={isExecuting ? "Executing..." : "Enter command..."}
                            disabled={isExecuting}
                            className="flex-1 bg-transparent border-none outline-none text-green-500 placeholder:text-green-500/30 font-mono text-xs"
                        />
                    </form>
                </div>
            )}
        </div>
    );
}
