"use client"

import * as React from "react"
import {
    Calculator,
    Calendar,
    CreditCard,
    Settings,
    Smile,
    User,
    Search,
    FileText,
    Github,
    Moon,
    Laptop,
    Trash2,
    Terminal as TerminalIcon
} from "lucide-react"

import {
    CommandDialog,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
    CommandSeparator,
    CommandShortcut,
} from "@/components/ui/command"
import { useTheme } from "next-themes"

interface CommandMenuProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    files?: { name: string; path: string }[];
    onSelectFile: (path: string) => void;
    onSyncToGithub: () => void;
    onSettingsClick?: () => void;
    onToggleTerminal?: () => void;
    onExportPDF?: () => void;
    onSummarizeDocs?: () => void;
}

export function CommandMenu({ open, onOpenChange, files = [], onSelectFile, onSyncToGithub, onSettingsClick, onToggleTerminal, onExportPDF, onSummarizeDocs }: CommandMenuProps) {
    const { setTheme } = useTheme();

    React.useEffect(() => {
        const down = (e: KeyboardEvent) => {
            if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
                e.preventDefault()
                onOpenChange(true) // Force open, toggle logic handled by parent if needed efficiently, but explicitly forcing true here ensures Cmd+K always opens
            }
        }

        document.addEventListener("keydown", down)
        return () => document.removeEventListener("keydown", down)
    }, [onOpenChange])

    return (
        <CommandDialog open={open} onOpenChange={onOpenChange}>
            <CommandInput placeholder="Type a command or search..." />
            <CommandList>
                <CommandEmpty>No results found.</CommandEmpty>
                <CommandGroup heading="Files">
                    {files.map((file) => (
                        <CommandItem key={file.path} onSelect={() => {
                            onSelectFile(file.path)
                            onOpenChange(false)
                        }}>
                            <FileText className="mr-2 h-4 w-4" />
                            <span>{file.name}</span>
                        </CommandItem>
                    ))}
                </CommandGroup>
                <CommandSeparator />
                <CommandGroup heading="Actions">
                    <CommandItem onSelect={() => {
                        onSyncToGithub()
                        onOpenChange(false)
                    }}>
                        <Github className="mr-2 h-4 w-4" />
                        <span>Sync to GitHub</span>
                    </CommandItem>
                    <CommandItem onSelect={() => {
                        onSettingsClick?.()
                        onOpenChange(false)
                    }}>
                        <Settings className="mr-2 h-4 w-4" />
                        <span>Settings</span>
                    </CommandItem>
                    <CommandItem onSelect={() => {
                        onToggleTerminal?.()
                        onOpenChange(false)
                    }}>
                        <TerminalIcon className="mr-2 h-4 w-4" />
                        <span>Toggle Terminal</span>
                    </CommandItem>
                    <CommandItem onSelect={() => {
                        onExportPDF?.()
                        onOpenChange(false)
                    }}>
                        <FileText className="mr-2 h-4 w-4" />
                        <span>Export as PDF</span>
                    </CommandItem>
                    <CommandItem onSelect={() => {
                        onSummarizeDocs?.()
                        onOpenChange(false)
                    }}>
                        <FileText className="mr-2 h-4 w-4" />
                        <span>Summarize All Docs</span>
                    </CommandItem>
                </CommandGroup>
                <CommandSeparator />
                <CommandGroup heading="Theme">
                    <CommandItem onSelect={() => {
                        setTheme("light")
                        onOpenChange(false)
                    }}>
                        <SunIcon className="mr-2 h-4 w-4" />
                        <span>Light Mode</span>
                    </CommandItem>
                    <CommandItem onSelect={() => {
                        setTheme("dark")
                        onOpenChange(false)
                    }}>
                        <Moon className="mr-2 h-4 w-4" />
                        <span>Dark Mode</span>
                    </CommandItem>
                    <CommandItem onSelect={() => {
                        setTheme("system")
                        onOpenChange(false)
                    }}>
                        <Laptop className="mr-2 h-4 w-4" />
                        <span>System</span>
                    </CommandItem>
                </CommandGroup>
            </CommandList>
        </CommandDialog>
    )
}

function SunIcon(props: any) {
    return (
        <svg
            {...props}
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2" />
            <path d="M12 20v2" />
            <path d="m4.93 4.93 1.41 1.41" />
            <path d="m17.66 17.66 1.41 1.41" />
            <path d="M2 12h2" />
            <path d="M20 12h2" />
            <path d="m6.34 17.66-1.41 1.41" />
            <path d="m19.07 4.93-1.41 1.41" />
        </svg>
    )
}
