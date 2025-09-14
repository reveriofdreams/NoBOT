const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const fs = require('fs');
const path = require('path');

const offensesPath = path.join(__dirname, '../data/offenses.json');

function loadOffenses() {
    if (!fs.existsSync(offensesPath)) return {};
    try {
        return JSON.parse(fs.readFileSync(offensesPath, 'utf8'));
    } catch (err) {
        console.error('[CHECK OFFENSE] Failed to load offenses:', err);
        return {};
    }
}

module.exports = {
    data: new SlashCommandBuilder()
        .setName('checkoffense')
        .setDescription('Check the offense count and last reason of a user.')
        .addUserOption(option =>
            option.setName('user')
                .setDescription('The user to check')
                .setRequired(true)
        ),

    async execute(interaction) {
        const user = interaction.options.getUser('user');
        const offensesData = loadOffenses();
        const userData = offensesData[user.id];

        // ✅ Always use an embed for consistent style
        const hasOffenses = userData && userData.offenses > 0;

        const embed = new EmbedBuilder()
            .setTitle('📊 Offense Record')
            .setColor(hasOffenses ? 0xe67e22 : 0x2ecc71) // 🟠 if offenses, 🟢 if none
            .addFields(
                { name: '👤 User', value: `${user.tag} (${user.id})`, inline: false },
                { name: '⚠️ Offense Count', value: `${userData?.offenses || 0}`, inline: true },
                { name: '📝 Last Reason', value: userData?.lastReason || 'No reason recorded', inline: true }
            )
            .setFooter({ text: hasOffenses ? 'This user has an offense record.' : 'This user is clean. ✅' })
            .setTimestamp();

        await interaction.reply({
            embeds: [embed],
            ephemeral: true
        });
    }
};
