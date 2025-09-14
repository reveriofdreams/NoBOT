const {
    SlashCommandBuilder,
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    MessageFlags
} = require('discord.js');
const fs = require('fs');
const path = require('path');

const embedConfigPath = path.join(__dirname, '../config/configEmbed.json');
let configData = {};

function loadConfig() {
    try {
        configData = JSON.parse(fs.readFileSync(embedConfigPath, 'utf8'));
        console.log('[HELP] Loaded embed config with', Object.keys(configData).length, 'sections.');
    } catch (err) {
        console.error('[HELP] Failed to load configEmbed.json:', err);
        configData = {};
    }
}

loadConfig();
fs.watchFile(embedConfigPath, () => {
    console.log('[HELP] Reloading configEmbed.json...');
    loadConfig();
});

module.exports = {
    data: new SlashCommandBuilder()
        .setName('help')
        .setDescription('Show all commands and interactively display their embeds.'),

    async execute(interaction) {
        const sections = Object.keys(configData);
        if (!sections.length) {
            return interaction.reply({
                content: '⚠️ No configuration data found.',
                flags: MessageFlags.Ephemeral
            });
        }

        // ✅ Build multiple rows (max 5 buttons per row)
        const rows = [];
        let currentRow = new ActionRowBuilder();

        sections.forEach((section) => {
            if (currentRow.components.length >= 5) {
                rows.push(currentRow);
                currentRow = new ActionRowBuilder();
            }

            currentRow.addComponents(
                new ButtonBuilder()
                    .setCustomId(section)
                    .setLabel(section)
                    .setStyle(ButtonStyle.Primary)
            );
        });

        if (currentRow.components.length > 0) rows.push(currentRow);

        const reply = await interaction.reply({
            embeds: [
                new EmbedBuilder()
                    .setTitle('📖 Interactive Help')
                    .setDescription('Click a button below to view details about that section.')
                    .setColor(0x3498db)
            ],
            components: rows,
            flags: MessageFlags.Ephemeral
        });

        const collector = reply.createMessageComponentCollector({ time: 60000 });

        collector.on('collect', async (btnInt) => {
            if (btnInt.user.id !== interaction.user.id) {
                return btnInt.reply({
                    content: 'You cannot control this menu.',
                    flags: MessageFlags.Ephemeral
                });
            }

            const selectedSection = configData[btnInt.customId];
            if (!selectedSection) {
                return btnInt.reply({
                    content: `⚠️ No data found for **${btnInt.customId}**.`,
                    flags: MessageFlags.Ephemeral
                });
            }

            let embeds = [];

            if (typeof selectedSection === 'object') {
                for (const key in selectedSection) {
                    const data = selectedSection[key];
                    if (typeof data === 'object') {
                        embeds.push(
                            new EmbedBuilder()
                                .setTitle(data.title || key)
                                .setDescription(data.description || '*No description provided*')
                                .setColor(data.color || 0x2f3136)
                        );
                    }
                }
            }

            if (!embeds.length) {
                embeds.push(
                    new EmbedBuilder()
                        .setTitle('No Embeds Found')
                        .setDescription(`Section **${btnInt.customId}** has no displayable data.`)
                        .setColor(0xff0000)
                );
            }

            await btnInt.update({ embeds, components: rows });
        });

        collector.on('end', async () => {
            await reply.edit({ components: [] }).catch(() => {});
        });
    }
};
