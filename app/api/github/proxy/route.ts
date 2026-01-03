
import { NextResponse } from 'next/server';
import { getAuthenticatedToken } from '@/lib/server/auth';
import { NextRequest } from 'next/server';

export async function GET(req: NextRequest) {
    const token = await getAuthenticatedToken(req);

    if (!token) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const path = req.nextUrl.searchParams.get('path');
    if (!path) {
        return NextResponse.json({ error: "Missing path" }, { status: 400 });
    }

    try {
        // Construct target URL
        // Ensure path starts with slash or not depending on join correctness
        const cleanPath = path.startsWith('/') ? path : `/${path}`;
        const url = `https://api.github.com${cleanPath}`;

        const ghRes = await fetch(url, {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Accept': 'application/vnd.github.v3+json',
                'User-Agent': 'Documenter-App'
            }
        });

        const data = await ghRes.json();

        return NextResponse.json(data, { status: ghRes.status });

    } catch (e: any) {
        return NextResponse.json({ error: e.message }, { status: 500 });
    }
}
