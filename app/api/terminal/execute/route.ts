
import { NextResponse } from 'next/server';
import { exec } from 'child_process';
import util from 'util';

const execPromise = util.promisify(exec);

export async function POST(req: Request) {
    try {
        const { command } = await req.json();

        if (!command) {
            return NextResponse.json({ error: 'Command is required' }, { status: 400 });
        }

        // Security check: Only allow basic commands or warn user
        // In a real app, this should be extremely restricted or behind auth
        // For local tool, we allow it but sanitize slightly
        if (command.includes('rm -rf /') || command.includes(':(){ :|:& };:')) {
            return NextResponse.json({ error: 'Command blocked for security.' }, { status: 403 });
        }

        const { stdout, stderr } = await execPromise(command, { cwd: process.cwd() });

        return NextResponse.json({ output: stdout || stderr });

    } catch (error: any) {
        return NextResponse.json({ error: error.message || 'Command failed' }, { status: 500 });
    }
}
