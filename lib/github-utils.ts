
export function parseRepoString(repoString: string): { owner: string; repo: string } | null {
    if (!repoString) return null;

    // Handle full URLs (e.g., https://github.com/owner/repo)
    if (repoString.startsWith('http')) {
        try {
            const url = new URL(repoString);
            const pathParts = url.pathname.split('/').filter(Boolean); // Remove empty strings
            if (pathParts.length >= 2) {
                return { owner: pathParts[0], repo: pathParts[1].replace('.git', '') };
            }
        } catch (e) {
            console.error("Invalid Repo URL", e);
        }
    }

    // Handle "owner/repo" string
    const parts = repoString.split('/');
    if (parts.length === 2 && parts[0] && parts[1]) {
        return { owner: parts[0].trim(), repo: parts[1].trim() };
    }

    return null;
}
