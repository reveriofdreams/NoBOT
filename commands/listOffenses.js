const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder, MessageFlags } = require('discord.js');
const fs = require('fs');
const path = require('path');
const { logAction } = require('../utils/logAction');
const embedConfig = require('../config/configEmbed.json'); // ✅ use the right config file

const offensesPath = path.join(__dirname, '../data/offenses.json');

function loadOffenses() {
    if (!fs.existsSync(offensesPath)) return {};
    try {
        return JSON.parse(fs.readFileSync(offensesPath, 'utf8'));
    } catch (err) {
        console.error('[LIST OFFENSES] Failed to read offenses.json:', err);
        return {};
    }
}

module.exports = {
    data: new SlashCommandBuilder()
        .setName('listoffenses')
        .setDescription('List all users with recorded offenses.')
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),

    async execute(interaction) {
        const guild = interaction.guild;
        const offensesData = loadOffenses();
        const offenders = Object.entries(offensesData);

        const embedCfg = embedConfig.listOffenses?.main || {}; // ✅ safe access

        // No offenders → fallback message
        if (offenders.length === 0) {
            return interaction.reply({
                content: embedCfg.emptyMessage || '✅ No users currently have offenses.',
                flags: MessageFlags.Ephemeral
            });
        }

        let description = '';
        let count = 0;

        for (const [userId, data] of offenders) {
            const user = await guild.members.fetch(userId).catch(() => null);
            const displayName = user ? user.user.tag : `Unknown User (${userId})`;

            description += `• **${displayName}** → **${data.offenses} offense(s)**\n`;
            count++;

            if (description.length > 3500) {
                description += `\n...and ${offenders.length - count} more.`;
                break;
            }
        }

        const embed = new EmbedBuilder()
            .setTitle(embedCfg.title || 'Active Offenses') // ✅ fallback
            .setColor(embedCfg.color || 0xffa500)
            .setDescription(description)
            .setFooter({ text: embedCfg.footer?.replace?.('{count}', offenders.length) || `${offenders.length} users with offenses.` })
            .setTimestamp();

        await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });

        await logAction(guild, `${interaction.user.tag} viewed the offense list (${offenders.length} tracked users).`, 'info');
    }
};
