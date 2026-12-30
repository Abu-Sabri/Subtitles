# Bundled font assets

- **Inter** — Inter Project Authors, SIL Open Font License 1.1. The Latin variable WOFF2 is distributed without glyph changes. See `Inter-LICENSE.txt`.
- **Noto Sans Arabic** — Noto Project Authors, SIL Open Font License 1.1. See `Noto-Arabic-LICENSE.txt`.
  - `noto-sans-arabic.woff2` and `noto-sans-arabic-latin.woff2` are the unmodified Google Fonts variable web assets used by the interface.
  - The two static TTF files use the original Noto glyphs. Family-metadata values were normalized to **Noto Sans Arabic** so JASSUB/libass can select Regular and Bold reliably in the browser preview.

## Self-hosted preset fonts

`preset-fonts.css` and the Arabic/Latin WOFF2 subsets for **Amiri, Cairo, Changa, IBM Plex Sans Arabic, and Tajawal** are bundled locally. Every supplied weight is included, plus Amiri italic. The original Google Fonts `unicode-range` declarations are preserved, and each family's OFL license is included as `<family>-OFL.txt`.

Sources: https://fonts.google.com and https://github.com/google/fonts (with IBM Plex/Tajawal licenses mirrored by their official Fontsource packages).

Sources:
- Inter: https://github.com/rsms/inter and https://fonts.google.com/specimen/Inter
- Noto Sans Arabic: https://github.com/notofonts/arabic and https://fonts.google.com/noto/specimen/Noto+Sans+Arabic
