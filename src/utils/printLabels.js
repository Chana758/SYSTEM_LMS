/**
 * printLabels.js — barcode stickers for book copies on A4 label sheets (05/12).
 * Each sticker: Code 128 (any USB scanner) + small QR (phone camera) + barcode text,
 * short title and shelf. Real millimetres, so it lines up with the sticker sheet.
 */
import QRCode from 'qrcode'
import { code128Svg } from './code128'

// Common A4 sticker sheets (cols × rows, label size, sheet margins, gaps) in mm
export const LABEL_SHEETS = {
  '3x8': { cols: 3, rows: 8, w: 70, h: 37.125, top: 0, left: 0, gapX: 0, gapY: 0, name: 'A4 · 24 (70 × 37 mm)' },
  '3x7': { cols: 3, rows: 7, w: 63.5, h: 38.1, top: 15.15, left: 7.2, gapX: 2.5, gapY: 0, name: 'A4 · 21 (63.5 × 38.1 mm)' },
  '4x10': { cols: 4, rows: 10, w: 48.5, h: 25.4, top: 21.5, left: 8, gapX: 0, gapY: 0, name: 'A4 · 40 (48.5 × 25.4 mm)' },
}

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))

/**
 * @param {Array<{barcode:string,title?:string,shelf?:string}>} labels
 * @param {{sheet?:string, startAt?:number, withQr?:boolean, library?:string}} options
 *        startAt = first free sticker on a sheet that was partly used (1 = top left)
 */
export async function printLabels(labels, { sheet = '3x8', startAt = 1, withQr = true, library = '' } = {}) {
  const s = LABEL_SHEETS[sheet] || LABEL_SHEETS['3x8']
  const perPage = s.cols * s.rows
  const small = s.h < 30

  const qr = withQr
    ? await Promise.all(labels.map((l) => QRCode.toDataURL(l.barcode, { margin: 0, width: 160, errorCorrectionLevel: 'M' })))
    : []

  const cells = [...Array(Math.max(0, (startAt || 1) - 1)).fill(null), ...labels.map((l, i) => ({ ...l, qr: qr[i] }))]
  const pages = []
  for (let i = 0; i < cells.length; i += perPage) pages.push(cells.slice(i, i + perPage))

  const cell = (l) => l
    ? `<div class="lbl">
        <div class="top">
          <div class="txt">
            ${library && !small ? `<div class="lib">${esc(library)}</div>` : ''}
            <div class="title">${esc(l.title || '')}</div>
            ${l.shelf ? `<div class="shelf">${esc(l.shelf)}</div>` : ''}
          </div>
          ${l.qr ? `<img class="qr" src="${l.qr}" alt="">` : ''}
        </div>
        <div class="bar">${code128Svg(l.barcode)}</div>
        <div class="code">${esc(l.barcode)}</div>
      </div>`
    : '<div class="lbl empty"></div>'

  const html = `<!doctype html><html><head><meta charset="utf-8"><title>Labels</title>
<style>
  @page { size: A4; margin: 0 }
  * { box-sizing: border-box; margin: 0; padding: 0 }
  body { font-family: 'Kantumruy Pro', 'Noto Sans Khmer', Arial, sans-serif; color: #000 }
  .page { width: 210mm; height: 297mm; padding: ${s.top}mm 0 0 ${s.left}mm; page-break-after: always; overflow: hidden;
    display: grid; grid-template-columns: repeat(${s.cols}, ${s.w}mm); grid-auto-rows: ${s.h}mm; column-gap: ${s.gapX}mm; row-gap: ${s.gapY}mm }
  .page:last-child { page-break-after: auto }
  .lbl { padding: ${small ? 1.2 : 2.5}mm ${small ? 2 : 3.5}mm; display: flex; flex-direction: column; overflow: hidden }
  .top { display: flex; gap: 2mm; flex: 1; min-height: 0 }
  .txt { flex: 1; min-width: 0; overflow: hidden }
  .lib { font-size: 6.5pt; font-weight: 700; text-transform: uppercase; letter-spacing: .3px; color: #333 }
  .title { font-size: ${small ? 6.5 : 8}pt; font-weight: 700; line-height: 1.25; max-height: ${small ? 2 : 3}.6em; overflow: hidden }
  .shelf { font-size: ${small ? 6 : 7}pt; color: #333 }
  .qr { width: ${small ? 9 : 13}mm; height: ${small ? 9 : 13}mm; flex-shrink: 0 }
  .bar svg { width: 100%; height: ${small ? 7 : 10}mm; display: block }
  .code { font-family: 'Courier New', monospace; font-size: ${small ? 7 : 8.5}pt; font-weight: 700; text-align: center; letter-spacing: .5px }
  @media screen { body { background: #e5e7eb } .page { background: #fff; margin: 10px auto; box-shadow: 0 1px 6px rgba(0,0,0,.2) }
    .lbl { outline: 1px dashed #cbd5e1 } }
</style></head><body>
${pages.map((p) => `<div class="page">${p.map(cell).join('')}</div>`).join('')}
<script>window.onload = () => setTimeout(() => window.print(), 300)<\/script>
</body></html>`

  const win = window.open('', '_blank')
  if (!win) return false
  win.document.open()
  win.document.write(html)
  win.document.close()
  return true
}
