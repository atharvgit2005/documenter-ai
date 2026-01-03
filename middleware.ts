import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
    // Check for the presence of the encrypted GitHub token cookie OR header
    const ghTokenCookie = request.cookies.get('gh_access_token');
    const ghTokenHeader = request.headers.get('x-github-token');

    const isAuthenticated = !!ghTokenCookie || !!ghTokenHeader;

    // Define protected paths
    const protectedPaths = ['/terminal', '/editor', '/api/read-docs', '/api/write-doc', '/api/github'];

    const isProtected = protectedPaths.some(path => request.nextUrl.pathname.startsWith(path));

    if (isProtected) {
        // If no token cookie, return 401
        if (!isAuthenticated) {
            // If it's an API route, return JSON error
            if (request.nextUrl.pathname.startsWith('/api/')) {
                return NextResponse.json({ error: 'Unauthorized: No active session' }, { status: 401 });
            }
            // If it's a page, redirect to keys/login (or show unauthorized)
            // For now, nextjs middleware redirect is robust
            return NextResponse.redirect(new URL('/', request.url));
        }
    }

    return NextResponse.next();
}

export const config = {
    matcher: [
        '/terminal/:path*',
        '/editor/:path*',
        '/api/:path*'
    ],
};
