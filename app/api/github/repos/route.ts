
import { NextResponse } from 'next/server';
import { Octokit } from 'octokit';
import { getAuthenticatedToken } from '@/lib/server/auth';

export async function GET(req: Request) {
    const token = await getAuthenticatedToken(req);

    if (!token) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    try {
        const octokit = new Octokit({ auth: token });
        const { data } = await octokit.rest.repos.listForAuthenticatedUser({
            sort: 'updated',
            per_page: 100,
            visibility: 'all',
            affiliation: 'owner,collaborator,organization_member'
        });

        // Filter for relevant fields
        const repos = data.map((repo: any) => ({
            id: repo.id,
            name: repo.name,
            full_name: repo.full_name,
            private: repo.private,
            updated_at: repo.updated_at
        }));

        return NextResponse.json({ repos });

    } catch (e: any) {
        console.error("Fetch Repos Error", e);
        return NextResponse.json({ error: e.message }, { status: 500 });
    }
}
