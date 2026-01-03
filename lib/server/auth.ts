
import { parse } from 'cookie';
import { verifyToken, decrypt } from '@/lib/auth/security';
import { connectToDatabase } from '@/lib/db';
import User from '@/lib/models/User';

export async function getAuthenticatedToken(req: Request): Promise<string | null> {
    // 1. Check for manual header first (Config Dialog)
    const manualToken = req.headers.get('x-github-token');
    if (manualToken) return manualToken;

    // 2. Check for Stateless OAuth Cookie (New Approach)
    const cookies = parse(req.headers.get('cookie') || '');
    const ghCookie = cookies['gh_access_token'];

    if (ghCookie) {
        try {
            return decrypt(ghCookie);
        } catch (e) {
            console.error("Failed to decrypt gh_access_token cookie");
            return null;
        }
    }

    // 3. Check for Database Session Cookie (Legacy)
    const sessionToken = cookies['auth_token'];

    if (!sessionToken) return null;

    // Verify JWT
    const payload = verifyToken(sessionToken);
    if (!payload || !payload.userId) return null;

    // Fetch User & Decrypt Token
    try {
        await connectToDatabase();
        const user = await User.findById(payload.userId).select('+githubAccessToken');
        if (!user || !user.githubAccessToken) return null;

        return decrypt(user.githubAccessToken);
    } catch (e) {
        console.error("Token retrieval failed", e);
        return null; // Fail safe
    }
}
