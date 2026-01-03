
// app/api/auth/github/route.ts
import { NextResponse } from 'next/server';
import { generateState } from '@/lib/auth/security';
import { serialize } from 'cookie';

const GITHUB_CLIENT_ID = process.env.GITHUB_CLIENT_ID;
const GITHUB_CALLBACK_URL = process.env.GITHUB_CALLBACK_URL || 'http://localhost:3000/api/auth/github/callback';

export async function GET() {
    if (!GITHUB_CLIENT_ID) {
        return NextResponse.json({ error: "Configuration Error: Missing GITHUB_CLIENT_ID" }, { status: 500 });
    }

    // 1. Generate State Logic (CSRF Prevention)
    const state = generateState();

    // 2. Construct Authorization URL
    const params = new URLSearchParams({
        client_id: GITHUB_CLIENT_ID,
        redirect_uri: GITHUB_CALLBACK_URL,
        scope: 'read:user repo', // repo scope needed for Documenter
        state: state
    });

    const githubUrl = `https://github.com/login/oauth/authorize?${params.toString()}`;

    // 3. Set State Cookie (HttpOnly, Secure)
    // This acts as our "Session" to verify the callback.
    const cookie = serialize('oauth_state', state, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 10 // 10 minutes
    });

    // 4. Redirect
    const response = NextResponse.redirect(githubUrl);
    response.headers.set('Set-Cookie', cookie);

    return response;
}
