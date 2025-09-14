const {
    SlashCommandBuilder,
    PermissionFlagsBits,
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    StringSelectMenuBuilder,
    ComponentType,
    MessageFlags
} = require('discord.js');

const { loadOffenses, saveOffenses, getEmbed } = require('../utils/punish');
const { logAction } = require('../utils/logAction');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('resetoffense')
        .setDescription('Reset offenses (user, all, or from list).')
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
        .addSubcommand(sub =>
            sub.setName('user')
                .setDescription('Reset a single user\'s offenses')
                .addUserOption(option =>
                    option.setName('user')
                        .setDescription('The user to reset')
                        .setRequired(true)
                )
        )
        .addSubcommand(sub =>
            sub.setName('all')
                .setDescription('Reset ALL users\' offenses (Dangerous!)')
        )
        .addSubcommand(sub =>
            sub.setName('list')
                .setDescription('Show a dropdown of all users with offenses')
        ),

    async execute(interaction) {
        const subcommand = interaction.options.getSubcommand();
        const guild = interaction.guild;
        const offensesData = loadOffenses();

        // Handle "all" subcommand
        if (subcommand === 'all') {
            const totalUsers = Object.keys(offensesData).length;
            if (totalUsers === 0)
                return interaction.reply({ content: 'No offenses found to reset.', flags: MessageFlags.Ephemeral });

            const embedCfg = getEmbed('resetOffense.confirmAll');
            const confirmEmbed = new EmbedBuilder()
                .setTitle(embedCfg?.title || 'Confirm Global Reset')
                .setDescription(embedCfg?.description?.replace('{count}', totalUsers) || `You are about to reset offenses for ${totalUsers} users.`)
                .setColor(embedCfg?.color || 0xffcc00)
                .setTimestamp();

            const row = new ActionRowBuilder().addComponents(
                new ButtonBuilder().setCustomId(`confirm_reset_all_${interaction.id}`).setLabel('Confirm').setStyle(ButtonStyle.Danger),
                new ButtonBuilder().setCustomId(`cancel_reset_all_${interaction.id}`).setLabel('Cancel').setStyle(ButtonStyle.Secondary)
            );

            // ✅ fetchReply ensures we get the Message object back
            const replyMessage = await interaction.reply({
                embeds: [confirmEmbed],
                components: [row],
                flags: MessageFlags.Ephemeral,
                fetchReply: true
            });

            const collector = replyMessage.createMessageComponentCollector({
                componentType: ComponentType.Button,
                time: 15000,
                filter: i => i.user.id === interaction.user.id
            });

            collector.on('collect', async i => {
                if (i.customId.startsWith('confirm_reset_all')) {
                    for (const userId in offensesData) offensesData[userId] = { offenses: 0, lastReason: '' };
                    saveOffenses(offensesData);

                    const successCfg = getEmbed('resetOffense.successAll');
                    const successEmbed = new EmbedBuilder()
                        .setTitle(successCfg?.title || 'Global Offense Reset')
                        .setDescription(successCfg?.description?.replace('{count}', totalUsers).replace('{staff}', interaction.user.tag) || `Offenses for ${totalUsers} users have been reset.`)
                        .setColor(successCfg?.color || 0x3498db)
                        .setTimestamp();

                    await i.update({ embeds: [successEmbed], components: [] });
                    await logAction(guild, `GLOBAL RESET → ${totalUsers} users reset (by ${interaction.user.tag}).`, 'warn');
                } else {
                    await i.update({ content: 'Global offense reset cancelled.', components: [] });
                }
                collector.stop();
            });

            return;
        }

        // Handle "list" subcommand
        if (subcommand === 'list') {
            const offenders = Object.entries(offensesData).filter(([id, data]) => data.offenses > 0);
            if (offenders.length === 0)
                return interaction.reply({ content: 'No users currently have offenses.', flags: MessageFlags.Ephemeral });

            const menu = new StringSelectMenuBuilder()
                .setCustomId(`select_reset_user_${interaction.id}`)
                .setPlaceholder('Select a user to reset offenses')
                .addOptions(
                    offenders.map(([id, data]) => ({
                        label: `${id} (${data.offenses} offenses)`,
                        value: id,
                        description: `Reason: ${data.lastReason || 'No reason provided'}`
                    })).slice(0, 25)
                );

            const row = new ActionRowBuilder().addComponents(menu);
            const replyMessage = await interaction.reply({
                content: 'Select a user to reset:',
                components: [row],
                flags: MessageFlags.Ephemeral,
                fetchReply: true
            });

            const collector = replyMessage.createMessageComponentCollector({
                componentType: ComponentType.StringSelect,
                time: 20000,
                filter: i => i.user.id === interaction.user.id
            });

            collector.on('collect', async i => {
                const userId = i.values[0];
                const member = await guild.members.fetch(userId).catch(() => null);

                offensesData[userId] = { offenses: 0, lastReason: '' };
                saveOffenses(offensesData);

                const embedCfg = getEmbed('resetOffense.successUser');
                const resetEmbed = new EmbedBuilder()
                    .setTitle(embedCfg?.title || 'Offense Reset')
                    .setDescription(embedCfg?.description?.replace('{user}', member ? member.user.tag : userId).replace('{staff}', interaction.user.tag) || `${member ? member.user.tag : userId}'s offenses have been reset.`)
                    .setColor(embedCfg?.color || 0x3498db)
                    .setTimestamp();

                await i.update({ embeds: [resetEmbed], components: [] });
                await logAction(guild, `OFFENSE RESET → ${member ? member.user.tag : userId} (by ${interaction.user.tag})`, 'warn');
            });

            return;
        }

        // Handle "user" subcommand
        if (subcommand === 'user') {
            const target = interaction.options.getUser('user');
            const userId = target.id;
            const oldCount = offensesData[userId]?.offenses || 0;

            if (oldCount === 0)
                return interaction.reply({ content: `${target.tag} already has 0 offenses.`, flags: MessageFlags.Ephemeral });

            offensesData[userId] = { offenses: 0, lastReason: '' };
            saveOffenses(offensesData);

            const embedCfg = getEmbed('resetOffense.successUser');
            const embed = new EmbedBuilder()
                .setTitle(embedCfg?.title || 'Offense Reset')
                .setDescription(embedCfg?.description?.replace('{user}', target.tag).replace('{staff}', interaction.user.tag) || `${target.tag}'s offenses have been reset.`)
                .addFields(
                    { name: 'User', value: `${target.tag} (${userId})`, inline: false },
                    { name: 'Previous Offenses', value: `${oldCount}`, inline: true },
                    { name: 'Current Offenses', value: `0`, inline: true }
                )
                .setColor(embedCfg?.color || 0x3498db)
                .setTimestamp();

            await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
            await logAction(guild, `OFFENSE RESET → ${target.tag} (by ${interaction.user.tag}) | ${oldCount} ➝ 0`, 'warn');
        }
    }
};
