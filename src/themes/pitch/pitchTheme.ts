import {defineTheme} from '@astryxdesign/core/theme';
import {neutralTheme} from '@astryxdesign/theme-neutral';

/**
 * IM Cricket brand theme: Astryx neutral + a IM MATCH navy accent (from the logo).
 * Rebuild after edits:  npx astryx theme build src/themes/pitch/pitchTheme.ts
 */
export const pitchTheme = defineTheme({
  name: 'pitch',
  extends: neutralTheme,
  color: {
    accent: ['#0B3B9F', '#7C9CFF'],
    neutralStyle: 'cool',
  },
  radius: {base: 6, multiplier: 1.25},
  tokens: {
    // Pin the fill to the logo's navy (#003080 family); dark mode uses a lifted periwinkle.
    '--color-accent': ['#0B3B9F', '#9DB0FF'],
  },
});
