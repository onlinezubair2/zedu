import fs from 'node:fs';import * as pdfjs from 'file:///D:/REA%20cloned%20apps/evalBee%20v2/node_modules/pdfjs-dist/legacy/build/pdf.mjs';
const W='D:/REA cloned apps/spikes/zedu-night-13-arabic-extraction-followup';
const doc=await pdfjs.getDocument({data:new Uint8Array(fs.readFileSync(W+'/pdf-package/multilingual-class.pdf'))}).promise;
const pages=[];for(let i=1;i<=doc.numPages;i++){const p=await doc.getPage(i);const c=await p.getTextContent();pages.push(c.items.map(x=>x.str).join(' '))}
const out={extractor:'pdfjs-dist legacy',pages:doc.numPages,texts:pages,text:pages.join('\n')};
fs.writeFileSync(W+'/test-results/pdfjs-extraction.json',JSON.stringify(out,null,2));
console.log(JSON.stringify({pages:doc.numPages,length:out.text.length}));