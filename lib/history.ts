
import fs from 'fs';
import path from 'path';

const HISTORY_FILE = path.join(process.cwd(), 'history.json');

export interface HistoryEntry {
    id: string;
    timestamp: string;
    prompt: string; // We might not have the prompt in the write-doc call... 
    // Wait, write-doc only receives filePath and content. It doesn't know the prompt.
    // We might need to pass the prompt or reasoning to write-doc, OR just log what file was changed.
    // The requirements said: "Original User Prompt, AI's Reasoning/Plan".
    // The 'toolCall' arguments usually don't have the prompt.
    // To strictly follow this, the frontend (ChatInterface) needs to pass the last user message along with the tool confirmation?
    // Or the "write-doc" endpoint should take extra metadata.
    action: string;
    fileChanged: string;
    summary?: string;
}

export function addToHistory(entry: HistoryEntry) {
    try {
        let history: HistoryEntry[] = [];
        if (fs.existsSync(HISTORY_FILE)) {
            const data = fs.readFileSync(HISTORY_FILE, 'utf-8');
            try {
                history = JSON.parse(data);
            } catch (e) {
                history = [];
            }
        }
        history.push(entry);
        fs.writeFileSync(HISTORY_FILE, JSON.stringify(history, null, 2));
    } catch (error) {
        console.error("Failed to write history:", error);
    }
}

export function getHistory(): HistoryEntry[] {
    try {
        if (fs.existsSync(HISTORY_FILE)) {
            const data = fs.readFileSync(HISTORY_FILE, 'utf-8');
            return JSON.parse(data);
        }
    } catch (e) {
        console.error("Failed to read history", e);
    }
    return [];
}
