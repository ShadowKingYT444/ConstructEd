// Turns whatever a student drops in into text: PDF, Word, slides, plain text, or a photo. All of it runs in the browser.
import { printed } from './rows.ts'

export type FileText = { text: string; photo: boolean }
type Tell = (share: number) => void

/** One file out of a .docx or .pptx, which are both zip archives. */
async function unzip(data: ArrayBuffer, want: RegExp): Promise<{ name: string; xml: string }[]> {
  const v = new DataView(data)
  let end = data.byteLength - 22
  while (end >= 0 && v.getUint32(end, true) !== 0x06054b50) end--
  if (end < 0) throw new Error('not a zip file')
  const out: { name: string; xml: string }[] = []
  let at = v.getUint32(end + 16, true)
  for (let n = v.getUint16(end + 10, true); n > 0; n--) {
    const [how, size, nameLength, extra, note, local] = [v.getUint16(at + 10, true), v.getUint32(at + 20, true), v.getUint16(at + 28, true), v.getUint16(at + 30, true), v.getUint16(at + 32, true), v.getUint32(at + 42, true)]
    const name = new TextDecoder().decode(new Uint8Array(data, at + 46, nameLength))
    if (want.test(name) && size < 20_000_000) {
      const from = local + 30 + v.getUint16(local + 26, true) + v.getUint16(local + 28, true)
      const raw = new Blob([new Uint8Array(data, from, size)])
      out.push({ name, xml: await new Response(how === 8 ? raw.stream().pipeThrough(new DecompressionStream('deflate-raw')) : raw.stream()).text() })
    }
    at += 46 + nameLength + extra + note
  }
  return out
}

/** Word keeps an equation as a tree. This writes it the way a student types it: x^2, (a)/(b), sqrt(x). */
function wordText(node: Element): string {
  const kids = (n: Element) => [...n.children].map(wordText).join('')
  const part = (name: string) => [...node.children].filter((c) => c.localName === name).map(kids).join('')
  const wrap = (t: string) => (/^[\w.]+$/.test(t.trim()) ? t.trim() : `(${t.trim()})`)
  switch (node.localName) {
    case 't': return node.textContent ?? ''
    case 'tab': return '  '
    case 'br': return '\n'
    case 'sSup': return `${wrap(part('e'))}^${wrap(part('sup'))}`
    case 'sSub': return `${part('e')}_${part('sub')}`
    case 'f': return `${wrap(part('num'))}/${wrap(part('den'))}`
    case 'rad': return `sqrt(${part('e')})`
    case 'd': return `(${part('e')})`
    case 'r': {
      const up = [...node.getElementsByTagName('*')].some((c) => c.localName === 'vertAlign' && [...c.attributes].some((a) => a.value === 'superscript'))
      const text = kids(node)
      return up && /^\s*[-−]?\w+\s*$/.test(text) ? `^${text.trim()}` : text
    }
    case 'rPr': case 'pPr': case 'instrText': case 'del': return ''
    default: return kids(node)
  }
}
export function officeText(xml: string, parse = (t: string) => new DOMParser().parseFromString(t, 'application/xml')): string {
  let n = 0
  return [...parse(xml).getElementsByTagName('*')]
    .filter((e) => e.localName === 'p' && e.parentElement?.closest?.('txbxContent') == null)
    .map((p) => {
      const text = wordText(p).trim()
      const numbered = [...p.children].some((c) => c.localName === 'pPr' && [...c.children].some((x) => x.localName === 'numPr'))
      if (!numbered || !text) return text
      n++
      return `${n}) ${text}`
    })
    .join('\n')
}

