# Boredom Tools

Compress, organize, merge, split, watermark and sign PDFs, and convert between PDF and images. Make QR codes for links, Wi-Fi and WhatsApp.
There is also a small idle freshwater aquarium, saved in the browser. Its fish facts were checked against Wikipedia, FishBase, Seriously Fish and Fishkeeper.
Static site. All processing happens in the browser.

Changing the interface? Read [DESIGN.md](DESIGN.md) first.

## Run on your computer
    python3 -m http.server 8000
Open http://localhost:8000 (opening index.html by double click will not work).

## Deploy to Cloudflare
    npx wrangler pages deploy . --project-name my-pdf-tools
`_headers` blocks the page from connecting to any other site.

## Licenses
Ghostscript WASM (@okathira/ghostpdl-wasm 1.1.0): AGPL-3.0, source at
https://github.com/okathira/ghostpdl-wasm. If you share the site publicly,
publish this app's source too. pdf.js: Apache-2.0. pdf-lib, fflate, SortableJS and qrcode-generator: MIT. Nunito and DotGothic16 fonts: OFL-1.1.

Music and sounds: public domain (CC0), see [sound/SOURCES.md](sound/SOURCES.md).

## Deploy to Vercel
    npx vercel --prod
`vercel.json` sets the same security headers there.
