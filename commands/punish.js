const fs = require('fs');
const path = require('path');
const { EmbedBuilder } = require('discord.js');
const { logAction } = require('../utils/logAction');
const { getEmbed } = require('../config/embedConfig'); // ✅ Centralized embed loader
const { isPunished, markPunished } = require('../utils/punishedUsers'); // ✅ Shared memory protection

const offensesPath = path.join(__dirname, '../data/offenses.json');

/**
 * Load offense data from file.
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
 * Save offense data to file.
 */
function saveOffenses(offenses) {
    try {
        fs.writeFileSync(offensesPath, JSON.stringify(offenses, null, 2));
    } catch (err) {
        console.error('[PUNISH] Failed to save offenses.json:', err);
    }
}

/**
 * Increment offense count for a user and optionally update reason.
 */
function incrementOffense(userId, reason = 'No reason provided') {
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
 * Progressive punishment system: Timeout → Kick → Ban
 * ✅ Now prevents double punishment using shared memory
 */
async function punishUser(client, message, userId, actionOverride = null) {
    if (isPunished(userId)) {
        console.log(`[PUNISH] Skipping punishment for ${userId} (already punished recently)`);
        return;
    }

    markPunished(userId, 5000); // ✅ Prevent repeat punishments for 5 seconds

    const offenses = loadOffenses();
    const userData = offenses[userId] || { offenses: 0, lastReason: '' };
    const offenseCount = userData.offenses;

    const member = message.guild.members.cache.get(userId);
    if (!member || member.user.bot) return; // Ignore bots or missing users

    try {
        let reason = '';
        let action = actionOverride;

        if (!actionOverride) {
            // Determine punishment based on offense count
            if (offenseCount === 1) action = 'timeout';
            else if (offenseCount === 2) action = 'kick';
            else action = 'ban';
        }

        let embedConfig = null;

        switch (action) {
            case 'timeout':
                reason = 'Timed out for spam offense';
                await member.timeout(10 * 60 * 1000, reason);

                embedConfig = getEmbed('punish.timeout');
                if (embedConfig) {
                    const embed = new EmbedBuilder()
                        .setTitle(embedConfig.title || '⏳ User Timed Out')
                        .setDescription(embedConfig.description.replace('{user}', member.user.tag))
                        .setColor(embedConfig.color || 15105570);
                    await message.channel.send({ embeds: [embed] });
                } else {
                    await message.channel.send(`⏳ **${member.user.tag}** has been timed out.`);
                }
                break;

            case 'kick':
                reason = 'Kicked for repeated spam offenses';
                await member.kick(reason);

                embedConfig = getEmbed('punish.kick');
                if (embedConfig) {
                    const embed = new EmbedBuilder()
                        .setTitle(embedConfig.title || '👢 User Kicked')
                        .setDescription(embedConfig.description.replace('{user}', member.user.tag))
                        .setColor(embedConfig.color || 15105570);
                    await message.channel.send({ embeds: [embed] });
                } else {
                    await message.channel.send(`👢 **${member.user.tag}** has been kicked.`);
                }
                break;

            case 'ban':
                reason = 'Banned for multiple spam offenses';
                await member.ban({ reason });

                embedConfig = getEmbed('punish.ban');
                if (embedConfig) {
                    const embed = new EmbedBuilder()
                        .setTitle(embedConfig.title || '🔨 User Banned')
                        .setDescription(embedConfig.description.replace('{user}', member.user.tag))
                        .setColor(embedConfig.color || 15548997);
                    await message.channel.send({ embeds: [embed] });
                } else {
                    await message.channel.send(`🔨 **${member.user.tag}** has been banned.`);
                }
                break;

            default:
                console.warn(`[PUNISH] Unknown action: ${action}`);
                return;
        }

        // Update offenses.json with the last reason
        offenses[userId] = {
            offenses: offenseCount,
            lastReason: reason
        };
        saveOffenses(offenses);

        await logAction(message.guild, `${action.toUpperCase()} → **${member.user.tag}** (${reason})`, 'warn');

    } catch (err) {
        console.error('[PUNISH] Failed to punish user:', err);
        await logAction(message.guild, `❌ Failed to punish **${userId}**: ${err.message}`, 'error');
    }
}

module.exports = {
    punishUser,
    incrementOffense,
    loadOffenses,
    saveOffenses
};
