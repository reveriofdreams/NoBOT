const fs = require('fs');
const path = require('path');
const { setOffense } = require('../utils/offenseHandler');
const { logAction } = require('../utils/logAction');
const { getEmbed } = require('../config/embedConfig');
const { EmbedBuilder } = require('discord.js');
const { isPunished, markPunished } = require('../utils/punishedUsers');

const guildSettingsPath = path.join(__dirname, '../data/guildSettings.json');
let userSpamData = {};

/**
 * Load guild-specific anti-raid settings
 */
function getGuildSettings(guildId) {
    if (!fs.existsSync(guildSettingsPath)) return { raidThreshold: 5, timeWindow: 5000 };

    try {
        const data = JSON.parse(fs.readFileSync(guildSettingsPath, 'utf8'));
        return data[guildId]?.antiRaid || { raidThreshold: 5, timeWindow: 5000 };
    } catch (err) {
        console.error('[ANTI-RAID] Failed to read guildSettings.json:', err);
        return { raidThreshold: 5, timeWindow: 5000 };
    }
}

/**
 * Monitor spam activity for a user and detect raid-like behavior
 */
function monitorSpam(userId, message) {
    const { raidThreshold, timeWindow } = getGuildSettings(message.guild.id);
    const now = Date.now();

    if (!userSpamData[userId]) {
        userSpamData[userId] = [];
    }

    userSpamData[userId].push(now);
    userSpamData[userId] = userSpamData[userId].filter(ts => now - ts <= timeWindow);

    if (userSpamData[userId].length >= raidThreshold) {
        setOffense(userId, 'Spam');
        logAction(message.guild, `Raid-like spam detected from ${message.author.tag}`, 'warn');
        return true;
    }
    return false;
}

function isRaid(guildId) {
    const { raidThreshold, timeWindow } = getGuildSettings(guildId);
    cleanupOldEntries(timeWindow);

    const activeSpammers = Object.keys(userSpamData).filter(
        userId => userSpamData[userId].length >= raidThreshold
    );
    return activeSpammers.length >= raidThreshold;
}

function getSpammers(guildId) {
    const { raidThreshold, timeWindow } = getGuildSettings(guildId);
    cleanupOldEntries(timeWindow);

    return Object.keys(userSpamData).filter(
        userId => userSpamData[userId].length >= raidThreshold
    );
}

function cleanupOldEntries(timeWindow = 5000) {
    const now = Date.now();
    for (const userId in userSpamData) {
        userSpamData[userId] = userSpamData[userId].filter(ts => now - ts <= timeWindow);
        if (userSpamData[userId].length === 0) {
            delete userSpamData[userId];
        }
    }
}

/**
 * Automatically handle raid by kicking users who triggered spam threshold
 */
async function handleRaid(guild, client, channel) {
    try {
        const spammers = getSpammers(guild.id);

        if (spammers.length === 0) {
            const embedCfg = getEmbed('antiRaid.noRaiders');
            if (embedCfg) {
                await channel.send({
                    embeds: [new EmbedBuilder()
                        .setTitle(embedCfg.title)
                        .setDescription(embedCfg.description)
                        .setColor(embedCfg.color)]
                });
            } else {
                await channel.send('No active raiders detected.');
            }
            return;
        }

        let kicked = 0;
        for (const userId of spammers) {
            if (isPunished(userId)) {
                console.log(`[ANTI-RAID] Skipping punishment for ${userId} (recently punished)`);
                continue;
            }

            markPunished(userId, 5000); // ✅ 5-second cooldown to prevent double-kicks

            const member = await guild.members.fetch(userId).catch(() => null);
            if (member && member.kickable) {
                try {
                    await member.kick('Auto-raid cleanup');
                    kicked++;
                    await logAction(guild, `KICK → **${member.user.tag}** (Raid cleanup)`, 'warn');
                } catch (err) {
                    console.error(`[ANTI-RAID] Failed to kick ${userId}:`, err);
                    await logAction(guild, `❌ Failed to kick **${userId}** during raid cleanup`, 'error');
                }
            }
        }

        cleanupOldEntries();

        const embedCfg = getEmbed('antiRaid.raidHandled');
        if (embedCfg) {
            await channel.send({
                embeds: [new EmbedBuilder()
                    .setTitle(embedCfg.title)
                    .setDescription(embedCfg.description.replace('{count}', kicked))
                    .setColor(embedCfg.color)]
            });
        } else {
            await channel.send(`Raid handled. ${kicked} users have been removed.`);
        }

    } catch (err) {
        console.error('[ANTI-RAID] handleRaid failed:', err);
        const embedCfg = getEmbed('antiRaid.raidError');
        if (embedCfg) {
            await channel.send({
                embeds: [new EmbedBuilder()
                    .setTitle(embedCfg.title)
                    .setDescription(embedCfg.description)
                    .setColor(embedCfg.color)]
            });
        } else {
            await channel.send('Failed to handle raid. Check logs.');
        }
    }
}

module.exports = {
    monitorSpam,
    isRaid,
    getSpammers,
    cleanupOldEntries,
    handleRaid
};
