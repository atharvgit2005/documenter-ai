
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

interface CacheEntry {
    hash: string;
    documentation: string;
    modelUsed: string;
    timestamp: number;
}

interface CacheStore {
    [filePath: string]: CacheEntry;
}

export class CacheManager {
    private cachePath: string;
    private cache: CacheStore;

    constructor() {
        this.cachePath = path.join(process.cwd(), '.doc_cache.json');
        this.cache = this.loadCache();
    }

    private loadCache(): CacheStore {
        if (fs.existsSync(this.cachePath)) {
            try {
                return JSON.parse(fs.readFileSync(this.cachePath, 'utf-8'));
            } catch (e) {
                console.error("Failed to load cache", e);
                return {};
            }
        }
        return {};
    }

    private saveCache() {
        try {
            fs.writeFileSync(this.cachePath, JSON.stringify(this.cache, null, 2));
        } catch (e) {
            console.error("Failed to save cache", e);
        }
    }

    public generateHash(content: string): string {
        return crypto.createHash('sha256').update(content).digest('hex');
    }

    public get(filePath: string, currentContent: string): string | null {
        const entry = this.cache[filePath];
        if (!entry) return null;

        const currentHash = this.generateHash(currentContent);
        if (entry.hash === currentHash) {
            console.log(`[Cache Hit] ${filePath}`);
            return entry.documentation;
        }

        return null; // Cache stale or missing
    }

    public set(filePath: string, content: string, documentation: string, modelUsed: string) {
        this.cache[filePath] = {
            hash: this.generateHash(content),
            documentation,
            modelUsed,
            timestamp: Date.now()
        };
        this.saveCache();
    }
}
