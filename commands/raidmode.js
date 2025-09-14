// commands/raidmode.js
const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const fs = require('fs');
const path = require('path');

const guildSettingsPath = path.join(__dirname, '../data/guildSettings.json');

function loadGuildSettings() {
    if (!fs.existsSync(guildSettingsPath)) return {};
    try {
        return JSON.parse(fs.readFileSync(guildSettingsPath, 'utf8'));
    } catch (err) {
        console.error('[ERROR] Failed to read guildSettings.json:', err);
        return {};
    }
}

function saveGuildSettings(data) {
    try {
        fs.writeFileSync(guildSettingsPath, JSON.stringify(data, null, 2));
    } catch (err) {
        console.error('[ERROR] Failed to save guildSettings.json:', err);
    }
}

module.exports = {
    data: new SlashCommandBuilder()
        .setName('raidmode')
        .setDescription('Enable or disable automatic raid detection and punishments.')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        .addBooleanOption(option =>
            option.setName('enabled')
                .setDescription('Turn raid mode on or off')
                .setRequired(true)
        ),

    async execute(interaction) {
        const enabled = interaction.options.getBoolean('enabled');
        const settings = loadGuildSettings();

        settings[interaction.guild.id] = {
            ...(settings[interaction.guild.id] || {}),
            raidModeEnabled: enabled
        };

        saveGuildSettings(settings);

        await interaction.reply({
            content: enabled
                ? '🛡️ **Raid mode ENABLED.** The bot will now auto-detect and punish raid spammers.'
                : '⚠️ **Raid mode DISABLED.** The bot will not auto-punish raid behavior.',
            ephemeral: true
        });
    }
};
