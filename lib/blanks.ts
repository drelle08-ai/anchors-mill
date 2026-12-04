import ExcelJS from 'exceljs'
import { SIZES } from '@/lib/products'

/** Blank garments use the adult size chart. */
export const BLANK_SIZES = SIZES.adult

/** Display order for garment types; anything else sorts after these, alphabetically. */
const GARMENT_ORDER = ['t-shirt', 'long sleeve', 'sweatshirt', 'hoodie', 'onesie']

const MAX_UNITS = 9999

/** Trims and collapses inner spaces: "  Shaka  Wear " -> "Shaka Wear". */
export function tidy(text: string) {
  return text.replace(/\s+/g, ' ').trim()
}

/** Matching key for one blank: case and extra spaces don't matter. */
export function blankKey(garment: string, brand: string, color: string) {
  return [garment, brand, color].map((t) => tidy(t).toLowerCase()).join('|')
}

export type BlankRow = { garment: string; brand: string; color: string; counts: Record<string, number> }

export type ParseResult = {
  /** One entry per blank (duplicate rows combined), sizes with 0 left out. */
  blanks: BlankRow[]
  total: number
  /** Plain-language notes about rows that were skipped. */
  skipped: string[]
}

/** Spreadsheet header text for a size column ("XXL" and "2X" also count as 2XL). */
function sizeFromHeader(text: string) {
  const t = text.toUpperCase().replace(/\s+/g, '')
  const aliases: Record<string, string> = { XXL: '2XL', '2X': '2XL', XXXL: '3XL', '3X': '3XL', SMALL: 'S', MEDIUM: 'M', LARGE: 'L' }
  const size = aliases[t] ?? t
  return BLANK_SIZES.includes(size) ? size : null
}

/** A cell's value as plain text (formulas give their result). */
function cellText(cell: ExcelJS.Cell) {
  const v = cell.value
  if (v == null) return ''
  if (typeof v === 'object') {
    if ('result' in v) return v.result == null ? '' : String(v.result)
    if ('richText' in v) return v.richText.map((r) => r.text).join('')
    if ('text' in v) return String(v.text)
  }
  return String(v)
}

/**
 * Reads the inventory spreadsheet: the first sheet with a header row containing
 * Garment, Brand, Color and size columns (S, M, L, XL, 2XL, 3XL). Rows whose
 * "Product / design" is filled in with something other than "Blank" are printed
 * items, so they're skipped. Rows with the same garment, brand and color are combined.
 */
export async function parseInventoryFile(data: ArrayBuffer): Promise<ParseResult> {
  const workbook = new ExcelJS.Workbook()
  try {
    await workbook.xlsx.load(data)
  } catch {
    throw new Error('That file couldn’t be read. Please upload the inventory as an Excel (.xlsx) file.')
  }

  for (const sheet of workbook.worksheets) {
    // Find the header row.
    let headerRow = 0
    const columns: { garment?: number; brand?: number; color?: number; design?: number; sizes: Map<number, string> } = { sizes: new Map() }
    sheet.eachRow((row, rowNumber) => {
      if (headerRow) return
      const found: typeof columns = { sizes: new Map() }
      row.eachCell((cell, col) => {
        const t = tidy(cellText(cell)).toLowerCase()
        if (t === 'garment') found.garment = col
        else if (t === 'brand') found.brand = col
        else if (t === 'color' || t === 'colour') found.color = col
        else if (t.startsWith('product') || t === 'design') found.design = col
        else {
          const size = sizeFromHeader(cellText(cell))
          if (size) found.sizes.set(col, size)
        }
      })
      if (found.garment && found.brand && found.color && found.sizes.size) {
        headerRow = rowNumber
        Object.assign(columns, found)
      }
    })
    if (!headerRow) continue

    const byKey = new Map<string, BlankRow>()
    const skipped: string[] = []
    let total = 0
    sheet.eachRow((row, rowNumber) => {
      if (rowNumber <= headerRow) return
      const garment = tidy(cellText(row.getCell(columns.garment!)))
      const brand = tidy(cellText(row.getCell(columns.brand!)))
      const color = tidy(cellText(row.getCell(columns.color!)))
      const design = columns.design ? tidy(cellText(row.getCell(columns.design))) : ''

      const counts: Record<string, number> = {}
      const problems: string[] = []
      for (const [col, size] of columns.sizes) {
        const text = tidy(cellText(row.getCell(col)))
        if (!text) continue
        const n = Number(text)
        if (!Number.isInteger(n) || n < 0 || n > MAX_UNITS) problems.push(`${size} “${text}”`)
        else if (n > 0) counts[size] = n
      }
      const rowTotal = Object.values(counts).reduce((a, b) => a + b, 0)
      if (!garment && !brand && !color && !rowTotal && !problems.length) return // empty row

      if (design && design.toLowerCase() !== 'blank') {
        skipped.push(`Row ${rowNumber} (${design}) is a printed item, not a blank. Enter printed items under Shop inventory.`)
        return
      }
      if (!garment || !brand || !color) {
        skipped.push(`Row ${rowNumber} is missing its garment, brand or color.`)
        return
      }
      if (problems.length) {
        skipped.push(`Row ${rowNumber} (${brand} ${color}) has a count that isn’t a whole number: ${problems.join(', ')}.`)
        return
      }
      if (!rowTotal) return

      const key = blankKey(garment, brand, color)
      const blank = byKey.get(key) ?? { garment, brand, color, counts: {} }
      for (const [size, n] of Object.entries(counts)) blank.counts[size] = (blank.counts[size] ?? 0) + n
      byKey.set(key, blank)
      total += rowTotal
    })
    return { blanks: [...byKey.values()], total, skipped }
  }

  throw new Error('No inventory table found. The file needs a header row with Garment, Brand, Color and size columns (S, M, L, XL, 2XL, 3XL).')
}

