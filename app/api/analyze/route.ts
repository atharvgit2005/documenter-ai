
import { NextResponse } from 'next/server';
import { DocumentEngine } from '@/lib/ai-engine';

export async function POST(req: Request) {
    try {
        const { filePath, content, prompt } = await req.json();

        // Headers for Config
        const apiKey = req.headers.get('x-gemini-key') || process.env.GEMINI_API_KEY;

        if (!apiKey) {
            return NextResponse.json({ error: "Missing API Key" }, { status: 401 });
        }

        const engine = new DocumentEngine(apiKey);
        const documentation = await engine.analyzeCode(filePath, content, prompt);

        return NextResponse.json({ documentation });

    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
