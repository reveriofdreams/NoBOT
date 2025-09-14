const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } = require('discord.js');
const { getEmbed } = require('../utils/embedConfig');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('purge')
        .setDescription('Delete a specified number of messages from this channel.')
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
        .addIntegerOption(option =>
            option.setName('amount')
                .setDescription('Number of messages to delete (1-100)')
                .setRequired(true)
        ),

    async execute(interaction) {
        const amount = interaction.options.getInteger('amount');

        // ✅ Check if bot has Manage Messages permission
        if (!interaction.guild.members.me.permissions.has(PermissionFlagsBits.ManageMessages)) {
            const embed = getEmbed('interaction.commandError');
            return interaction.reply({
                embeds: embed ? [new EmbedBuilder()
                    .setTitle(embed.title)
                    .setDescription("I do not have permission to delete messages.")
                    .setColor(embed.color)] : [],
                content: embed ? null : 'I do not have permission to delete messages.',
                ephemeral: true
            });
        }

        if (amount < 1 || amount > 100) {
            const embed = getEmbed('interaction.commandError');
            return interaction.reply({
                embeds: embed ? [new EmbedBuilder()
                    .setTitle(embed.title)
                    .setDescription("Please specify a number between 1 and 100.")
                    .setColor(embed.color)] : [],
                content: embed ? null : 'Please specify a number between 1 and 100.',
                ephemeral: true
            });
        }

        try {
            const messages = await interaction.channel.bulkDelete(amount, true);

            const embed = getEmbed('purge.success');
            return interaction.reply({
                embeds: embed ? [new EmbedBuilder()
                    .setTitle(embed.title || "Messages Purged")
                    .setDescription(embed.description.replace('{count}', messages.size))
                    .setColor(embed.color || 3066993)] : [],
                content: embed ? null : `Deleted ${messages.size} messages.`,
                ephemeral: true
            });

        } catch (err) {
            console.error('[PURGE] Error deleting messages:', err);
            const embed = getEmbed('interaction.commandError');
            return interaction.reply({
                embeds: embed ? [new EmbedBuilder()
                    .setTitle(embed.title)
                    .setDescription("Failed to delete messages (some may be too old).")
                    .setColor(embed.color)] : [],
                content: embed ? null : 'Failed to delete messages (some may be too old).',
                ephemeral: true
            });
        }
    }
};
