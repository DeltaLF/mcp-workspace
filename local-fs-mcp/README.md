# Local Filesystem MCP Server

This MCP (Model Context Protocol) server provides tools for managing local files within a sandboxed directory. It is designed to be used with AI agents like Roo/Cline.

## Features

- **list_directory**: List contents of the `./data` directory.
- **read_local_file**: Read text files from `./data`.
- **write_local_file**: Write text files to `./data`.

## Example Tool Calls

### Full JSON-RPC Request Example
When an MCP client (like Roo) communicates with this server via Stdio, it sends a full JSON-RPC payload. Here is what a complete request looks like for `list_directory`:

```json
{
  "jsonrpc": "2.0",
  "id": "1",
  "method": "tools/call",
  "params": {
    "name": "list_directory",
    "arguments": {
      "path": ""
    }
  }
}
```

### Argument Payloads by Tool
Here are the specific `arguments` expected by each tool:

#### 1. List Directory
**Tool Name:** `list_directory`
```json
{
  "path": ""
}
```
*(Use an empty string for the root of the `./data` directory)*

#### 2. Read File
**Tool Name:** `read_local_file`
```json
{
  "path": "hello.txt"
}
```

#### 3. Write File
**Tool Name:** `write_local_file`
```json
{
  "path": "notes.txt",
  "content": "Hello from the MCP server!"
}
```

## Setup for Roo

### 1. Build the project
First, install dependencies and compile the TypeScript source code:

```bash
cd local-fs-mcp
npm install
npm run build
```

### 2. Configure Roo
To use this server with Roo, you must provide its absolute path in Roo's configuration.

Add the following to your `.roo/mcp.json` (replacing `/path/to/project` with your actual project root):

```json
{
  "mcpServers": {
    "local-fs": {
      "command": "node",
      "args": [
        "/path/to/project/local-fs-mcp/build/index.js"
      ]
    }
  }
}
```

## Safety Note
This server is restricted to the `./data` directory within its own folder. It will not allow access to files outside this path.
