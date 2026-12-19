import fs from 'node:fs';
import * as pdfjs from 'file:///D:/REA%20cloned%20apps/evalBee%20v2/node_modules/pdfjs-dist/legacy/build/pdf.mjs';
const f='D:/REA cloned apps/spikes/zedu-night-11-targeted-release-gates/pdf-package/unicode-longname.pdf';
const doc=await pdfjs.getDocument({data:new Uint8Array(fs.readFileSync(f)),useSystemFonts:true}).promise;
let text='';for(let i=1;i<=doc.numPages;i++){const p=await doc.getPage(i);const c=await p.getTextContent();text+=c.items.map(x=>x.str).join(' ')+'\n'}
console.log(JSON.stringify({pages:doc.numPages,text:text.slice(0,1200)},null,2));