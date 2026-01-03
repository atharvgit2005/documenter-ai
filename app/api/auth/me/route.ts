
import { NextResponse } from 'next/server';
import { parse, serialize } from 'cookie';
import { verifyToken } from '@/lib/auth/security';
import { connectToDatabase } from '@/lib/db';
import User from '@/lib/models/User';

export async function GET(req: Request) {
    const cookies = parse(req.headers.get('cookie') || '');
    const token = cookies['auth_token'];

    if (!token) {
        return NextResponse.json({ authenticated: false }, { status: 401 });
    }

    const payload = verifyToken(token);

    if (!payload) {
        // Token invalid/expired - clear it
        return NextResponse.json({ authenticated: false }, {
            status: 401,
            headers: { 'Set-Cookie': serialize('auth_token', '', { maxAge: -1, path: '/' }) }
        });
    }

    try {
        await connectToDatabase();
        const user = await User.findById(payload.userId).select('-githubAccessToken');

        if (!user) {
            return NextResponse.json({ authenticated: false }, { status: 401 });
        }

        return NextResponse.json({
            authenticated: true,
            user: {
                id: user._id,
                username: user.username,
                name: user.name,
                avatarUrl: user.avatarUrl,
                email: user.email
            }
        });

    } catch (e) {
        return NextResponse.json({ error: "Server error" }, { status: 500 });
    }
}
