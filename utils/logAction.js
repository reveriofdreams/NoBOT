// logAction.js
const { EmbedBuilder } = require('discord.js');
const fs = require('fs');
const path = require('path');

const guildSettingsPath = path.join(__dirname, '../data/guildSettings.json');
const embedConfigPath = path.join(__dirname, '../config/configEmbed.json');

let embedConfig = loadEmbedConfig();

/**
 * Load guild-specific settings
 */
function loadGuildSettings() {
    if (!fs.existsSync(guildSettingsPath)) return {};
    try {
        return JSON.parse(fs.readFileSync(guildSettingsPath, 'utf8'));
    } catch (err) {
        console.error('[LOGACTION] Failed to read guildSettings.json:', err);
        return {};
    }
}

/**
 * Load embed configuration dynamically
 */
function loadEmbedConfig() {
    if (!fs.existsSync(embedConfigPath)) {
        console.warn('[LOGACTION] configEmbed.json not found. Using fallback.');
        return {};
    }
    try {
        return JSON.parse(fs.readFileSync(embedConfigPath, 'utf8'));
    } catch (err) {
        console.error('[LOGACTION] Failed to read configEmbed.json:', err);
        return {};
    }
}

// ✅ Hot reload when config changes
fs.watchFile(embedConfigPath, () => {
    console.log('[LOGACTION] Detected changes in configEmbed.json – reloading...');
    embedConfig = loadEmbedConfig();
});

/**
 * Sends a formatted log message to the configured log channel
 * @param {Guild} guild - The guild where the log should be sent
 * @param {string} message - The message to log
 * @param {"info"|"warn"|"error"|"config"} type - Log type
 */
async function logAction(guild, message, type = 'info') {
    const settings = loadGuildSettings();
    const guildConfig = settings[guild.id] || {};
    const logChannelId = guildConfig.logChannel;

    // ✅ Get config-defined style if exists
    const configEntry = embedConfig.logs?.[type] || {};

    const embed = new EmbedBuilder()
        .setDescription(message)
        .setTimestamp()
        .setColor(configEntry.color || getDefaultColor(type))
        .setTitle(configEntry.title || getDefaultTitle(type));

    try {
        if (logChannelId) {
            const channel = guild.channels.cache.get(logChannelId);
            if (channel && channel.isTextBased()) {
                await channel.send({ embeds: [embed] });
                return;
            }
        }
        // Fallback: Log to console if channel is not set or invalid
        console.log(`[LOGACTION][${type.toUpperCase()}] ${message}`);
    } catch (err) {
        console.error('[LOGACTION] Failed to send log message:', err);
        console.log(`[LOGACTION][${type.toUpperCase()}] ${message}`);
    }
}

/**
 * Fallback colors if not defined in configEmbed.json
 */
function getDefaultColor(type) {
    switch (type) {
        case 'warn': return 0xf1c40f;
        case 'error': return 0xe74c3c;
        case 'config': return 0x3498db;
        default: return 0x2ecc71;
    }
}

/**
 * Fallback titles if not defined in configEmbed.json
 */
function getDefaultTitle(type) {
    switch (type) {
        case 'warn': return '⚠️ Warning';
        case 'error': return '❌ Error';
        case 'config': return '🔧 Configuration Change';
        default: return 'ℹ️ Info';
    }
}

module.exports = { logAction };
