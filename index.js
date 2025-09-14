require('dotenv').config();
const keepAlive = require('./keepalive');
keepAlive();

const fs = require('fs');
const path = require('path');
const { Client, Collection, GatewayIntentBits, Partials, EmbedBuilder } = require('discord.js');
const { monitorSpam, handleRaid } = require('./utils/antiRaid');
const { punishUser } = require('./utils/punish');
const { getEmbed } = require('./utils/embedConfig'); // ✅ centralized embed config loader

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMembers
    ],
    partials: [Partials.Message, Partials.Channel, Partials.Reaction]
});

client.commands = new Collection();

// Load commands dynamically
const commandsPath = path.join(__dirname, 'commands');
const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));
for (const file of commandFiles) {
    const command = require(path.join(commandsPath, file));
    if (command.data) client.commands.set(command.data.name, command);
    else if (command.name) client.commands.set(command.name, command);
}

// Load events dynamically
const eventsPath = path.join(__dirname, 'events');
const eventFiles = fs.readdirSync(eventsPath).filter(file => file.endsWith('.js'));
for (const file of eventFiles) {
    const event = require(path.join(eventsPath, file));
    if (event.once) client.once(event.name, (...args) => event.execute(...args, client));
    else client.on(event.name, (...args) => event.execute(...args, client));
}

client.once('ready', () => {
    console.log(`✅ Logged in as ${client.user.tag}`);
});

// Guild settings loader
const guildSettingsPath = path.join(__dirname, './data/guildSettings.json');
function isRaidModeEnabled(guildId) {
    if (!fs.existsSync(guildSettingsPath)) return false;
    try {
        const settings = JSON.parse(fs.readFileSync(guildSettingsPath, 'utf8'));
        return settings[guildId]?.raidModeEnabled || false;
    } catch (err) {
        console.error('[ERROR] Failed to read guildSettings.json:', err);
        return false;
    }
}

// ✅ Prevent double punishments
const punishedUsers = new Set();

client.on('messageCreate', async (message) => {
    if (message.author.bot || !message.guild) return;

    const spamDetected = monitorSpam(message.author.id, message);

    if (spamDetected) {
        console.log(`[ANTI-RAID] Spam detected from ${message.author.tag}`);

        if (punishedUsers.has(message.author.id)) {
            console.log(`[ANTI-RAID] Skipping punishment (already punished).`);
            return;
        }

        punishedUsers.add(message.author.id);
        setTimeout(() => punishedUsers.delete(message.author.id), 5000);

        if (isRaidModeEnabled(message.guild.id)) {
            console.log(`[ANTI-RAID] Raid mode ENABLED – handling raid.`);

            const raidEmbedConfig = getEmbed('antiRaid.raidModeEnabled');
            if (raidEmbedConfig) {
                const embed = new EmbedBuilder()
                    .setTitle(raidEmbedConfig.title || 'Raid Mode Active')
                    .setDescription(
                        raidEmbedConfig.description.replace('{user}', message.author.tag)
                    )
                    .setColor(raidEmbedConfig.color || 15158332);
                await message.channel.send({ embeds: [embed] }).catch(() => {});
            }

            await handleRaid(message.guild, client, message.channel);

        } else {
            console.log(`[ANTI-RAID] Raid mode DISABLED – applying normal punishment.`);

            const punishEmbedConfig = getEmbed('antiRaid.normalPunish');
            if (punishEmbedConfig) {
                const embed = new EmbedBuilder()
                    .setTitle(punishEmbedConfig.title || 'Spam Detected')
                    .setDescription(
                        punishEmbedConfig.description.replace('{user}', message.author.tag)
                    )
                    .setColor(punishEmbedConfig.color || 15105570);
                await message.channel.send({ embeds: [embed] }).catch(() => {});
            }

            await punishUser(client, message, message.author.id);
        }
    }
});

client.login(process.env.TOKEN);
