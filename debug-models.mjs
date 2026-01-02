
const API_KEY = process.env.GEMINI_API_KEY;

async function listModels() {
    if (!API_KEY) {
        console.error("❌ No GEMINI_API_KEY found in environment.");
        // Attempt to read from .env.local manually since process.env might not be populated in this script context if not run via next/some loader
        // But for this script I'll assume we pass it or read it.
        // actually, let's just use the key provided in the chat history if this fails, or try to read the file.
        return;
    }

    console.log("🔍 Scanning for available Gemini models...");

    try {
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${API_KEY}`);
        const data = await response.json();

        if (data.error) {
            console.error("❌ API Error:", data.error.message);
            return;
        }

        if (!data.models) {
            console.error("❌ No models found in response.");
            return;
        }

        console.log(`✅ Found ${data.models.length} models. Available 'generateContent' models:`);

        const chatModels = data.models
            .filter(m => m.supportedGenerationMethods.includes('generateContent'))
            .map(m => m.name.replace('models/', '')); // Remove 'models/' prefix for cleaner reading

        chatModels.forEach(m => console.log(` - ${m}`));

    } catch (error) {
        console.error("❌ Network Error:", error.message);
    }
}

// Read .env.local manually to simulate environment
import fs from 'fs';
import path from 'path';

try {
    const envPath = path.resolve('.env.local');
    if (fs.existsSync(envPath)) {
        const envConfig = fs.readFileSync(envPath, 'utf-8');
        for (const line of envConfig.split('\n')) {
            const [key, value] = line.split('=');
            if (key && value && key.trim() === 'GEMINI_API_KEY') {
                process.env.GEMINI_API_KEY = value.trim();
                break;
            }
        }
    }
} catch (e) { }

listModels();
