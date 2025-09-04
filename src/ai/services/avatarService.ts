'use server';
/**
 * @fileOverview A simulated server-side service for managing user avatars.
 * This acts as a mock database for avatar storage.
 *
 * - saveAvatar - Stores a user's avatar.
 * - getAvatar - Retrieves a user's avatar.
 */

// In-memory "database" to store avatars.
// In a real application, this would be replaced with a proper database
// or file storage service like Firebase Storage or Google Cloud Storage.
const avatarDatabase: Record<string, string> = {};

/**
 * Saves a user's avatar to the database.
 * @param userId The ID of the user.
 * @param avatarDataUri The avatar image as a Base64 encoded Data URI.
 * @returns A promise that resolves when the avatar is saved.
 */
export async function saveAvatar(userId: string, avatarDataUri: string): Promise<{ success: true }> {
  console.log(`Saving avatar for user: ${userId}`);
  avatarDatabase[userId] = avatarDataUri;
  return { success: true };
}

/**
 * Retrieves a user's avatar from the database.
 * @param userId The ID of the user.
 * @returns A promise that resolves with the avatar Data URI or null if not found.
 */
export async function getAvatar(userId: string): Promise<string | null> {
  console.log(`Fetching avatar for user: ${userId}`);
  return avatarDatabase[userId] || null;
}
