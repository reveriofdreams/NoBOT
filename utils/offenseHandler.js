const fs = require('fs');
const path = require('path');
const offensesPath = path.join(__dirname, '../data/offenses.json');

/**
 * Load offenses from file
 */
function loadOffenses() {
    if (!fs.existsSync(offensesPath)) return {};
    try {
        return JSON.parse(fs.readFileSync(offensesPath, 'utf8'));
    } catch (err) {
        console.error('[OFFENSE HANDLER] Failed to load offenses.json:', err);
        return {};
    }
}

/**
 * Save offenses to file
 */
function saveOffenses(data) {
    try {
        fs.writeFileSync(offensesPath, JSON.stringify(data, null, 2));
    } catch (err) {
        console.error('[OFFENSE HANDLER] Failed to save offenses.json:', err);
    }
}

/**
 * Set an offense for a user (increments their offense count).
 * @param {string} userId - Discord user ID
 * @param {string} reason - Reason for offense (e.g., "Spam")
 * @returns {number} - Updated offense count
 */
function setOffense(userId, reason = 'Unknown') {
    const offenses = loadOffenses();

    if (!offenses[userId]) {
        offenses[userId] = { offenses: 0, lastReason: '' };
    }

    offenses[userId].offenses += 1;
    offenses[userId].lastReason = reason;

    saveOffenses(offenses);
    return offenses[userId].offenses;
}

/**
 * Get a user's offense data.
 * @param {string} userId - Discord user ID
 * @returns {{offenses: number, lastReason: string}|null}
 */
function getOffense(userId) {
    const offenses = loadOffenses();
    return offenses[userId] || null;
}

/**
 * Reset a user's offense count to 0.
 * @param {string} userId - Discord user ID
 */
function resetOffense(userId) {
    const offenses = loadOffenses();
    if (offenses[userId]) {
        offenses[userId].offenses = 0;
        offenses[userId].lastReason = '';
        saveOffenses(offenses);
    }
}

/**
 * Get all offense records.
 * @returns {Object} - Entire offenses.json object
 */
function getAllOffenses() {
    return loadOffenses();
}

module.exports = {
    setOffense,
    getOffense,
    resetOffense,
    getAllOffenses,
    loadOffenses,
    saveOffenses
};
