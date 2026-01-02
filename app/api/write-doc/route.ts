import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { addToHistory } from '@/lib/history';
import { Octokit } from 'octokit';
import { parseRepoString } from '@/lib/github-utils';

export async function POST(req: Request) {
    try {
        const { filePath, content, prompt } = await req.json();

        if (!filePath || typeof content !== 'string') {
            return NextResponse.json({ error: 'Missing filePath or content' }, { status: 400 });
        }

        const normalizedPath = path.normalize(filePath);
        // Safety check: ensure file is within allowed paths (README.md or docs/...)
        if (!normalizedPath.startsWith('docs/') && normalizedPath !== 'README.md') {
            return NextResponse.json({ error: 'Invalid file path. Only README.md or files in docs/ are allowed.' }, { status: 403 });
        }

        const token = req.headers.get('x-github-token');
        const repoString = req.headers.get('x-github-repo');

        // GitHub Mode
        if (token && repoString) {
            try {
                const parsed = parseRepoString(repoString);
                if (!parsed) {
                    return NextResponse.json({ error: "Invalid repository format. Please use 'owner/repo' or full URL." }, { status: 400 });
                }
                const { owner, repo } = parsed;
                const octokit = new Octokit({ auth: token });

                // Check if file exists to get SHA
                let sha: string | undefined;
                try {
                    const { data: existing }: any = await octokit.rest.repos.getContent({
                        owner,
                        repo,
                        path: normalizedPath,
                    });
                    if (existing && existing.sha) {
                        sha = existing.sha;
                    }
                } catch (e) {
                    // File doesn't exist, that's fine, we create it
                }

                const commitMsg = prompt ? `Update ${normalizedPath}: ${prompt.slice(0, 50)}` : `Update ${normalizedPath} via Documenter`;

                await octokit.rest.repos.createOrUpdateFileContents({
                    owner,
                    repo,
                    path: normalizedPath,
                    message: commitMsg,
                    content: Buffer.from(content).toString('base64'),
                    sha,
                });

                return NextResponse.json({ success: true, filePath: normalizedPath, mode: 'github' });

            } catch (error: any) {
                console.error("GitHub Write Error:", error);
                return NextResponse.json({ error: "Failed to write to GitHub: " + error.message }, { status: 500 });
            }
        }

        // Local Mode
        const absolutePath = path.join(process.cwd(), normalizedPath);

        // Ensure directory exists if it's new
        const dir = path.dirname(absolutePath);
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }

        fs.writeFileSync(absolutePath, content, 'utf-8');

        // Log to History (Local only for now)
        try {
            addToHistory({
                id: Date.now().toString(),
                timestamp: new Date().toISOString(),
                prompt: prompt || "Manual Update",
                action: "UPDATE",
                fileChanged: normalizedPath,
                summary: "Updated via Documenter AI"
            });
        } catch (e) { console.error("History write failed", e); }

        return NextResponse.json({ success: true, filePath: normalizedPath, mode: 'local' });
    } catch (error) {
        console.error('Error writing doc:', error);
        return NextResponse.json({ error: 'Failed to write documentation file' }, { status: 500 });
    }
}

