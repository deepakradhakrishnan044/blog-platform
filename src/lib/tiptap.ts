import type { JSONContent } from "@tiptap/core";
import { generateHTML } from "@tiptap/html/server";
import { editorExtensions } from "./tiptap-extensions";

export const emptyDoc: JSONContent = {
  type: "doc",
  content: [{ type: "paragraph" }],
};

/** Tiptap JSON -> HTML on the server. Only nodes the schema allows are output. */
export function renderContentHtml(content: unknown): string {
  try {
    return generateHTML(content as JSONContent, editorExtensions);
  } catch {
    return "";
  }
}

/** Plain text of a Tiptap document, used for search and reading time. */
export function extractPlainText(content: unknown): string {
  const parts: string[] = [];

  const walk = (node: JSONContent) => {
    if (node.type === "text" && node.text) parts.push(node.text);
    node.content?.forEach(walk);
    if (node.type && node.type !== "text" && node.type !== "doc") {
      parts.push(" ");
    }
  };

  walk(content as JSONContent);
  return parts.join("").replace(/\s+/g, " ").trim();
}

export function calculateReadingTime(text: string, wordsPerMinute = 200) {
  const words = text ? text.split(/\s+/).length : 0;
  return Math.max(1, Math.ceil(words / wordsPerMinute));
}