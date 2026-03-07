import { READ_FILE_TOOL, handleReadFile } from "./read-file.js";
import { McpError, ErrorCode } from "@modelcontextprotocol/sdk/types.js";

/**
 * Registry of all available tools.
 */
export const tools = [READ_FILE_TOOL];

/**
 * Master dispatcher for tool calls.
 */
export async function dispatchToolCall(name: string, args: unknown) {
  switch (name) {
    case "read_local_file":
      return await handleReadFile(args);
    default:
      throw new McpError(ErrorCode.MethodNotFound, `Unknown tool: ${name}`);
  }
}
