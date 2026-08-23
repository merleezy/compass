import mongoose, { Schema } from 'mongoose';
import type { IUser } from '../types/models.js';

// Exported so the auth controller validates request bodies against the same
// pattern the schema enforces.
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const userSchema = new Schema<IUser>(
  {
    // The unique constraint doubles as duplicate-registration detection:
    // inserting a second user with the same email fails with MongoDB error
    // code 11000.
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: EMAIL_PATTERN,
    },

    displayName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 50,
    },

    // Only the bcrypt hash is stored. `select: false` keeps the hash out of
    // every query result unless a query explicitly opts in with
    // `.select('+passwordHash')`, so an accidental `res.json(user)` can
    // never leak credential material.
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
  },
  {
    timestamps: true,
  },
);

export default mongoose.model<IUser>('User', userSchema);
