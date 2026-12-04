import { visit } from "unist-util-visit";
import type { Root, Element, Text } from "hast";

const YOUTUBE_RE =
  /(?:https?:\/\/)?(?:www\.)?(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})/;

function isShorts(url: string): boolean {
  return /youtube\.com\/shorts\//.test(url);
}

export function rehypeYouTube() {
  return (tree: Root) => {
    visit(tree, "element", (node: Element, index, parent) => {
      if (node.tagName !== "p" || !parent || index === undefined) return;

      const children = node.children.filter(
        (c) => !(c.type === "text" && !c.value.trim()),
      );

      let url: string | undefined;

      if (
        children.length === 1 &&
        children[0].type === "element" &&
        children[0].tagName === "a"
      ) {
        url = children[0].properties?.href as string | undefined;
      }

      if (
        children.length === 1 &&
        children[0].type === "text"
      ) {
        const text = (children[0] as Text).value.trim();
        if (YOUTUBE_RE.test(text)) url = text;
      }

      if (!url) return;

      const match = url.match(YOUTUBE_RE);
      if (!match) return;

      const videoId = match[1];
      const short = isShorts(url);

      const wrapper: Element = {
        type: "element",
        tagName: "figure",
        properties: {
          className: ["yt-embed", short ? "yt-embed--short" : "yt-embed--wide"],
        },
        children: [
          {
            type: "element",
            tagName: "div",
            properties: { className: ["yt-embed__inner"] },
            children: [
              {
                type: "element",
                tagName: "iframe",
                properties: {
                  src: `https://www.youtube-nocookie.com/embed/${videoId}?rel=0`,
                  title: "YouTube video player",
                  frameBorder: "0",
                  allow:
                    "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture",
                  allowFullScreen: true,
                  loading: "lazy",
                },
                children: [],
              },
            ],
          },
        ],
      };

      parent.children.splice(index, 1, wrapper);
    });
  };
}
