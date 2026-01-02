
import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { addToHistory } from '@/lib/history';
import { Octokit } from 'octokit';
import { parseRepoString } from '@/lib/github-utils';

export async function POST(req: Request) {
    try {
        const { filePath, prompt } = await req.json();

        if (!filePath) {
            return NextResponse.json({ error: 'Missing filePath' }, { status: 400 });
        }

        // Safety check
        const normalizedPath = path.normalize(filePath);
        if (!normalizedPath.startsWith('docs/') && normalizedPath !== 'README.md') {
            return NextResponse.json({ error: 'Invalid file path. Only README.md or files in docs/ can be deleted.' }, { status: 403 });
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

                // Get SHA (required for delete)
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
                    return NextResponse.json({ error: 'File not found on GitHub' }, { status: 404 });
                }

                if (!sha) {
                    return NextResponse.json({ error: 'Could not get file SHA' }, { status: 500 });
                }

                const commitMsg = prompt ? `Delete ${normalizedPath}: ${prompt.slice(0, 50)}` : `Delete ${normalizedPath} via Documenter`;

                await octokit.rest.repos.deleteFile({
                    owner,
                    repo,
                    path: normalizedPath,
                    message: commitMsg,
                    sha,
                });

                return NextResponse.json({ success: true, filePath: normalizedPath, mode: 'github' });

            } catch (error: any) {
                console.error("GitHub Delete Error:", error);
                return NextResponse.json({ error: "Failed to delete from GitHub: " + error.message }, { status: 500 });
            }
        }

        // Local Mode
        const absolutePath = path.join(process.cwd(), normalizedPath);

        if (!fs.existsSync(absolutePath)) {
            return NextResponse.json({ error: 'File not found' }, { status: 404 });
        }

        fs.unlinkSync(absolutePath);

        // Log to History
        try {
            addToHistory({
                id: Date.now().toString(),
                timestamp: new Date().toISOString(),
                prompt: prompt || "Manual Deletion",
                action: "DELETE",
                fileChanged: normalizedPath,
                summary: "Deleted via Documenter AI"
            });
        } catch (e) { }

        return NextResponse.json({ success: true, filePath: normalizedPath, mode: 'local' });
    } catch (error) {
        console.error('Error deleting doc:', error);
        return NextResponse.json({ error: 'Failed to delete file' }, { status: 500 });
    }
}

