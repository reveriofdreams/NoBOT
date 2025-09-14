const fs = require('fs');
const path = require('path');
const settingsPath = path.join(__dirname, '../data/guildSettings.json');

function loadSettings() {
    if (!fs.existsSync(settingsPath)) return {};
    return JSON.parse(fs.readFileSync(settingsPath));
}

function saveSettings(data) {
    fs.writeFileSync(settingsPath, JSON.stringify(data, null, 2));
}

module.exports = {
    getGuildSettings(guildId) {
        const settings = loadSettings();
        return settings[guildId] || {};
    },

    setGuildSetting(guildId, key, value) {
        const settings = loadSettings();
        if (!settings[guildId]) settings[guildId] = {};
        settings[guildId][key] = value;
        saveSettings(settings);
    },

    toggleRaidMode(guildId, state) {
        const settings = loadSettings();
        if (!settings[guildId]) settings[guildId] = {};
        settings[guildId].raidMode = state;
        saveSettings(settings);
    },

    isRaidModeEnabled(guildId) {
        const settings = loadSettings();
        return settings[guildId]?.raidMode || false;
    }
};
