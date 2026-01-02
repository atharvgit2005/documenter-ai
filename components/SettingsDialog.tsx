"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Key, Github } from "lucide-react"

interface SettingsDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    onSave: (config: AppConfig) => void
}

export interface AppConfig {
    geminiKey: string
    githubToken: string
    githubRepo: string
}

export function SettingsDialog({ open, onOpenChange, onSave }: SettingsDialogProps) {
    const [config, setConfig] = useState<AppConfig>({
        geminiKey: "",
        githubToken: "",
        githubRepo: ""
    })

    useEffect(() => {
        const stored = localStorage.getItem("documenter_config")
        if (stored) {
            try {
                setConfig(JSON.parse(stored))
            } catch (e) {
                console.error("Failed to parse config", e)
            }
        }
    }, [])

    const handleSave = () => {
        localStorage.setItem("documenter_config", JSON.stringify(config))
        onSave(config)
        onOpenChange(false)
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Configuration</DialogTitle>
                    <DialogDescription>
                        Enter your API keys and repository details to connect Documenter.
                        These are stored locally in your browser.
                    </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                    <div className="grid gap-2">
                        <Label htmlFor="gemini" className="flex items-center gap-2">
                            <Key className="w-4 h-4" /> Gemini API Key
                        </Label>
                        <Input
                            id="gemini"
                            type="password"
                            value={config.geminiKey}
                            onChange={(e) => setConfig({ ...config, geminiKey: e.target.value })}
                            placeholder="AIzaSy..."
                        />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="token" className="flex items-center gap-2">
                            <Github className="w-4 h-4" /> GitHub Token (PAT)
                        </Label>
                        <Input
                            id="token"
                            type="password"
                            value={config.githubToken}
                            onChange={(e) => setConfig({ ...config, githubToken: e.target.value })}
                            placeholder="ghp_..."
                        />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="repo" className="flex items-center gap-2">
                            <Github className="w-4 h-4" /> Repository
                        </Label>
                        <Input
                            id="repo"
                            value={config.githubRepo}
                            onChange={(e) => setConfig({ ...config, githubRepo: e.target.value })}
                            placeholder="owner/repo"
                        />
                    </div>
                </div>
                <DialogFooter>
                    <Button onClick={handleSave}>Save Configuration</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
