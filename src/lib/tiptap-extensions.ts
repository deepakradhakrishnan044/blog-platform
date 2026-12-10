import type { Extensions } from "@tiptap/core";
import CodeBlockLowlight from "@tiptap/extension-code-block-lowlight";
import Image from "@tiptap/extension-image";
import TextAlign from "@tiptap/extension-text-align";
import StarterKit from "@tiptap/starter-kit";
import { common, createLowlight } from "lowlight";

const lowlight = createLowlight(common);

export const editorExtensions: Extensions = [
  StarterKit.configure({
    codeBlock: false, // replaced by CodeBlockLowlight below
    heading: { levels: [2, 3, 4] }, // the article title is the page's H1
    link: {
      openOnClick: false,
      autolink: true,
      HTMLAttributes: { target: "_blank" },
    },
  }),
  CodeBlockLowlight.configure({ lowlight }),
  Image.configure({ HTMLAttributes: { loading: "lazy" } }),
  TextAlign.configure({ types: ["heading", "paragraph"] }),
];