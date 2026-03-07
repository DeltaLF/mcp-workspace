import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import {
  ListToolsRequestSchema,
  CallToolRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { tools, dispatchToolCall } from "./tools/index.js";

/**
 * Configure the MCP Server instance.
 */
export const server = new Server(
  {
    name: "local-fs-mcp",
    version: "1.1.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

/**
 * Handle discovery requests (ListTools).
 */
server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: tools,
}));

/**
 * Handle execution requests (CallTool).
 */
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;
  return await dispatchToolCall(name, args);
});
