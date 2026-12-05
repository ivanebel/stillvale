import type { CSSProperties } from "react";
import { ITEMS } from "../../engine/content";
import type { ItemId } from "../../engine/types";

type ItemIconProps = {
  itemId: ItemId;
  size?: "sm" | "md" | "lg";
  muted?: boolean;
};

export function ItemIcon({ itemId, size = "md", muted = false }: ItemIconProps) {
  const item = ITEMS[itemId];
  if (!item) return null;
  return (
    <span
      className={`item-icon item-icon--${size}${muted ? " is-muted" : ""}`}
      style={{ "--tint": item.tint } as CSSProperties}
      title={item.name}
      aria-hidden="true"
    >
      {item.icon}
    </span>
  );
}

type GlyphIconProps = {
  glyph: string;
  tint?: string;
  size?: "sm" | "md" | "lg";
  muted?: boolean;
};

export function GlyphIcon({ glyph, tint = "#8fbf8a", size = "md", muted = false }: GlyphIconProps) {
  return (
    <span
      className={`item-icon item-icon--${size}${muted ? " is-muted" : ""}`}
      style={{ "--tint": tint } as CSSProperties}
      aria-hidden="true"
    >
      {glyph}
    </span>
  );
}
