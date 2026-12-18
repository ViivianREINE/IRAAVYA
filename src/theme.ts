// IRAAVYA design tokens: dusty rose gold, dusty pink, off-white, beige and soft brown.
export const C = {
  bg: '#FBF5EF', // off-white
  bg2: '#F6ECE3',
  paper: '#FFFDFB',
  beige: '#EFE3D3',
  beigeDeep: '#E2CFBA',
  blush: '#F6E4DF',
  pink: '#E8C4C0', // dusty pink
  pinkDeep: '#D8A7A7',
  rose: '#B76E79', // dusty rose gold
  roseDeep: '#9C5560',
  gold: '#C9A27E', // rose-gold shimmer
  goldSoft: '#E8C9B0',
  brown: '#6B4E43',
  ink: '#4A3530',
  muted: '#9A837A',
  line: '#EEDFD3',
  sage: '#9BAE9F', // a quiet green kept only for "calm" cues
  sageBg: '#EEF2EC',
  alert: '#A8423F',
  alertBg: '#FBECEB',
  white: '#FFFFFF',
};

export const GRAD = {
  page: ['#FBF5EF', '#F8EAE4', '#F3E6DA'] as const,
  rose: ['#E8C1B0', '#D69C9A', '#B76E79'] as const,
  roseSoft: ['#FFFFFF', '#F6E4DF'] as const,
  beige: ['#FFFDFB', '#EFE3D3'] as const,
  calm: ['#FFFDFB', '#EEF2EC'] as const,
  gold: ['#F3DCC8', '#C9A27E'] as const,
};

export const F = {
  serif: 'Fraunces_400Regular',
  serifMed: 'Fraunces_500Medium',
  serifItalic: 'Fraunces_400Regular_Italic',
  sans: 'Inter_400Regular',
  sansMed: 'Inter_500Medium',
  sansBold: 'Inter_600SemiBold',
};

export const R = { card: 26, pill: 999, input: 16 };

export const shadow = {
  shadowColor: '#9C5560',
  shadowOpacity: 0.1,
  shadowRadius: 18,
  shadowOffset: { width: 0, height: 8 },
  elevation: 3,
};
