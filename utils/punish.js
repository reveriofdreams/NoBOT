const fs = require('fs');
const path = require('path');
const { logAction } = require('../utils/logAction');
const { isPunished, markPunished } = require('../utils/punishedUsers');

const offensesPath = path.join(__dirname, '../data/offenses.json');
const embedConfigPath = path.join(__dirname, '../config/configEmbed.json');

let embedConfig = loadEmbedConfig();

/**
 * Load embed configuration dynamically
 */
function loadEmbedConfig() {
    if (!fs.existsSync(embedConfigPath)) {
        console.warn('[PUNISH] configEmbed.json not found, using fallback.');
        return {};
    }
    try {
        return JSON.parse(fs.readFileSync(embedConfigPath, 'utf8'));
    } catch (err) {
        console.error('[PUNISH] Failed to load configEmbed.json:', err);
        return {};
    }
}

// ✅ WATCH FOR CONFIG CHANGES AND AUTO-RELOAD
fs.watchFile(embedConfigPath, () => {
    console.log('[PUNISH] Reloading configEmbed.json...');
    embedConfig = loadEmbedConfig();
});

/**
 * Load offense data from file
 */
function loadOffenses() {
    if (!fs.existsSync(offensesPath)) return {};
    try {
        return JSON.parse(fs.readFileSync(offensesPath, 'utf8'));
    } catch (err) {
        console.error('[PUNISH] Failed to read offenses.json:', err);
        return {};
    }
}

/**
 * Save offense data to file
 */
function saveOffenses(offenses) {
    try {
        fs.writeFileSync(offensesPath, JSON.stringify(offenses, null, 2));
    } catch (err) {
        console.error('[PUNISH] Failed to save offenses.json:', err);
    }
}

/**
 * Increment offense count for a user and optionally update reason
 */
function incrementOffense(userId, reason = 'No reason provided') {
    const offenses = loadOffenses();

    if (!offenses[userId]) offenses[userId] = { offenses: 0, lastReason: '' };

    offenses[userId].offenses += 1;
    offenses[userId].lastReason = reason;

    saveOffenses(offenses);
    return offenses[userId].offenses;
}

/**
 * Get embed configuration for a given path (dot notation)
 * Example: getEmbed('punish.timeout')
 */
function getEmbed(pathStr) {
    if (!embedConfig) return {};
    const keys = pathStr.split('.');
    return keys.reduce((obj, key) => (obj && obj[key] !== undefined ? obj[key] : {}), embedConfig);
}

/**
 * Main punishment handler
 * Progressive punishment: Timeout → Kick → Ban
 */
async function punishUser(client, message, userId, actionOverride = null) {
    if (isPunished(userId)) {
        console.log(`[PUNISH] Skipping duplicate punishment for ${userId}`);
        return;
    }

    // Mark as punished for 5s to prevent spam punishment loop
    markPunished(userId, 5000);

    const offenses = loadOffenses();
    const userData = offenses[userId] || { offenses: 0, lastReason: '' };
    const offenseCount = userData.offenses;

    const member = message.guild.members.cache.get(userId);
    if (!member || member.user.bot) return;

    try {
        let reason = '';
        let action = actionOverride;

        if (!actionOverride) {
            if (offenseCount === 1) action = 'timeout';
            else if (offenseCount === 2) action = 'kick';
            else action = 'ban';
        }

        // Get embed settings from config
        const config = getEmbed(`punish.${action}`);

        switch (action) {
            case 'timeout':
                reason = 'Timed out for spam offense';
                await member.timeout(10 * 60 * 1000, reason);
                break;
            case 'kick':
                reason = 'Kicked for repeated spam offenses';
                await member.kick(reason);
                break;
            case 'ban':
                reason = 'Banned for multiple spam offenses';
                await member.ban({ reason });
                break;
            default:
                console.warn(`[PUNISH] Unknown punishment action: ${action}`);
                return;
        }

        await message.channel.send({
            embeds: [
                {
                    title: config.title || `🔨 ${action.toUpperCase()}`,
                    description: (config.description || `{user} was ${action}ed.`)
                        .replace('{user}', member.user.tag),
                    color: config.color || 15105570
                }
            ]
        });

        offenses[userId] = { offenses: offenseCount, lastReason: reason };
        saveOffenses(offenses);

        await logAction(
            message.guild,
            `${action.toUpperCase()} → **${member.user.tag}** (${reason})`,
            action === 'ban' ? 'error' : 'warn'
        );
    } catch (err) {
        console.error('[PUNISH] Failed to punish user:', err);
        await logAction(message.guild, `❌ Failed to punish **${userId}**: ${err.message}`, 'error');
    }
}

module.exports = {
    punishUser,
    incrementOffense,
    loadOffenses,
    saveOffenses,
    getEmbed, // ✅ Exported for resetOffense.js and any other commands
};
