module.exports = {
    BOT_PREFIX: '!', // only needed if you use prefix commands
    RAID_THRESHOLD: 5, // spam messages per user to count as spam
    RAID_TIME_WINDOW: 5000, // ms (5s)
    MASS_JOIN_THRESHOLD: 5, // members joined within 30s
    RAID_MODE_DEFAULT: false, // global fallback if no guild setting exists
    TIMEOUT_DURATION: 10 * 60 * 1000, // 10 minutes
};
