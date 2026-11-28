// Colour themes. The CSS for each lives in globals.css under html[data-theme=…]; this list drives the picker.
export const THEMES = {
  "plum": {
    "label": "Lavender & plum",
    "swatch": [
      "#6b3fa0",
      "#241f30",
      "#e9e0f6"
    ]
  },
  "graphite": {
    "label": "Graphite",
    "swatch": [
      "#2b2d31",
      "#1e2023",
      "#e6e6e3"
    ]
  },
  "teal": {
    "label": "Teal ledger",
    "swatch": [
      "#136e61",
      "#192b29",
      "#d3ede8"
    ]
  },
  "forest": {
    "label": "Forest",
    "swatch": [
      "#2b6f25",
      "#1b2b1a",
      "#d8eed5"
    ]
  },
  "aubergine": {
    "label": "Aubergine",
    "swatch": [
      "#78356c",
      "#2b1b2b",
      "#efdcec"
    ]
  }
} as const;

export type ThemeId = keyof typeof THEMES;
export const THEME_COOKIE = "caorg_theme";
export const DEFAULT_THEME: ThemeId = "plum";

export function asTheme(v: string | undefined | null): ThemeId {
  return v && v in THEMES ? (v as ThemeId) : DEFAULT_THEME;
}
