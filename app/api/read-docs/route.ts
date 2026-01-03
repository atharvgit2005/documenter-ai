import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { Octokit } from 'octokit';

import { parseRepoString } from '@/lib/github-utils';

import { getAuthenticatedToken } from '@/lib/server/auth';

export async function GET(req: Request) {
  // Try to get token from header OR session
  const token = await getAuthenticatedToken(req);
  const repoString = req.headers.get('x-github-repo');

  console.log(`[ReadDocs] Token Present: ${!!token}, Repo: ${repoString}`);

  // GitHub Mode (Strict)
  if (repoString) {
    // 1. Auth Check
    if (!token) {
      return NextResponse.json({ error: "Unauthorized. Please log in to view this repository." }, { status: 401 });
    }

    try {
      const parsed = parseRepoString(repoString);
      if (!parsed) {
        return NextResponse.json({ error: "Invalid repository format. Please use 'owner/repo'." }, { status: 400 });
      }
      const { owner, repo } = parsed;
      const octokit = new Octokit({ auth: token });
      const files = [];

      console.log(`[ReadDocs] Fetching remote: ${owner}/${repo}`);

      // Try to get default branch or just use query
      // By default `getContent` uses default branch.

      // 1. Fetch README
      try {
        const { data: readme }: any = await octokit.rest.repos.getContent({
          owner,
          repo,
          path: 'README.md',
        });
        if (readme.content) {
          files.push({
            name: 'README.md',
            path: 'README.md',
            content: Buffer.from(readme.content, 'base64').toString('utf-8'),
          });
        }
      } catch (e: any) {
        console.warn(`[ReadDocs] No README found for ${owner}/${repo}: ${e.status}`);
      }

      // 2. Fetch docs/ folder
      try {
        const { data: docs }: any = await octokit.rest.repos.getContent({
          owner,
          repo,
          path: 'docs',
        });

        if (Array.isArray(docs)) {
          for (const file of docs) {
            if (file.type === 'file' && file.name.endsWith('.md')) {
              const { data: fileContent }: any = await octokit.rest.repos.getContent({
                owner,
                repo,
                path: file.path,
              });

              // Handle base64 content safely
              const rawContent = fileContent.content || '';
              const decoded = Buffer.from(rawContent, 'base64').toString('utf-8');

              files.push({
                name: file.name,
                path: file.path,
                content: decoded,
              });
            }
          }
        }
      } catch (e: any) {
        console.warn(`[ReadDocs] No docs/ folder for ${owner}/${repo}: ${e.status}`);
      }

      // If we found NO files, it might be a structure mismatch or empty repo.
      // We should still return the empty list (or error?) so the UI shows "No docs found" instead of local files.
      if (files.length === 0) {
        return NextResponse.json({ files: [], warning: "No markdown files found in README.md or docs/ folder." });
      }

      return NextResponse.json({ files });
    } catch (error: any) {
      console.error("GitHub API Error in read-docs:", error);
      return NextResponse.json({ error: `GitHub Error: ${error.message} (Status: ${error.status})` }, { status: error.status || 500 });
    }
  }

  // Local FS Mode (Only if NO repoString provided)
  // ... existing local logic ...
  try {
    console.log("[ReadDocs] Mode: Local");
    const docsDir = path.join(process.cwd(), 'docs');
    const readmePath = path.join(process.cwd(), 'README.md');

    const files = [];

    // Read README.md
    if (fs.existsSync(readmePath)) {
      const content = fs.readFileSync(readmePath, 'utf-8');
      files.push({
        name: 'README.md',
        path: 'README.md',
        content,
      });
    }

    // Read docs directory
    if (fs.existsSync(docsDir)) {
      const docFiles = fs.readdirSync(docsDir).filter((file) => file.endsWith('.md'));

      for (const file of docFiles) {
        const filePath = path.join(docsDir, file);
        const content = fs.readFileSync(filePath, 'utf-8');
        files.push({
          name: file,
          path: `docs/${file}`,
          content,
        });
      }
    }

    return NextResponse.json({ files });
  } catch (error) {
    console.error('Error reading docs:', error);
    return NextResponse.json({ error: 'Failed to read documentation files' }, { status: 500 });
  }
}

