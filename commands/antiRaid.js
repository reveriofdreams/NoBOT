const { setOffense } = require('../utils/offenseHandler');
const { logAction } = require('../utils/logAction');
const embedConfig = require('../config/embedConfig.json'); // ✅ Direct import for simplicity

let raidThreshold = 5;
let timeWindow = 5000;
let userSpamData = {};

function monitorSpam(userId, message) {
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

function isRaid() {
    const activeSpammers = Object.keys(userSpamData).filter(
        userId => userSpamData[userId].length >= raidThreshold
    );
    return activeSpammers.length >= raidThreshold;
}

function getSpammers() {
    cleanupOldEntries();
    return Object.keys(userSpamData).filter(
        userId => userSpamData[userId].length >= raidThreshold
    );
}

function cleanupOldEntries() {
    const now = Date.now();
    for (const userId in userSpamData) {
        userSpamData[userId] = userSpamData[userId].filter(ts => now - ts <= timeWindow);
        if (userSpamData[userId].length === 0) {
            delete userSpamData[userId];
        }
    }
}

// ✅ UPDATED handleRaid — uses embedConfig.json for messages
async function handleRaid(guild, client, channel) {
    try {
        const spammers = getSpammers();
        if (spammers.length === 0) {
            await channel.send(embedConfig.raid?.noRaidDetected || 'No active raiders detected.');
            return;
        }

        let kicked = 0;
        for (const userId of spammers) {
            const member = await guild.members.fetch(userId).catch(() => null);
            if (member && member.kickable) {
                await member.kick('Auto-raid cleanup');
                kicked++;
            }
        }

        cleanupOldEntries();

        // ✅ Send editable embed-like message
        if (embedConfig.raid?.handled) {
            await channel.send(
                embedConfig.raid.handled
                    .replace('{kicked}', kicked)
                    .replace('{guild}', guild.name)
            );
        } else {
            await channel.send(`Raid handled. ${kicked} users have been removed.`);
        }

        logAction(guild, `Raid handled. ${kicked} raiders were removed.`, 'warn');
    } catch (err) {
        console.error('[ANTI-RAID] handleRaid failed:', err);
        await channel.send(embedConfig.raid?.error || 'Failed to handle raid. Check logs.');
    }
}

module.exports = {
    monitorSpam,
    isRaid,
    getSpammers,
    cleanupOldEntries,
    handleRaid
};
