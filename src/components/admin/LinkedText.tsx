import { Fragment } from "react";
import { isWebLink } from "@/lib/custom-order";

const URL_PART = /(https?:\/\/[^\s]+)/g;

// Customer text with any http(s) links made clickable. Other schemes stay plain text.
export function LinkedText({ text }: { text: string }) {
  return text.split(URL_PART).map((part, index) =>
    index % 2 === 1 && isWebLink(part) ? (
      <a key={index} href={part} target="_blank" rel="noopener noreferrer nofollow" className="break-all text-mauve-deep hover:underline">{part}</a>
    ) : (
      <Fragment key={index}>{part}</Fragment>
    ),
  );
}
