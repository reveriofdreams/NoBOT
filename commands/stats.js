const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const fs = require('fs');
const path = require('path');
const { getSpammers } = require('../utils/antiRaid');
const { logAction } = require('../utils/logAction');

const guildSettingsPath = path.join(__dirname, '../data/guildSettings.json');
const offensesPath = path.join(__dirname, '../data/offenses.json');

function loadGuildSettings() {
    if (!fs.existsSync(guildSettingsPath)) return {};
    try {
        return JSON.parse(fs.readFileSync(guildSettingsPath, 'utf8'));
    } catch (err) {
        console.error('[STATS] Failed to read guildSettings.json:', err);
        return {};
    }
}

function loadOffenses() {
    if (!fs.existsSync(offensesPath)) return {};
    try {
        return JSON.parse(fs.readFileSync(offensesPath, 'utf8'));
    } catch (err) {
        console.error('[STATS] Failed to read offenses.json:', err);
        return {};
    }
}

module.exports = {
    data: new SlashCommandBuilder()
        .setName('stats')
        .setDescription('Show moderation stats and bot configuration.')
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),

    async execute(interaction) {
        const guild = interaction.guild;
        const settings = loadGuildSettings();
        const offenses = loadOffenses();

        const guildConfig = settings[guild.id] || {};
        const raidModeEnabled = guildConfig.raidModeEnabled ? '🟢 Enabled' : '🔴 Disabled';
        const logChannel = guildConfig.logChannel
            ? `<#${guildConfig.logChannel}>`
            : 'Not set';

        const offenseCount = Object.keys(offenses).length;
        const activeSpammers = getSpammers();
        const activeSpamCount = activeSpammers.length;

        const embed = new EmbedBuilder()
            .setTitle('📊 Server Moderation Stats')
            .setColor(raidModeEnabled === '🟢 Enabled' ? 0x2ecc71 : 0xe74c3c)
            .addFields(
                { name: 'Raid Mode', value: raidModeEnabled, inline: true },
                { name: 'Log Channel', value: logChannel, inline: true },
                { name: 'Total Offenders Tracked', value: `${offenseCount}`, inline: true },
                { name: 'Currently Flagged Spammers', value: `${activeSpamCount}`, inline: true },
                { name: 'Raid Trigger Threshold', value: `5 spammers in 5s`, inline: true }
            )
            .setFooter({ text: `Requested by ${interaction.user.tag}` })
            .setTimestamp();

        await interaction.reply({ embeds: [embed], ephemeral: true });

        // Log usage
        await logAction(
            guild,
            `📊 **${interaction.user.tag}** used /stats → ${activeSpamCount} flagged spammers.`,
            'info'
        );
    }
};
