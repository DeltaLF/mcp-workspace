import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  ListToolsRequestSchema,
  CallToolRequestSchema,
  ErrorCode,
  McpError,
} from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Root for files is local-fs-mcp/data
const DATA_DIR = path.resolve(__dirname, "..", "data");

const server = new Server(
  {
    name: "local-fs-mcp",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

/**
 * Register the list of tools available on this server.
 */
server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    {
      name: "read_local_file",
      description: "Reads the content of a local file within the restricted data directory.",
      inputSchema: {
        type: "object",
        properties: {
          path: {
            type: "string",
            description: "The relative path to the file inside the data directory.",
          },
        },
        required: ["path"],
      },
    },
  ],
}));

/**
 * Handle tool calls.
 */
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  if (request.params.name !== "read_local_file") {
    throw new McpError(ErrorCode.MethodNotFound, "Unknown tool");
  }

  // Define schema for arguments
  const ReadFileArgs = z.object({
    path: z.string(),
  });

  const parsed = ReadFileArgs.safeParse(request.params.arguments);
  if (!parsed.success) {
    throw new McpError(ErrorCode.InvalidParams, "Invalid arguments");
  }

  try {
    const relativePath = parsed.data.path;
    // Security: Normalize and resolve the path to prevent directory traversal
    const fullPath = path.normalize(path.join(DATA_DIR, relativePath));

    if (!fullPath.startsWith(DATA_DIR)) {
      return {
        content: [
          {
            type: "text",
            text: `Error: Access denied. Path must be within the data directory.`,
          },
        ],
        isError: true,
      };
    }

    const content = await fs.readFile(fullPath, "utf-8");
    return {
      content: [
        {
          type: "text",
          text: content,
        },
      ],
    };
  } catch (error: any) {
    return {
      content: [
        {
          type: "text",
          text: `Error reading file: ${error.message}`,
        },
      ],
      isError: true,
    };
  }
});

/**
 * Start the server using Stdio transport.
 */
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Local FS MCP server running on stdio");
}

main().catch((error) => {
  console.error("Server error:", error);
  process.exit(1);
});
