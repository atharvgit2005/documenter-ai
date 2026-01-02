import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { Octokit } from 'octokit';

import { parseRepoString } from '@/lib/github-utils';

export async function GET(req: Request) {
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
      const files = [];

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
      } catch (e) {
        console.warn("No README found or error fetching it via API");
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
              files.push({
                name: file.name,
                path: file.path,
                content: Buffer.from(fileContent.content, 'base64').toString('utf-8'),
              });
            }
          }
        }
      } catch (e) {
        console.warn("No docs/ folder found or error via API", e);
      }

      return NextResponse.json({ files });
    } catch (error: any) {
      console.error("GitHub API Error in read-docs:", error);
      return NextResponse.json({ error: "Failed to fetch from GitHub: " + error.message }, { status: 500 });
    }
  }

  // Local FS Mode (Fallback)
  try {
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

