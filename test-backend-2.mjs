
const baseUrl = 'http://localhost:3001';

async function testBackend() {
    console.log('🧪 Testing Backend API Paths (Round 2)...\n');

    // Test 4: Chat (Expected Failure due to no key)
    console.log('4️⃣ Testing POST /api/chat (Expect config error)...');
    try {
        const res = await fetch(`${baseUrl}/api/chat`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ messages: [{ role: 'user', content: 'Hello' }] })
        });
        const data = await res.json();
        if (res.status === 500 && data.error && data.error.includes('GEMINI_API_KEY')) {
            console.log('✅ Success: Correctly handled missing API Key.');
        } else if (res.ok) {
            console.log('⚠️ Unexpected Success: Did you set the key? content:', data.content);
        } else {
            console.error('❌ Unexpected Error:', data);
        }
    } catch (e) {
        console.error('❌ Error testing chat:', e.message);
    }

    // Test 5: GitHub Sync (Expected Failure due to no key)
    console.log('\n5️⃣ Testing POST /api/github-sync (Expect config error)...');
    try {
        const res = await fetch(`${baseUrl}/api/github-sync`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ commitMessage: 'Test sync' })
        });
        const data = await res.json();
        if (res.status === 500 && data.error && data.error.includes('Missing GitHub')) {
            console.log('✅ Success: Correctly handled missing GitHub config.');
        } else {
            console.error('❌ Unexpected response:', data);
        }
    } catch (e) {
        console.error('❌ Error testing github-sync:', e.message);
    }
}

testBackend();
