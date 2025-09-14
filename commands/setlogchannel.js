const { SlashCommandBuilder, PermissionFlagsBits, ChannelType } = require('discord.js');
const fs = require('fs');
const path = require('path');
const { logAction } = require('../utils/logAction');

const guildSettingsPath = path.join(__dirname, '../data/guildSettings.json');

// Load guild settings file
function loadGuildSettings() {
    if (!fs.existsSync(guildSettingsPath)) return {};
    try {
        return JSON.parse(fs.readFileSync(guildSettingsPath, 'utf8'));
    } catch (err) {
        console.error('[SETLOGCHANNEL] Failed to read guildSettings.json:', err);
        return {};
    }
}

// Save guild settings file
function saveGuildSettings(settings) {
    try {
        fs.writeFileSync(guildSettingsPath, JSON.stringify(settings, null, 2));
    } catch (err) {
        console.error('[SETLOGCHANNEL] Failed to save guildSettings.json:', err);
    }
}

module.exports = {
    data: new SlashCommandBuilder()
        .setName('setlogchannel')
        .setDescription('Set the channel where moderation logs will be sent.')
        .addChannelOption(option =>
            option
                .setName('channel')
                .setDescription('Select a text channel to use for logging')
                .setRequired(true)
                .addChannelTypes(ChannelType.GuildText)
        )
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),

    async execute(interaction) {
        const selectedChannel = interaction.options.getChannel('channel');
        const guild = interaction.guild;

        let settings = loadGuildSettings();
        if (!settings[guild.id]) settings[guild.id] = {};

        settings[guild.id].logChannel = selectedChannel.id;
        saveGuildSettings(settings);

        await interaction.reply({
            content: `✅ Log channel has been set to ${selectedChannel}.`,
            ephemeral: true
        });

        // Log this action in the newly set channel
        await logAction(
            guild,
            `🔧 **${interaction.user.tag}** set the log channel to ${selectedChannel}.`,
            'config'
        );
    }
};
