
import { NextResponse } from 'next/server';

export async function POST(req: Request) {
    try {
        const { files } = await req.json();

        if (!files || !Array.isArray(files)) {
            return NextResponse.json({ error: "Files are required" }, { status: 400 });
        }

        const apiKey = process.env.ANVIL_API_KEY || req.headers.get('x-anvil-key');

        if (!apiKey) {
            return NextResponse.json({ error: "Missing Anvil API Key" }, { status: 401 });
        }

        // Construct Basic Auth Header
        // API Key acts as username, password is empty.
        const auth = Buffer.from(`${apiKey}:`).toString('base64');

        // Construct JSON Payload for Anvil Markdown->PDF
        const pdfData = {
            title: "Project Documentation",
            data: [] as any[]
        };

        files.forEach((file: any) => {
            const safeContent = file.content || "(No Content)";

            pdfData.data.push({
                heading: `File: ${file.path}`,
                fontSize: 14,
                textColor: "#2563eb"
            });

            pdfData.data.push({
                content: safeContent,
                fontSize: 10,
                fontFamily: "Courier",
                textColor: "#333333"
            });
        });

        console.log("Sending Fetch to Anvil...");

        const response = await fetch('https://app.useanvil.com/api/v1/generate-pdf', {
            method: 'POST',
            headers: {
                'Authorization': `Basic ${auth}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(pdfData)
        });

        if (response.ok) {
            const arrayBuffer = await response.arrayBuffer();
            const buffer = Buffer.from(arrayBuffer);

            return new NextResponse(buffer, {
                status: 200,
                headers: {
                    'Content-Type': 'application/pdf',
                    'Content-Disposition': 'attachment; filename="documentation.pdf"'
                }
            });
        } else {
            const errorText = await response.text();
            console.error("Anvil API Error:", response.status, errorText);

            let errorJson = { message: errorText };
            try { errorJson = JSON.parse(errorText); } catch (e) { }

            return NextResponse.json({
                error: "Anvil Generation Failed",
                details: errorJson,
                status: response.status
            }, { status: response.status });
        }

    } catch (error: any) {
        console.error("Route Error:", error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
