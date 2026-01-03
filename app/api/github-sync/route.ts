
import { NextResponse } from 'next/server';
import { Octokit } from 'octokit';
import fs from 'fs';
import path from 'path';

import { parseRepoString } from '@/lib/github-utils';

import { getAuthenticatedToken } from '@/lib/server/auth';

export async function POST(req: Request) {
    try {
        const { commitMessage } = await req.json();

        const headers = req.headers;
        const GITHUB_TOKEN = await getAuthenticatedToken(req) || process.env.GITHUB_TOKEN;
        const REPO_STRING = headers.get('x-github-repo') || process.env.GITHUB_REPO; // This usually holds owner/repo in env too? Or separate? 
        // Env vars were separate: GITHUB_OWNER, GITHUB_REPO. Let's support both.

        const envOwner = process.env.GITHUB_OWNER;
        const envRepo = process.env.GITHUB_REPO;

        let owner: string = '';
        let repo: string = '';

        if (REPO_STRING) {
            const parsed = parseRepoString(REPO_STRING);
            if (parsed) {
                owner = parsed.owner;
                repo = parsed.repo;
            }
        } else if (envOwner && envRepo) {
            owner = envOwner;
            repo = envRepo;
        }

        if (!GITHUB_TOKEN || !owner || !repo) {
            return NextResponse.json({
                error: 'Missing GitHub configuration. Please check Settings.'
            }, { status: 400 });
        }

        const octokit = new Octokit({ auth: GITHUB_TOKEN });

        // 1. Get the latest commit SHA of the main branch
        const { data: refData } = await octokit.rest.git.getRef({
            owner: owner,
            repo: repo,
            ref: 'heads/main',
        });
        const latestCommitSha = refData.object.sha;

        // 2. Get the tree SHA of simple latest commit
        const { data: commitData } = await octokit.rest.git.getCommit({
            owner: owner,
            repo: repo,
            commit_sha: latestCommitSha,
        });
        const baseTreeSha = commitData.tree.sha;

        // 3. Create blobs for local files
        // We only sync /docs and README.md as per requirements
        const filePaths: string[] = [];

        // Add README.md
        if (fs.existsSync('README.md')) filePaths.push('README.md');

        // Add docs/
        if (fs.existsSync('docs')) {
            const docFiles = fs.readdirSync('docs');
            docFiles.forEach(f => {
                if (f.endsWith('.md')) filePaths.push(`docs/${f}`);
            });
        }

        const treeItems = [];

        for (const filePath of filePaths) {
            const content = fs.readFileSync(path.join(process.cwd(), filePath), 'utf-8');
            const { data: blobData } = await octokit.rest.git.createBlob({
                owner: owner,
                repo: repo,
                content: content,
                encoding: 'utf-8',
            });

            treeItems.push({
                path: filePath,
                mode: '100644', // file mode
                type: 'blob',
                sha: blobData.sha,
            });
        }

        // 4. Create a new tree
        const { data: treeData } = await octokit.rest.git.createTree({
            owner: owner,
            repo: repo,
            base_tree: baseTreeSha,
            tree: treeItems as any,
        });

        // 5. Create a new commit
        const { data: newCommitData } = await octokit.rest.git.createCommit({
            owner: owner,
            repo: repo,
            message: commitMessage || 'Docs update via Documenter',
            tree: treeData.sha,
            parents: [latestCommitSha],
        });

        // 6. Update the reference
        await octokit.rest.git.updateRef({
            owner: owner,
            repo: repo,
            ref: 'heads/main',
            sha: newCommitData.sha,
        });

        return NextResponse.json({ success: true, commitSha: newCommitData.sha });

    } catch (error: any) {
        console.error('GitHub Sync Error:', error);
        return NextResponse.json({ error: error.message || 'GitHub Sync Failed' }, { status: 500 });
    }
}
