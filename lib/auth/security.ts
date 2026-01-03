
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-do-not-use-in-prod';
const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || 'dev-key-32-bytes-long-Must-Be-Change';
// Note: In prod, ensure ENCRYPTION_KEY is exactly 32 chars (256 bits) for aes-256-cbc

// --- State Generation ---
export function generateState(): string {
    return uuidv4();
}

// --- Encryption (AES-256-CBC) ---
const IV_LENGTH = 16;

export function encrypt(text: string): string {
    if (!text) return '';
    const iv = crypto.randomBytes(IV_LENGTH);
    // Ensure key is appropriate length. Just truncating/padding for dev safety if user messed up env.
    // In strict mode, throw error.
    let key = Buffer.from(ENCRYPTION_KEY);
    if (key.length !== 32) {
        // Ideally hash it to get 32 bytes
        key = crypto.createHash('sha256').update(String(ENCRYPTION_KEY)).digest();
    }

    const cipher = crypto.createCipheriv('aes-256-cbc', key, iv);
    let encrypted = cipher.update(text);
    encrypted = Buffer.concat([encrypted, cipher.final()]);
    return iv.toString('hex') + ':' + encrypted.toString('hex');
}

export function decrypt(text: string): string {
    if (!text) return '';
    try {
        const textParts = text.split(':');
        const iv = Buffer.from(textParts.shift()!, 'hex');
        const encryptedText = Buffer.from(textParts.join(':'), 'hex');

        let key = Buffer.from(ENCRYPTION_KEY);
        if (key.length !== 32) {
            key = crypto.createHash('sha256').update(String(ENCRYPTION_KEY)).digest();
        }

        const decipher = crypto.createDecipheriv('aes-256-cbc', key, iv);
        let decrypted = decipher.update(encryptedText);
        decrypted = Buffer.concat([decrypted, decipher.final()]);
        return decrypted.toString();
    } catch (e) {
        console.error("Decryption failed:", e);
        return "";
    }
}

// --- JWT ---
export function signToken(payload: object): string {
    return jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
}

export function verifyToken(token: string): any {
    try {
        return jwt.verify(token, JWT_SECRET);
    } catch (e) {
        return null;
    }
}
