
import { NextResponse } from 'next/server';
import { exec } from 'child_process';
import util from 'util';

const execAsync = util.promisify(exec);

export async function GET() {
    try {
        let localHead = "";
        let remoteHead = "";

        try {
            const { stdout } = await execAsync('git rev-parse HEAD', { cwd: process.cwd() });
            localHead = stdout.trim();
        } catch (e) {
            // No local commits yet
        }

        try {
            // Try fetching first
            try { await execAsync('git fetch origin main', { cwd: process.cwd() }); } catch (e) { }
            const { stdout } = await execAsync('git rev-parse origin/main', { cwd: process.cwd() });
            remoteHead = stdout.trim();
        } catch (e) {
            // No remote or no connection
        }

        const isSynced = localHead && remoteHead ? localHead === remoteHead : false;

        // Check for local uncommitted changes
        let hasPendingChanges = false;
        try {
            const { stdout: statusOutput } = await execAsync('git status --porcelain', { cwd: process.cwd() });
            hasPendingChanges = statusOutput.trim().length > 0;
        } catch (e) { }

        return NextResponse.json({
            isSynced,
            hasPendingChanges,
            localHead,
            remoteHead
        });
    } catch (error: any) {
        // Fallback
        return NextResponse.json({ isSynced: false, hasPendingChanges: false, error: "Git check failed" });
    }
}
