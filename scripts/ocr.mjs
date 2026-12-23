// Puts the free text reader for photos next to the app, so that no photo and no request leaves the browser for another site.
import { copyFileSync, mkdirSync } from 'node:fs'
const to = new URL('../public/ocr/', import.meta.url)
mkdirSync(to, { recursive: true })
const from = (path) => new URL(`../node_modules/${path}`, import.meta.url)
copyFileSync(from('tesseract.js/dist/worker.min.js'), new URL('worker.min.js', to))
copyFileSync(from('tesseract.js-core/tesseract-core-simd-lstm.wasm.js'), new URL('core.wasm.js', to))
copyFileSync(from('@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz'), new URL('eng.traineddata.gz', to))