/** Sort key: garment type in GARMENT_ORDER, then brand, then color. */
export function compareBlanks(a: { garment: string; brand: string; color: string }, b: { garment: string; brand: string; color: string }) {
  const rank = (g: string) => {
    const i = GARMENT_ORDER.indexOf(g.toLowerCase())
    return i === -1 ? GARMENT_ORDER.length : i
  }
  return rank(a.garment) - rank(b.garment) || a.garment.localeCompare(b.garment) || a.brand.localeCompare(b.brand) || a.color.localeCompare(b.color)
}

/** Builds a spreadsheet of current blank counts, in the same layout as the owners' inventory sheet. */
export async function buildInventoryFile(blanks: BlankRow[]) {
  const workbook = new ExcelJS.Workbook()
  const sheet = workbook.addWorksheet('Inventory')
  const sizeCols = BLANK_SIZES.length
  const totalCol = 5 + sizeCols // A-D are text, then sizes, then Total
  const lastRow = 3 + blanks.length

  sheet.getCell('A1').value = 'Total pieces on hand'
  sheet.getCell('B1').value = { formula: `SUM(${colLetter(totalCol)}4:${colLetter(totalCol)}${Math.max(lastRow, 4)})`, result: blanks.reduce((n, b) => n + Object.values(b.counts).reduce((a, c) => a + c, 0), 0) }
  sheet.getCell('A1').font = { bold: true }
  sheet.getCell('D1').value = `Downloaded ${new Date().toLocaleDateString('en-US', { timeZone: 'America/New_York', dateStyle: 'medium' })}`

  const header = sheet.getRow(3)
  header.values = ['Garment', 'Product / design', 'Brand', 'Color', ...BLANK_SIZES, 'Total']
  header.font = { bold: true }

  blanks.forEach((b, i) => {
    const r = 4 + i
    const row = sheet.getRow(r)
    row.values = [b.garment, 'Blank', b.brand, b.color, ...BLANK_SIZES.map((s) => b.counts[s] || null)]
    const rowTotal = Object.values(b.counts).reduce((a, c) => a + c, 0)
    row.getCell(totalCol).value = { formula: `SUM(${colLetter(5)}${r}:${colLetter(4 + sizeCols)}${r})`, result: rowTotal }
  })

  sheet.columns.forEach((col, i) => {
    col.width = i < 4 ? [14, 16, 24, 14][i] : 8
  })
  sheet.views = [{ state: 'frozen', ySplit: 3 }]

  return Buffer.from(await workbook.xlsx.writeBuffer())
}

function colLetter(n: number) {
  let s = ''
  while (n > 0) {
    const m = (n - 1) % 26
    s = String.fromCharCode(65 + m) + s
    n = Math.floor((n - 1) / 26)
  }
  return s
}
