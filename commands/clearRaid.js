const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { cleanupOldEntries } = require('../utils/antiRaid');
const { getEmbed } = require('../utils/embedConfig');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('clearraid')
        .setDescription('Clears tracked spam offenders.'),

    async execute(interaction) {
        try {
            cleanupOldEntries();

            const successEmbed = getEmbed('clearRaid.success');
            const embed = new EmbedBuilder()
                .setTitle(successEmbed?.title || 'Raid Tracker Cleared')
                .setDescription(successEmbed?.description || 'All spam data has been reset.')
                .setColor(successEmbed?.color || 3066993);

            await interaction.reply({ embeds: [embed], ephemeral: true });

        } catch (err) {
            console.error('[clearRaid] Failed:', err);
            const errorEmbed = getEmbed('clearRaid.error');
            const embed = new EmbedBuilder()
                .setTitle(errorEmbed?.title || 'Error')
                .setDescription((errorEmbed?.description || 'Failed to clear raid tracker.').replace('{error}', err.message))
                .setColor(errorEmbed?.color || 15158332);

            await interaction.reply({ embeds: [embed], ephemeral: true });
        }
    }
};
