import "server-only";
import type { Title } from "@davimax/core";

/** The creator who earns 70% of a title's sales, if it was uploaded by one. */
export function creatorOfTitle(title: Title): string | undefined {
  return title.source.type === "creator" ? title.source.creatorId : undefined;
}
