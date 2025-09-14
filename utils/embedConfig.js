const fs = require('fs');
const path = require('path');

const embedConfigPath = path.join(__dirname, '../config/configEmbed.json');
let embedConfig = loadEmbedConfig();

function loadEmbedConfig() {
    if (!fs.existsSync(embedConfigPath)) {
        console.warn('[CONFIG] configEmbed.json not found. Using empty object.');
        return {};
    }
    try {
        return JSON.parse(fs.readFileSync(embedConfigPath, 'utf8'));
    } catch (err) {
        console.error('[CONFIG] Failed to load configEmbed.json:', err);
        return {};
    }
}

// 🔄 Hot reload on file change
fs.watchFile(embedConfigPath, () => {
    console.log('[CONFIG] Detected changes in configEmbed.json – reloading...');
    embedConfig = loadEmbedConfig();
});

function getEmbed(pathString) {
    if (!pathString) return null;
    const parts = pathString.split('.');
    let obj = embedConfig;
    for (const part of parts) {
        if (!obj[part]) return null;
        obj = obj[part];
    }
    return obj;
}

module.exports = { getEmbed };
