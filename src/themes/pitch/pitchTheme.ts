import {defineTheme} from '@astryxdesign/core/theme';
import {neutralTheme} from '@astryxdesign/theme-neutral';

/**
 * IM MATCH 2026 theme for the Astryx dialogs/drawer: neutral base + Stitch royal blue (#0B2C6B).
 * Rebuild after edits:  npx astryx theme build src/themes/pitch/pitchTheme.ts
 */
export const pitchTheme = defineTheme({
  name: 'pitch',
  extends: neutralTheme,
  color: {
    accent: ['#0B2C6B', '#0B2C6B'],
    neutralStyle: 'cool',
  },
  radius: {base: 6, multiplier: 1.25},
  tokens: {
    // Stitch "royal-blue" fill. The site is light-only, so the dark value is unused.
    '--color-accent': ['#0B2C6B', '#1749A2'],
  },
});
