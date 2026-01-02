
const baseUrl = 'http://localhost:3001';

async function testBackend() {
    console.log('🧪 Testing Backend API Paths...\n');

    // Test 1: Read Docs
    console.log('1️⃣ Testing GET /api/read-docs...');
    try {
        const res = await fetch(`${baseUrl}/api/read-docs`);
        const data = await res.json();
        if (res.ok && data.files && data.files.length > 0) {
            console.log('✅ Success: Found files:', data.files.map(f => f.path).join(', '));
        } else {
            console.error('❌ Failed:', data);
        }
    } catch (e) {
        console.error('❌ Error fetching read-docs:', e.message);
    }

    // Test 2: Write Doc
    console.log('\n2️⃣ Testing POST /api/write-doc...');
    try {
        const testContent = '# Test Document\n\nThis is a test file created by the backend tester.';
        const res = await fetch(`${baseUrl}/api/write-doc`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ filePath: 'docs/test-generated.md', content: testContent })
        });
        const data = await res.json();
        if (res.ok && data.success) {
            console.log('✅ Success: Written to docs/test-generated.md');
        } else {
            console.error('❌ Failed:', data);
        }
    } catch (e) {
        console.error('❌ Error writing doc:', e.message);
    }

    // Test 3: Verify Write
    console.log('\n3️⃣ Verifying Write...');
    try {
        const res = await fetch(`${baseUrl}/api/read-docs`);
        const data = await res.json();
        const found = data.files.find(f => f.path === 'docs/test-generated.md');
        if (found) {
            console.log('✅ Verification Success: File exists and is readable.');
        } else {
            console.error('❌ Verification Failed: File not found in list.');
        }
    } catch (e) {
        console.error('❌ Error verifying:', e.message);
    }
}

// Wait for server to boot?
setTimeout(testBackend, 2000);
