const { logAction } = require('../utils/logAction');
const { incrementOffense } = require('../utils/punish');
const { cleanupOldEntries } = require('../utils/antiRaid');

let recentJoins = []; // store timestamps of joins
const joinWindow = 5000; // 5 seconds
const joinThreshold = 5; // 5 users in joinWindow → suspicious

module.exports = {
    name: 'guildMemberAdd',
    async execute(member, client) {
        const now = Date.now();

        // Track join timestamps
        recentJoins.push(now);
        recentJoins = recentJoins.filter(ts => now - ts <= joinWindow);

        if (recentJoins.length >= joinThreshold) {
            // Pre-flag all recent joiners
            for (const joinTime of recentJoins) {
                try {
                    incrementOffense(member.id, 'Suspicious join (possible raid)');
                } catch (err) {
                    console.error(`[GUILDMEMBERADD] Failed to flag ${member.id}:`, err);
                }
            }

            await logAction(
                member.guild,
                `🚨 **Possible Join Raid Detected!** ${recentJoins.length} members joined within ${joinWindow / 1000}s.`,
                'warn'
            );
        }

        // Optional: clean old spam data so we don't bloat memory
        cleanupOldEntries();
    }
};
