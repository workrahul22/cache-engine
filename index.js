const net = require('net');
const Parser = require('redis-parser');
const store = {};

const server = net.createServer((connection) => {
    console.log('Client connected');
    const parser = new Parser({
        returnReply: (reply) => {
            console.log('Received command:', reply);
            const command = reply[0] ? reply[0].toString().toUpperCase() : null;
            switch (command) {
                case 'PING':
                    connection.write(`+PONG\r\n`);
                    break;
                case 'ECHO':
                    if (reply[1]) {
                        connection.write(`$${reply[1].length}\r\n${reply[1]}\r\n`);
                    } else {
                        connection.write(`$-1\r\n`);
                    }
                    break;
                case 'SET':
                    const key = reply[1] ? reply[1].toString() : null;
                    const value = reply[2] ? reply[2].toString() : null;
                    if (key && value) {
                        store[key] = value;
                    }
                    connection.write(`+OK\r\n`);
                    break;
                case 'GET':
                    const getKey = reply[1] ? reply[1].toString() : null;
                    if (getKey && store.hasOwnProperty(getKey)) {
                        const val = store[getKey];
                        connection.write(`$${val.length}\r\n${val}\r\n`);
                    } else {
                        connection.write(`$-1\r\n`); // Nil response
                    }
                    break;
                case 'DEL':
                    const delKey = reply[1] ? reply[1].toString() : null;
                    if (delKey && store.hasOwnProperty(delKey)) {
                        delete store[delKey];
                        connection.write(`:1\r\n`); // Number of keys deleted
                    } else {
                        connection.write(`:0\r\n`); // No keys deleted
                    }
                    break;
                case 'COMMAND':
                    connection.write(`+Ok\r\n`);
                    break;
                default:
                    connection.write(`-ERR unknown command '${command}'\r\n`);
                    break;
            }
        },
        returnError: (err) => {
            console.error('Parser error:', err);
        },
        returnFatalError: (err) => {
            console.error('Fatal parser error:', err);
            connection.end();
        }
    });

    connection.on('data', (data) => {
        parser.execute(data);
    });
});

server.listen(6378, () => {
    console.log('Cache engine listening on port 6378');
});