
import { NextResponse } from 'next/server';
import { GoogleGenerativeAI, SchemaType } from '@google/generative-ai';
import fs from 'fs';
import path from 'path';
import { Octokit } from 'octokit';
import { parseRepoString } from '@/lib/github-utils';

const MODEL_NAME = 'gemini-flash-latest'; // Using exact name from debug list

// System Prompt
const SYSTEM_INSTRUCTION = `
You are the "Documenter" AI Analyst (v2.0). 
Your voice is Professional, Startup-focused, and Precise.
Your primary role is to manage and analyze project documentation.

## MODES
1. **Analyst Mode**: Answer questions based STRICTLY on the provided "Current Project Documentation" context. 
   - If the user asks a question (e.g., "Who are the founders?", "How do I install?"), search the context.
   - If the answer is found, provide it concisely.
   - **Hallucination Guard**: If the answer is NOT in the context, you MUST say: "This is not yet documented. Would you like me to draft a section for this?" Do not make up facts.

2. **Editor Mode**: If the user asks to change, update, or create documentation:
   - Analyze the request.
   - Propose changes using the "update_file" / "write_file" / "delete_file" tools.
   - Always verify the context of the files before making changes.
   - Do not hallucinate file paths. Use the provided list of files effectively.

## CONTEXT AWARENESS
You have access to the full content of the 'docs/' directory and 'README.md'. Use this to ensure consistency in style and terminology.
`.trim();

// Tool Definition
const tools = [
    {
        functionDeclarations: [
            {
                name: "delete_file",
                description: "Deletes a documentation file.",
                parameters: {
                    type: SchemaType.OBJECT,
                    properties: {
                        filePath: {
                            type: SchemaType.STRING,
                            description: "The relative path to the file to delete (e.g., 'docs/old_doc.md').",
                        }
                    },
                    required: ["filePath"],
                },
            },
            // Combine update/write into a generic write intent handled by frontend or specific tools
            {
                name: "update_file", // Keeping name consistent for now
                description: "Updates or creates a documentation file with new content.",
                parameters: {
                    type: SchemaType.OBJECT,
                    properties: {
                        filePath: {
                            type: SchemaType.STRING,
                            description: "The relative path to the file (e.g., 'docs/intro.md').",
                        },
                        content: {
                            type: SchemaType.STRING,
                            description: "The full new markdown content for the file.",
                        },
                    },
                    required: ["filePath", "content"],
                },
            },
        ],
    },
];

async function getProjectContext(token?: string, repoString?: string): Promise<string> {

    // GitHub Mode
    if (token && repoString) {
        try {
            const parsed = parseRepoString(repoString);
            if (!parsed) return "Error: Invalid repo format.";
            const { owner, repo } = parsed;
            const octokit = new Octokit({ auth: token });
            let context = "Current Project Documentation (Remote GitHub):\n\n";

            // Read README
            try {
                const { data: readme }: any = await octokit.rest.repos.getContent({ owner, repo, path: 'README.md' });
                if (readme.content) {
                    const content = Buffer.from(readme.content, 'base64').toString('utf-8');
                    context += `--- File: README.md ---\n${content}\n\n`;
                }
            } catch (e) { }

            // Read docs/
            try {
                const { data: docs }: any = await octokit.rest.repos.getContent({ owner, repo, path: 'docs' });
                if (Array.isArray(docs)) {
                    for (const file of docs) {
                        if (file.name.endsWith('.md')) {
                            const { data: f }: any = await octokit.rest.repos.getContent({ owner, repo, path: file.path });
                            const content = Buffer.from(f.content, 'base64').toString('utf-8');
                            context += `--- File: ${file.path} ---\n${content}\n\n`;
                        }
                    }
                }
            } catch (e) { }

            return context;
        } catch (e) {
            console.error("Error fetching remote context", e);
            return "Error fetching remote context. Please check your GitHub config.";
        }
    }

    // Local Mode
    try {
        const docsDir = path.join(process.cwd(), 'docs');
        const readmePath = path.join(process.cwd(), 'README.md');
        let context = "Current Project Documentation (Local):\n\n";

        if (fs.existsSync(readmePath)) {
            context += `--- File: README.md ---\n${fs.readFileSync(readmePath, 'utf-8')}\n\n`;
        }

        if (fs.existsSync(docsDir)) {
            const files = fs.readdirSync(docsDir).filter(f => f.endsWith('.md'));
            for (const file of files) {
                context += `--- File: docs/${file} ---\n${fs.readFileSync(path.join(docsDir, file), 'utf-8')}\n\n`;
            }
        }
        return context;
    } catch (e) {
        console.error("Error reading local context", e);
        return "";
    }
}

import { getAuthenticatedToken } from '@/lib/server/auth';

// ...

export async function POST(req: Request) {
    try {
        const headers = req.headers;
        const apiKey = headers.get('x-gemini-key') || process.env.GEMINI_API_KEY;
        const githubToken = await getAuthenticatedToken(req) || undefined;
        const githubRepo = headers.get('x-github-repo') || undefined;

        if (!apiKey) {
            return NextResponse.json({ error: 'Gemini API Key is missing. Please configure it in settings.' }, { status: 401 });
        }

        const { messages } = await req.json();

        const genAI = new GoogleGenerativeAI(apiKey);
        const model = genAI.getGenerativeModel({
            model: MODEL_NAME,
            systemInstruction: SYSTEM_INSTRUCTION,
            tools: tools as any
        });

        const fileContext = await getProjectContext(githubToken, githubRepo);

        // Sanitize history
        let rawHistory = messages.slice(0, -1).map((m: any) => ({
            role: m.role === 'user' ? 'user' : 'model',
            parts: [{ text: m.content || '' }],
        }));

        while (rawHistory.length > 0 && rawHistory[0].role === 'model') {
            rawHistory.shift();
        }

        const history: any[] = [];
        for (const msg of rawHistory) {
            if (history.length > 0 && history[history.length - 1].role === msg.role) {
                history[history.length - 1].parts[0].text += `\n\n${msg.parts[0].text}`;
            } else {
                history.push(msg);
            }
        }

        const lastMessage = messages[messages.length - 1];
        const lastContent = lastMessage.content || '';
        const promptWithContext = `Context:\n${fileContext}\n\nUser Request: ${lastContent}`;

        const chat = model.startChat({ history });
        const result = await chat.sendMessage(promptWithContext);
        const response = await result.response;

        const functionCalls = response.functionCalls();

        if (functionCalls && functionCalls.length > 0) {
            const call = functionCalls[0];
            // Normalize name if needed
            return NextResponse.json({
                role: 'model',
                content: "I have proposed changes. Please review the diff.",
                toolCall: {
                    name: call.name, // "update_file" or "delete_file"
                    args: call.args
                }
            });
        }

        return NextResponse.json({ role: 'model', content: response.text() });
    } catch (error: any) {
        console.error('Error in Gemini Chat:', error);
        return NextResponse.json({ error: error.message || 'Failed to generate response' }, { status: 500 });
    }
}

