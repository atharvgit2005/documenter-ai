
// app/api/auth/github/callback/route.ts
import { NextResponse } from 'next/server';
import { parse, serialize } from 'cookie';
import { connectToDatabase } from '@/lib/db';
import User from '@/lib/models/User';
import { encrypt, signToken } from '@/lib/auth/security';

const GITHUB_CLIENT_ID = process.env.GITHUB_CLIENT_ID;
const GITHUB_CLIENT_SECRET = process.env.GITHUB_CLIENT_SECRET;

export async function GET(req: Request) {
    const { searchParams } = new URL(req.url);
    const code = searchParams.get('code');
    const state = searchParams.get('state');
    const error = searchParams.get('error');

    // 1. Error Handling First
    if (error) {
        return NextResponse.redirect(new URL(`/?error=auth_failed&reason=${error}`, req.url));
    }

    if (!code || !state) {
        return NextResponse.redirect(new URL('/?error=missing_params', req.url));
    }

    // 2. State Validation (CSRF)
    const cookies = parse(req.headers.get('cookie') || '');
    const savedState = cookies['oauth_state'];

    if (!savedState || savedState !== state) {
        return NextResponse.redirect(new URL('/?error=invalid_state', req.url));
    }

    try {
        // 3. Exchange Code for Token
        const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
            method: 'POST',
            headers: {
                'Accept': 'application/json',
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                client_id: GITHUB_CLIENT_ID,
                client_secret: GITHUB_CLIENT_SECRET,
                code
            })
        });

        const tokenData = await tokenRes.json();

        if (tokenData.error || !tokenData.access_token) {
            throw new Error(tokenData.error_description || 'Token exchange failed');
        }

        const accessToken = tokenData.access_token;

        // 4. Get User Profile
        const userRes = await fetch('https://api.github.com/user', {
            headers: {
                'Authorization': `Bearer ${accessToken}`,
                'User-Agent': 'Documenter-App'
            }
        });

        if (!userRes.ok) {
            throw new Error('Failed to fetch user profile');
        }

        const profile = await userRes.json();

        // 4.5 Get Email (if private)
        let email = profile.email;
        if (!email) {
            const emailRes = await fetch('https://api.github.com/user/emails', {
                headers: { 'Authorization': `Bearer ${accessToken}`, 'User-Agent': 'Documenter-App' }
            });
            if (emailRes.ok) {
                const emails = await emailRes.json();
                const primary = emails.find((e: any) => e.primary && e.verified);
                if (primary) email = primary.email;
            }
        }

        // Database logic removed as per new architecture (Stateless Cookie Auth)
        // 5. Database Upsert (DISABLED TEMP TO FIX AUTH ERROR)
        /*
        try {
            await connectToDatabase();
            // ... (db logic) ...
        } catch (dbError) {
            console.error("Database Error (Non-fatal, proceeding with client token):", dbError);
        }
        */

        // 7. Set Cookie & Redirect
        // We store the Access Token directly (Encrypted) in an HttpOnly cookie
        const cookieName = 'gh_access_token';
        const cookieValue = encrypt(accessToken); // Encrypt it

        const cookieOptions = {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax' as const,
            path: '/',
            maxAge: 7 * 24 * 60 * 60 // 7 days
        };

        // Also set a user info cookie (visible to JS) so frontend knows who is logged in
        // (Just username/avatar, not the token)
        const userCookieName = 'gh_user_info';
        const userCookieValue = JSON.stringify({
            username: profile.login,
            avatar: profile.avatar_url,
            name: profile.name
        });
        const userCookieOptions = {
            httpOnly: false, // Accessible to JS
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax' as const,
            path: '/',
            maxAge: 7 * 24 * 60 * 60
        };

        const response = NextResponse.redirect(new URL('/', req.url));

        response.cookies.set(cookieName, cookieValue, cookieOptions);
        response.cookies.set(userCookieName, userCookieValue, userCookieOptions);

        // Clear state
        response.cookies.delete('oauth_state');

        return response;

    } catch (err: any) {
        console.error("Auth Callback Error Details:", err);
        console.error("Stack:", err.stack);
        return NextResponse.redirect(new URL(`/?error=server_error&details=${encodeURIComponent(err.message)}`, req.url));
    }
}
