import { z } from "zod";
import fs from "node:fs/promises";
import path from "node:path";
import { DATA_DIR } from "../constants.js";
import { McpError, ErrorCode } from "@modelcontextprotocol/sdk/types.js";

export const LIST_DIRECTORY_TOOL = {
  name: "list_directory",
  description: "Lists the contents of a directory within the restricted data directory.",
  inputSchema: {
    type: "object",
    properties: {
      path: {
        type: "string",
        description: "The relative path to the directory (empty string for root).",
      },
    },
    required: ["path"],
  },
};

const ListDirectoryArgs = z.object({
  path: z.string(),
});

export async function handleListDirectory(args: unknown) {
  const parsed = ListDirectoryArgs.safeParse(args);
  if (!parsed.success) {
    throw new McpError(ErrorCode.InvalidParams, "Invalid arguments");
  }

  const relativePath = parsed.data.path;
  const fullPath = path.normalize(path.join(DATA_DIR, relativePath));

  if (!fullPath.startsWith(DATA_DIR)) {
    return {
      content: [{ type: "text", text: "Error: Access denied." }],
      isError: true,
    };
  }

  try {
    const entries = await fs.readdir(fullPath, { withFileTypes: true });
    const list = entries
      .map((entry) => `${entry.isDirectory() ? "[DIR]" : "[FILE]"} ${entry.name}`)
      .join("\n");

    return {
      content: [{ type: "text", text: list || "(empty directory)" }],
    };
  } catch (error: any) {
    return {
      content: [{ type: "text", text: `Error listing directory: ${error.message}` }],
      isError: true,
    };
  }
}
