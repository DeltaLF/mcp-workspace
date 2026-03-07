import { z } from "zod";
import fs from "node:fs/promises";
import path from "node:path";
import { DATA_DIR } from "../constants.js";
import { McpError, ErrorCode } from "@modelcontextprotocol/sdk/types.js";

export const WRITE_FILE_TOOL = {
  name: "write_local_file",
  description: "Writes content to a file in the data directory.",
  inputSchema: {
    type: "object",
    properties: {
      path: {
        type: "string",
        description: "The relative path to the file.",
      },
      content: {
        type: "string",
        description: "The content to write.",
      },
    },
    required: ["path", "content"],
  },
};

const WriteFileArgs = z.object({
  path: z.string(),
  content: z.string(),
});

export async function handleWriteFile(args: unknown) {
  const parsed = WriteFileArgs.safeParse(args);
  if (!parsed.success) {
    throw new McpError(ErrorCode.InvalidParams, "Invalid arguments");
  }

  const fullPath = path.normalize(path.join(DATA_DIR, parsed.data.path));

  if (!fullPath.startsWith(DATA_DIR)) {
    return {
      content: [{ type: "text", text: "Error: Access denied." }],
      isError: true,
    };
  }

  try {
    await fs.writeFile(fullPath, parsed.data.content, "utf-8");
    return {
      content: [{ type: "text", text: `Successfully wrote to ${parsed.data.path}` }],
    };
  } catch (error: any) {
    return {
      content: [{ type: "text", text: `Error writing file: ${error.message}` }],
      isError: true,
    };
  }
}
