import loadGS from './vendor/gs.js';

let compiled;
async function engine() {
  compiled ??= WebAssembly.compileStreaming(fetch(new URL('./vendor/gs.wasm', import.meta.url)));
  const wasm = await compiled;
  const log = [];
  const gs = await loadGS({
    print: t => log.push(t),
    printErr: t => log.push(t),
    instantiateWasm(imports, done) {
      WebAssembly.instantiate(wasm, imports).then(i => done(i, wasm));
      return {};
    },
  });
  return { gs, log };
}

function run(gs, log, args) {
  let code;
  try { code = gs.callMain(args); } catch (e) { code = e.status ?? 1; }
  if (code !== 0) {
    const locked = log.some(l => /password/i.test(l));
    throw new Error(locked ? 'This PDF is password protected. Remove the password first.' : 'The PDF engine could not read this file.');
  }
}

async function rewrite(input, { dpi, q }) {
  const { gs, log } = await engine();
  gs.FS.writeFile('in.pdf', input);
  const dict = `<< /QFactor ${q} /Blend 1 /HSamples [2 1 1 2] /VSamples [2 1 1 2] >>`;
  run(gs, log, [
    '-sDEVICE=pdfwrite', '-dNOPAUSE', '-dBATCH', '-dSAFER', '-dCompatibilityLevel=1.6',
    '-dDetectDuplicateImages=true', '-dCompressFonts=true', '-dSubsetFonts=true',
    '-dPassThroughJPEGImages=false',
    '-dDownsampleColorImages=true', '-dColorImageDownsampleType=/Bicubic', `-dColorImageResolution=${dpi}`, '-dColorImageDownsampleThreshold=1.0',
    '-dDownsampleGrayImages=true', '-dGrayImageDownsampleType=/Bicubic', `-dGrayImageResolution=${dpi}`, '-dGrayImageDownsampleThreshold=1.0',
    '-sOutputFile=out.pdf',
    '-c', `<< /ColorACSImageDict ${dict} /ColorImageDict ${dict} /GrayACSImageDict ${dict} /GrayImageDict ${dict} >> setdistillerparams`,
    '-f', 'in.pdf',
  ]);
  return gs.FS.readFile('out.pdf');
}

onmessage = async ({ data }) => {
  try {
    postMessage({ ok: true, result: await rewrite(data.input, data.options) });
  } catch (e) {
    postMessage({ ok: false, error: e.message || String(e) });
  }
};
