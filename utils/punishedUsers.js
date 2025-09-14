// utils/punishedUsers.js
// ✅ Shared memory for punished users across ALL modules

const punishedUsers = new Set();

/**
 * Mark user as punished for a short duration to avoid double punishment.
 */
function markPunished(userId, durationMs = 5000) {
    punishedUsers.add(userId);
    setTimeout(() => punishedUsers.delete(userId), durationMs);
}

/**
 * Check if user is already marked as punished.
 */
function isPunished(userId) {
    return punishedUsers.has(userId);
}

module.exports = {
    punishedUsers,
    markPunished,
    isPunished
};
