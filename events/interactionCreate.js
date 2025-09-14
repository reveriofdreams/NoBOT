const { EmbedBuilder } = require('discord.js');
const { getEmbed } = require('../utils/embedConfig');

module.exports = {
    name: 'interactionCreate',
    async execute(interaction, client) {
        if (!interaction.isCommand()) return;

        const command = client.commands.get(interaction.commandName);

        if (!command) {
            console.warn(`[WARN] No command found for ${interaction.commandName}`);

            const notFoundEmbed = getEmbed('interaction.commandNotFound');
            if (notFoundEmbed) {
                const embed = new EmbedBuilder()
                    .setTitle(notFoundEmbed.title || 'Unknown Command')
                    .setDescription(notFoundEmbed.description || 'This command is not recognized.')
                    .setColor(notFoundEmbed.color || 15548997);

                return interaction.reply({ embeds: [embed], ephemeral: true });
            }

            return interaction.reply({
                content: '⚠️ This command is not recognized or is currently unavailable.',
                ephemeral: true
            });
        }

        try {
            await command.execute(interaction, client);
        } catch (error) {
            console.error(`[ERROR] Failed to execute command ${interaction.commandName}:`, error);

            const errorEmbedConfig = getEmbed('interaction.commandError');
            if (errorEmbedConfig) {
                const embed = new EmbedBuilder()
                    .setTitle(errorEmbedConfig.title || 'Command Error')
                    .setDescription(errorEmbedConfig.description || 'An error occurred while executing this command.')
                    .setColor(errorEmbedConfig.color || 15548997);

                if (interaction.replied || interaction.deferred) {
                    return interaction.followUp({ embeds: [embed], ephemeral: true });
                } else {
                    return interaction.reply({ embeds: [embed], ephemeral: true });
                }
            }

            if (interaction.replied || interaction.deferred) {
                await interaction.followUp({
                    content: '❌ There was an error while executing this command.',
                    ephemeral: true
                });
            } else {
                await interaction.reply({
                    content: '❌ There was an error while executing this command.',
                    ephemeral: true
                });
            }
        }
    }
};
