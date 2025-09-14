## AntiRAIDBOT

A configurable Discord anti-raid and moderation bot designed to protect your server from spam, raids, and abuse while keeping logs and giving moderators easy tools to manage offenders.

## Features

- Raid protection  
  - Detects raid-like spam automatically  
  - Supports "raid mode" to mass-handle suspicious users  

- Progressive punishment system  
  - 1st offense → Timeout  
  - 2nd offense → Kick  
  - 3rd offense → Ban  
  - Configurable messages stored in configEmbed.json

- Offense tracking  
  - Persists user offenses in data/offenses.json  
  - Commands to list, check, and reset offenses  

- Logging  
  - Logs all actions (timeout, kick, ban, purge, reset) to a log channel  
  - Uses embed colors for easy severity recognition

- Interactive help menu  
  - /help command shows buttons for every major feature  
  - Dynamically loads sections from configEmbed.json  

- Configurable embeds  
  - All titles, descriptions, and colors are defined in config/configEmbed.json  
  - Auto-reloads when the file changes without restarting the bot

## Project Structure

AntiRAIDBOT/
├── commands/ # Slash command files
│ ├── help.js
│ ├── listOffenses.js
│ ├── resetOffense.js
│ ├── checkOffense.js
│ └── ...
├── config/
│ └── configEmbed.json # Embed templates
├── data/
│ └── offenses.json # Tracks offense counts
├── utils/
│ ├── punish.js # Handles punishments
│ ├── logAction.js # Logs actions to a channel
│ └── punishedUsers.js # Prevents duplicate punishments
├── events/
│ └── interactionCreate.js
└── index.js # Bot entry point


## Setup and Installation

1. Clone the repository
   ```bash
   git clone https://github.com/your-username/AntiRAIDBOT.git
   cd AntiRAIDBOT

2. npm install

3. Create a .env file

DISCORD_TOKEN=your_bot_token_here
CLIENT_ID=your_client_id
GUILD_ID=your_guild_id

4. register commands

node deploy-commands.js
 
5. run the bot

node index.js

## Available Commands
Command	Description
/help	Show interactive help menu
/listoffenses	List all users with offenses
/checkoffense <user>	Check a specific user's offense count
/resetoffense user <user>	Reset offenses for a single user
/resetoffense all	Reset offenses for all users
/resetoffense list	Select a user from a dropdown to reset
/purge <count>	Delete a number of messages from a channel

## Notes

Test configuration changes in a private server before deploying to production.

Use flags: MessageFlags.Ephemeral instead of ephemeral: true in Discord.js v14.

The bot requires Manage Members and Moderate Members permissions for punishments.