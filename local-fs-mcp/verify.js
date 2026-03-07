import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serverPath = path.join(__dirname, 'build', 'index.js');

class McpClient {
  constructor(command, args) {
    this.process = spawn(command, args);
    this.buffer = '';
    this.pendingRequests = new Map();
    this.requestId = 0;

    this.process.stdout.on('data', (data) => {
      this.buffer += data.toString();
      const lines = this.buffer.split('\n');
      this.buffer = lines.pop() || '';

      for (const line of lines) {
        if (line.trim().startsWith('{')) {
          try {
            const response = JSON.parse(line);
            const resolve = this.pendingRequests.get(response.id);
            if (resolve) {
              this.pendingRequests.delete(response.id);
              resolve(response);
            }
          } catch (e) {
            // Incomplete JSON or non-JSON log
          }
        }
      }
    });

    this.process.stderr.on('data', (data) => {
      // console.error('[Server Log]', data.toString().trim());
    });
  }

  async request(method, params) {
    const id = ++this.requestId;
    return new Promise((resolve) => {
      this.pendingRequests.set(id, resolve);
      const msg = { jsonrpc: '2.0', id, method, params };
      this.process.stdin.write(JSON.stringify(msg) + '\n');
    });
  }

  close() {
    this.process.kill();
  }
}

async function runTests() {
  console.log('🚀 Starting MCP Verification...');
  const client = new McpClient('node', [serverPath]);

  try {
    // Test 1: List Tools
    console.log('\n--- Test 1: list_tools ---');
    const listResult = await client.request('tools/list', {});
    const toolNames = listResult.result.tools.map((t) => t.name);
    console.log('Available tools:', toolNames);
    if (
      !toolNames.includes('list_directory') ||
      !toolNames.includes('write_local_file')
    ) {
      throw new Error('New tools not found');
    }
    console.log('✅ Passed');

    // Test 2: List Directory
    console.log('\n--- Test 2: list_directory ---');
    const listDirResult = await client.request('tools/call', {
      name: 'list_directory',
      arguments: { path: '' },
    });
    console.log('Directory contents:\n', listDirResult.result.content[0].text);
    if (listDirResult.isError) throw new Error('List directory failed');
    console.log('✅ Passed');

    // Test 3: Write File
    console.log('\n--- Test 3: write_local_file ---');
    const writeResult = await client.request('tools/call', {
      name: 'write_local_file',
      arguments: {
        path: 'test_write.txt',
        content: 'Architectural test content',
      },
    });
    console.log('Write result:', writeResult.result.content[0].text);
    if (writeResult.isError) throw new Error('Write failed');
    console.log('✅ Passed');

    // Test 4: Read the written file
    console.log('\n--- Test 4: verify write with read_local_file ---');
    const readVerify = await client.request('tools/call', {
      name: 'read_local_file',
      arguments: { path: 'test_write.txt' },
    });
    console.log('Read back content:', readVerify.result.content[0].text);
    if (readVerify.result.content[0].text !== 'Architectural test content') {
      throw new Error('Content mismatch');
    }
    console.log('✅ Passed');
  } catch (error) {
    console.error('\n❌ Test failed:', error.message);
    process.exit(1);
  } finally {
    client.close();
    console.log('\n🏁 Tests finished.');
  }
}

runTests();
