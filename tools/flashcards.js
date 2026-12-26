/* Printable flashcards: node tools/flashcards.js <outDir> → one HTML per lesson (A4, 8 cards a page, fronts and backs for two-sided printing). */
const fs = require('fs'), path = require('path');
const { CARDS } = require('../shared/flashcards.js');
const out = process.argv[2] || '.'; const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const LABEL = k => (k[0] === 'f' ? 'Bepul kurs' : 'A1 kursi') + ' · ' + Number(k.slice(-2).replace('-', '')) + '-dars';
for (const k of Object.keys(CARDS)) {
  const { title, cards } = CARDS[k]; let h = '';
  for (let i = 0; i < cards.length; i += 8) {
    const c = cards.slice(i, i + 8), foot = '<footer>' + esc(LABEL(k) + ' · ' + title) + ' · @julia_polyglot</footer>';
    const size = s => s.length > 24 ? 's' : s.length > 13 ? 'm' : '';
    h += '<section>' + c.map(x => '<div class="c f"><i>' + x.e + '</i><b class="' + size(x.en) + '">' + esc(x.en) + '</b></div>').join('') + foot + '</section>';
    const back = []; for (let j = 0; j < c.length; j += 2) back.push(c[j + 1], c[j]); // columns swapped: matches the front after a long-edge flip
    h += '<section>' + back.map(x => '<div class="c k"><b class="' + size(x.uz) + '">' + esc(x.uz) + '</b><p>' + esc(x.ex) + '</p></div>').join('') + foot + '</section>';
  }
  fs.writeFileSync(path.join(out, k + '.html'), '<!doctype html><meta charset="utf-8"><style>@page{size:A4;margin:0}*{box-sizing:border-box}body{margin:0;font-family:Arial,"Noto Color Emoji",sans-serif;color:#132238}' +
    'section{position:relative;width:210mm;height:297mm;padding:10mm 10mm 13mm;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:repeat(4,1fr);break-after:page;overflow:hidden}section:last-child{break-after:auto}' +
    '.c{border:.3mm dashed #9AA8BC;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3mm;text-align:center;padding:5mm 7mm}.f i{font-style:normal;font-size:44pt;line-height:1.1}.f b{font-size:27pt;color:#1D4A86}.f b.m{font-size:21pt}.f b.s{font-size:17pt}' +
    '.k{background:#EFF4FB}.k b{font-size:22pt}.k b.m{font-size:18pt}.k b.s{font-size:16pt}.k p{margin:0;font-size:13.5pt;color:#1D4A86}footer{position:absolute;left:10mm;right:10mm;bottom:5mm;font-size:9pt;color:#5A6A81;text-align:center}</style>' + h);
}
