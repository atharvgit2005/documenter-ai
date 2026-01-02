
import { GoogleGenerativeAI } from '@google/generative-ai';
import { CacheManager } from './cache-manager';

const MODELS = {
    HIGH_REASONING: 'gemini-1.5-pro-latest',
    FAST: 'gemini-1.5-flash-latest'
};

const cacheManager = new CacheManager();

interface EngineOptions {
    apiKey: string;
    modelPreference?: 'high' | 'fast';
}

export class DocumentEngine {
    private genAI: GoogleGenerativeAI;

    constructor(apiKey: string) {
        this.genAI = new GoogleGenerativeAI(apiKey);
    }

    private async sleep(ms: number) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    /**
     * Exponential Backoff with Jitter
     */
    private async callWithBackoff<T>(
        fn: () => Promise<T>,
        retries = 3,
        baseDelay = 1000
    ): Promise<T> {
        try {
            return await fn();
        } catch (error: any) {
            if (retries <= 0) throw error;

            // Check if 429 (Rate Limit) or 503 (Overloaded)
            const isTransient = error.response?.status === 429 || error.status === 429 || error.response?.status === 503;

            if (isTransient) {
                const jitter = Math.random() * 200;
                const delay = baseDelay * Math.pow(2, 3 - retries) + jitter;
                console.warn(`[Transient Error] Retrying in ${Math.round(delay)}ms...`);
                await this.sleep(delay);
                return this.callWithBackoff(fn, retries - 1, baseDelay);
            }

            throw error;
        }
    }

    /**
     * Smart processing that handles caching, chunking, and fallbacks.
     */
    public async analyzeCode(
        filePath: string,
        content: string,
        prompt: string = "Explain this code in technical detail."
    ): Promise<string> {

        // 1. Check Cache (DP Step)
        const cached = cacheManager.get(filePath, content);
        if (cached) return cached;

        // 2. Try High-Reasoning Model
        try {
            console.log(`[Analyzing] ${filePath} using ${MODELS.HIGH_REASONING}`);
            const result = await this.generateWithModel(MODELS.HIGH_REASONING, content, prompt);
            cacheManager.set(filePath, content, result, MODELS.HIGH_REASONING);
            return result;
        } catch (error: any) {
            console.warn(`[Fallback] Primary model failed for ${filePath}. Reason: ${error.message}`);

            // 3. Fallback to Fast Model
            // If error was "Token Limit Exceeded" (usually 400), we Chunk.
            // But for now, let's try the Fast model which often has higher throughput or just handles it differently,
            // or if it's a reasoning timeout.

            try {
                console.log(`[Fallback] Switching to ${MODELS.FAST}`);
                const result = await this.generateWithModel(MODELS.FAST, content, prompt);
                cacheManager.set(filePath, content, result, MODELS.FAST);
                return result;
            } catch (fallbackError) {
                console.error(`[Fatal] All models failed for ${filePath}`);
                return "Error: Unable to analyze this file due to model limitations.";
            }
        }
    }

    private async generateWithModel(modelName: string, content: string, userPrompt: string): Promise<string> {
        // Handle "Context Window" limitations by chunking if content is MASSIVE (naive estimate)
        // Gemini 1.5 has 1M-2M context, so manual chunking is rarely needed unless file is > 5MB text.
        // We will implement a simplified check here.
        if (content.length > 3000000) { // Safety buffer, 1 char ~= 0.25 tokens? 
            return this.chunkAndSummarize(modelName, content, userPrompt);
        }

        const model = this.genAI.getGenerativeModel({ model: modelName });

        return this.callWithBackoff(async () => {
            const result = await model.generateContent([
                `File: ${content}`,
                `Task: ${userPrompt}`
            ]);
            return result.response.text();
        });
    }

    /**
     * Map-Reduce style chunking for massive files
     */
    private async chunkAndSummarize(modelName: string, content: string, prompt: string): Promise<string> {
        console.log("Context too large. Splitting...");
        const chunks = content.match(/[\s\S]{1,100000}/g) || [];
        const summaries = [];

        for (const chunk of chunks) {
            const summary = await this.generateWithModel(modelName, chunk, "Summarize this logic block briefly.");
            summaries.push(summary);
        }

        // Final Reduce
        return this.generateWithModel(modelName, summaries.join("\n\n"), "Combine these summaries into a final documentation: " + prompt);
    }
}