/** The mistakes a text reader makes on printed maths, where the rest of the line shows what was meant. */
export function mendPhoto(text: string): string {
  return text
    .split('\n')
    .map((row) => {
      let line = row.replace(/[—–−]/g, '-').replace(/[“”]/g, '"').replace(/(\d)\s*[xX]\s*(?=\d)/g, '$1 × ').replace(/\s+$/, '')
      line = line.replace(/\b(solve|factor|expand|simplify|differentiate|find)(?=\d|\(|[a-z](?![a-z]))/gi, '$1 ').replace(/^(\s*\d{1,2}[.)])(?=[a-z])/i, '$1 ')
      // A printed minus is long, and it is often read as "=". An equation has only one of those.
      if ((line.match(/=/g) ?? []).length === 2 && /[a-z]/i.test(line)) line = line.replace('=', '-')
      // "x? + 5x" and "x2 + 5x" are both x² with the small 2 misread.
      line = line.replace(/(?<![a-z])([a-z])[?"'*](?=\s*[-+=])/gi, '$1²')
      line = line.replace(/(?<![a-z])([a-z])2(?=\s*[-+=])/gi, '$1²')
      return line.replace(/^\s*[|l](?=\s*[.)]\s)/, '1').replace(/(?<=\d\s*)[Oo](?=\d|\b)/g, '0')
    })
    .join('\n')
    .replace(/\n\s*\n/g, '\n')
}

let reader: Promise<{ recognize: (image: Blob | HTMLCanvasElement) => Promise<{ data: { text: string } }> }> | null = null
let telling: Tell = () => {}
/** The text reader is 7 MB, so it is only fetched when the first photo arrives. */
async function readPhoto(image: Blob | HTMLCanvasElement): Promise<string> {
  reader ??= import('tesseract.js').then(({ createWorker }) => {
    const at = new URL('./ocr/', document.baseURI).href
    return createWorker('eng', 1, { workerPath: `${at}worker.min.js`, corePath: `${at}core.wasm.js`, langPath: at.replace(/\/$/, ''), workerBlobURL: false, logger: (m) => m.status === 'recognizing text' && telling(m.progress) })
  })
  try {
    return mendPhoto((await (await reader).recognize(image)).data.text)
  } catch (e) {
    reader = null
    throw e
  }
}

export async function readFile(file: File, tell: Tell = () => {}): Promise<FileText> {
  telling = tell
  const name = file.name.toLowerCase()
  if (file.type.startsWith('image/') || /\.(png|jpe?g|webp|bmp|gif)$/.test(name)) return { text: await readPhoto(file), photo: true }
  if (/\.(docx|pptx)$/.test(name)) {
    const parts = await unzip(await file.arrayBuffer(), /^(word\/document|ppt\/slides\/slide\d+)\.xml$/)
    const order = (n: string) => Number(n.match(/\d+/)?.[0] ?? 0)
    return { text: parts.sort((a, b) => order(a.name) - order(b.name)).map((p) => officeText(p.xml)).join('\n'), photo: false }
  }
  if (!/pdf$/.test(file.type || name)) {
    if (!/^text\/|json|^$/.test(file.type) || /\.(docx?|pages|zip|heic|xlsx?|ppt)$/.test(name)) throw new Error('unknown kind of file')
    return { text: (await file.text()).slice(0, 80_000), photo: false }
  }
  const pdf = await import('pdfjs-dist')
  pdf.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).href
  const doc = await pdf.getDocument({ data: await file.arrayBuffer() }).promise
  let text = ''
  for (let n = 1; n <= Math.min(doc.numPages, 20); n++) text += printed((await (await doc.getPage(n)).getTextContent()).items.filter((x) => 'str' in x)) + '\n'
  if (text.replace(/\s/g, '').length > 12) return { text, photo: false }
  // A scan has pictures of words in it and no words.
  const pages = Math.min(doc.numPages, 6)
  const read: string[] = []
  for (let n = 1; n <= pages; n++) {
    telling = (share) => tell((n - 1 + share) / pages)
    const page = await doc.getPage(n)
    const viewport = page.getViewport({ scale: 2.4 })
    const canvas = Object.assign(document.createElement('canvas'), { width: viewport.width, height: viewport.height })
    await page.render({ canvas, viewport }).promise
    read.push(await readPhoto(canvas))
  }
  return { text: read.join('\n'), photo: true }
}
