/**
 * Dalbo iyo Faa'iido — "Deep Oceanic Blue & Warm Sand" brand palette
 * Synced from artifacts/sourcing-app/src/index.css
 */
const colors = {
  light: {
    // Legacy aliases
    text: '#1A2640',
    tint: '#162B61',

    // Core surfaces
    background: '#FAF9F5',
    foreground: '#1A2640',

    // Cards / elevated surfaces
    card: '#FFFFFF',
    cardForeground: '#1A2640',

    // Primary action: deep navy
    primary: '#162B61',
    primaryForeground: '#FFFFFF',

    // Secondary
    secondary: '#EDE9E0',
    secondaryForeground: '#162B61',

    // Muted / subdued
    muted: '#EEECE7',
    mutedForeground: '#626E87',

    // Accent: warm amber
    accent: '#F5A613',
    accentForeground: '#FFFFFF',

    // Destructive
    destructive: '#D93535',
    destructiveForeground: '#FFFFFF',

    // Borders & inputs
    border: '#E2DDD5',
    input: '#E2DDD5',

    // Extra
    success: '#16A34A',
    warning: '#D97706',
  },

  dark: {
    text: '#F2F2F2',
    tint: '#F5A613',

    background: '#0F1829',
    foreground: '#F2F2F2',

    card: '#1A2640',
    cardForeground: '#F2F2F2',

    primary: '#F5A613',
    primaryForeground: '#0F1829',

    secondary: '#1E3055',
    secondaryForeground: '#F2F2F2',

    muted: '#1E3055',
    mutedForeground: '#8A97B0',

    accent: '#F5A613',
    accentForeground: '#0F1829',

    destructive: '#EF4444',
    destructiveForeground: '#FFFFFF',

    border: '#243558',
    input: '#243558',

    success: '#22C55E',
    warning: '#FBBF24',
  },

  // Border radius synced from web app --radius: 0.5rem = 8px
  radius: 8,
};

export default colors;
