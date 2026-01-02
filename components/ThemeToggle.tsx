"use client"

import * as React from "react"
import { Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"

import { Button } from "@/components/ui/button"

export function ThemeToggle() {
    const { theme, setTheme, resolvedTheme } = useTheme()
    const [mounted, setMounted] = React.useState(false)

    React.useEffect(() => {
        setMounted(true)
    }, [])

    const toggleTheme = React.useCallback(() => {
        // Toggle based on current resolved state
        const nextTheme = resolvedTheme === "dark" || theme === "dark" ? "light" : "dark";
        setTheme(nextTheme);
    }, [resolvedTheme, theme, setTheme]);

    if (!mounted) {
        return (
            <Button variant="ghost" size="icon" disabled className="w-9 h-9">
                <Sun className="h-4 w-4 opacity-50" />
            </Button>
        )
    }

    return (
        <Button
            variant="ghost"
            size="icon"
            onClick={toggleTheme}
            title="Toggle Theme"
            className="w-9 h-9 relative hover:bg-muted"
        >
            <Sun className="h-[1.2rem] w-[1.2rem] rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0 text-orange-500" />
            <Moon className="absolute h-[1.2rem] w-[1.2rem] rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100 text-blue-400" />
            <span className="sr-only">Toggle theme</span>
        </Button>
    )
}
