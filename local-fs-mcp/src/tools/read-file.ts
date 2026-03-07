import { z } from "zod";
import fs from "node:fs/promises";
import path from "node:path";
import { DATA_DIR } from "../constants.js";
import { McpError, ErrorCode } from "@modelcontextprotocol/sdk/types.js";

// Tool definition to be sent during the discovery phase
export const READ_FILE_TOOL = {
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
};

// Zod schema for validating tool arguments
const ReadFileArgs = z.object({
  path: z.string(),
});

/**
 * Logic to execute the tool.
 */
export async function handleReadFile(args: unknown) {
  const parsed = ReadFileArgs.safeParse(args);
  if (!parsed.success) {
    throw new McpError(ErrorCode.InvalidParams, "Invalid arguments");
  }

  const relativePath = parsed.data.path;
  const fullPath = path.normalize(path.join(DATA_DIR, relativePath));

  if (!fullPath.startsWith(DATA_DIR)) {
    return {
      content: [{ type: "text", text: "Error: Access denied. Path must be within the data directory." }],
      isError: true,
    };
  }

  try {
    const content = await fs.readFile(fullPath, "utf-8");
    return {
      content: [{ type: "text", text: content }],
    };
  } catch (error: any) {
    return {
      content: [{ type: "text", text: `Error reading file: ${error.message}` }],
      isError: true,
    };
  }
}
