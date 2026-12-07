/**
 * Swatch colors for garment color names, matched by keyword (first match wins, so the more
 * specific names come first). Unknown names get a neutral grey so the page still works.
 */
const SWATCHES: [keyword: string, hex: string][] = [
  ['off black', '#262626'],
  ['heather gray', '#B7BAC0'],
  ['heather grey', '#B7BAC0'],
  ['heather oatmeal', '#D6C9AE'],
  ['heather', '#B7BAC0'],
  ['charcoal', '#3C3C3E'],
  ['black', '#111111'],
  ['white', '#FFFFFF'],
  ['natural', '#EFE7D6'],
  ['oatmeal', '#D6C9AE'],
  ['sand', '#D8C9A8'],
  ['bone', '#E9E2D0'],
  ['ivory', '#F4EEDC'],
  ['cream', '#F1E8CF'],
  ['khaki', '#B9A27A'],
  ['tan', '#C8A77A'],
  ['brown', '#6B4A2F'],
  ['navy', '#1F2F4F'],
  ['royal', '#2450A8'],
  ['cobalt', '#0047AB'],
  ['light blue', '#8DB6E0'],
  ['blue', '#2F6DB5'],
  ['teal', '#1E7A7A'],
  ['mint', '#A8D8C0'],
  ['forest', '#1F4A2F'],
  ['green', '#2F6B45'],
  ['olive', '#6B6B2E'],
  ['maroon', '#6B1E2A'],
  ['burgundy', '#6B1E2A'],
  ['red', '#A8232B'],
  ['orange', '#E07B2A'],
  ['gold', '#C9A227'],
  ['yellow', '#E8C547'],
  ['pink', '#E8A0B4'],
  ['purple', '#5B2A86'],
  ['gray', '#8E9196'],
  ['grey', '#8E9196'],
]

export function colorHex(name: string): string {
  const lower = name.toLowerCase()
  return SWATCHES.find(([keyword]) => lower.includes(keyword))?.[1] ?? '#BFC3C9'
}
