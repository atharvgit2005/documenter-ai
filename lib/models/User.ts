
import mongoose, { Schema, Model, Document } from 'mongoose';

export interface IUser extends Document {
    githubId: number;
    username: string;
    email: string;
    name: string;
    avatarUrl: string;
    githubAccessToken: string; // Encrypted
    createdAt: Date;
    lastLoginAt: Date;
}

const UserSchema = new Schema<IUser>({
    githubId: { type: Number, required: true, unique: true },
    username: { type: String, required: true },
    email: { type: String },
    name: { type: String },
    avatarUrl: { type: String },
    githubAccessToken: { type: String, select: false }, // Do not return by default
    createdAt: { type: Date, default: Date.now },
    lastLoginAt: { type: Date, default: Date.now }
});

// Prevent compilation error if model already exists
const User: Model<IUser> = mongoose.models.User || mongoose.model<IUser>('User', UserSchema);

export default User;
