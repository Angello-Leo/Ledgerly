// © 2026 Leo Angello P. Visto. All rights reserved. Proprietary software — unauthorized copying, reproduction, or distribution is prohibited.
// Seasonal themes. Change the months, symbols or colors here.
export const SEASONS = {
  newyear: { label: 'New Year', months: [1], icons: ['✨', '🎆', '🎉'], tint: '#eab308', motion: 'rise', count: 18 },
  valentines: { label: "Valentine's", months: [2], icons: ['❤️', '💕', '🌸'], tint: '#ec4899', motion: 'rise', count: 20 },
  summer: { label: 'Summer', months: [3, 4, 5], icons: ['☀️', '🌴', '🐚', '🍉'], tint: '#f59e0b', motion: 'rise', count: 14 },
  rainy: { label: 'Rainy season', months: [6, 7, 8, 9], icons: [''], tint: '#3b82f6', motion: 'rain', count: 60 },
  halloween: { label: 'Halloween', months: [10], icons: ['🎃', '🦇', '👻'], tint: '#f97316', motion: 'fall', count: 14 },
  autumn: { label: 'Autumn', months: [11], icons: ['🍂', '🍁'], tint: '#b45309', motion: 'fall', count: 18 },
  christmas: { label: 'Christmas snow', months: [12], icons: ['❄', '❅', '❆'], tint: '#38bdf8', motion: 'fall', count: 45 }
};

function saved() {
  try {
    return localStorage.getItem('bp_season') || 'auto';
  } catch {
    return 'auto';
  }
}

export const season = $state({ choice: saved() });

export function setSeason(choice) {
  season.choice = choice;
  try {
    localStorage.setItem('bp_season', choice);
  } catch {}
}

export function currentSeason() {
  if (season.choice === 'auto') {
    const month = new Date().getMonth() + 1;
    return Object.values(SEASONS).find((s) => s.months.includes(month)) || null;
  }
  return SEASONS[season.choice] || null;
}
