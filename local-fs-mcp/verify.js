import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serverPath = path.join(__dirname, 'build', 'index.js');

const server = spawn('node', [serverPath]);

let buffer = '';

server.stdout.on('data', (data) => {
    buffer += data.toString();
    const lines = buffer.split('\n');
    // Keep the last partial line in the buffer
    buffer = lines.pop() || '';
    
    for (const line of lines) {
        if (line.trim().startsWith('{')) {
            try {
                const response = JSON.parse(line);
                console.log('Server Response:', JSON.stringify(response, null, 2));
            } catch (e) {
                // Not a full JSON yet, put it back in buffer
                buffer = line + '\n' + buffer;
            }
        }
    }
});

server.stderr.on('data', (data) => {
    console.error('Server Log:', data.toString());
});

// 1. Send ListTools Request
const listToolsRequest = {
    jsonrpc: '2.0',
    id: 1,
    method: 'tools/list',
    params: {}
};

console.log('Sending tools/list...');
server.stdin.write(JSON.stringify(listToolsRequest) + '\n');

// 2. Wait a bit and send CallTool Request
setTimeout(() => {
    const callToolRequest = {
        jsonrpc: '2.0',
        id: 2,
        method: 'tools/call',
        params: {
            name: 'read_local_file',
            arguments: {
                path: 'hello.txt'
            }
        }
    };
    console.log('Sending tools/call for hello.txt...');
    server.stdin.write(JSON.stringify(callToolRequest) + '\n');
}, 1000);

// 3. Kill after 3 seconds
setTimeout(() => {
    console.log('Closing test...');
    server.kill();
    process.exit(0);
}, 3000);
