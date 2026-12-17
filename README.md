# BalanceLab

A student-focused material-balance learning workspace built with React, Vite, Node.js and Express.

## Features
- Overall and component material-balance calculations.
- Two-stream mixer and stream splitter calculations.
- Process diagram workspace: paste a question to create a draft block-flow sequence from recognized equipment and operation terms.
- Add or remove user-defined unit-operation blocks, so the diagram is not restricted to a fixed unit-operation list.
- Responsive interface, PWA manifest and local calculation API.

## Requirements
- Node.js 18.18 or newer (Node.js 20 LTS recommended).

## Run locally
1. Extract the ZIP and open the `BalanceLab` folder in VS Code.
2. Open a terminal in the folder that contains `package.json`.
3. Run `npm install`.
4. If npm reports that the `esbuild` install script is not approved, run `npm install-scripts approve esbuild` and then `npm rebuild esbuild`.
5. Run `npm run dev`.
6. Open `http://localhost:5175`.

The Vite client starts at port 5175 (if that port is busy, Vite automatically selects the next available port and prints the correct address). The API uses port 3001.

## Checks
- `npm test` runs the calculation API tests.
- `npm run build` creates the production client bundle in `dist/`.

## Important scope and engineering limitations
The diagram generator uses local keyword recognition to draft a sequential block-flow diagram. It does not understand every possible natural-language problem, infer every stream connection, solve arbitrary flowsheets, or validate process topology. A generated diagram is a starting point: check unit-operation order, branches, recycle and purge streams, stream labels, and process assumptions against the original question. You can add any unit operation by name in the diagram editor.

The numerical solver currently supports the listed overall balance, component balance, two-stream mixer and splitter cases. Adding a unit-operation block to a diagram does not automatically add a rigorous mathematical model for that equipment. More advanced operations need their own equations, property models, specifications and tests before their numerical results can be trusted.


## Photograph or upload a question

In **Process diagram**, use **Take photo** on a phone/tablet or **Upload image** on any device. Supported common image formats include JPEG, PNG and WebP; images are limited to 12 MB. Select **Extract text from image** to run English OCR in the browser, then review and correct the extracted text before generating the draft process diagram.

The first OCR run downloads the Tesseract.js browser engine, its worker, and English language data from public CDNs, so an internet connection is required for the first scan. If the CDN is blocked by a school or office network, try another connection and retry. The selected image is processed in the browser and is not uploaded to the BalanceLab calculation API. Clear the image when finished. OCR can misread handwriting, subscripts, symbols and low-quality photographs. A low-confidence warning is shown when the recognition score is low; always verify every extracted equation, number and unit against the original before using it.
