const express = require('express');
const server = express();

server.all('/', (req, res) => {
    res.send('Bot is alive!');
});

function keepAlive() {
    const port = process.env.PORT || 3000;
    server.listen(port, () => {
        console.log(`[KEEPALIVE] Server is running and listening on port ${port}`);
    });
}

module.exports = keepAlive;
