import fs from 'node:fs';
import path from 'node:path';
import * as pdfjs from 'file:///D:/REA%20cloned%20apps/evalBee%20v2/node_modules/pdfjs-dist/legacy/build/pdf.mjs';
const W='D:/REA cloned apps/spikes/zedu-night-12-multilingual-pdf-qualification';
const report=JSON.parse(fs.readFileSync(path.join(W,'test-results','multilingual-pdf.json')));
const norm=(s)=>String(s).normalize('NFKC').replace(/[\s\u00a0]+/g,'');
const rev=(s)=>[...norm(s)].reverse().join('');
const isArabic=(s)=>/[\u0600-\u06ff]/.test(s);
function find(all,name){const a=norm(all);if(a.includes(norm(name)))return true;const words=name.split(/\s+/).filter(Boolean);return words.every((w)=>isArabic(w)?a.includes(rev(w)):a.includes(norm(w)));}
const classText=report.extraction.sample;
const classAll=report.extraction.all||classText;
const classFound=report.fixtures.map((f)=>({name:f.name,found:find(classAll,f.name),mode:isArabic(f.name)?'normalized-arabic':'normalized'}) );
async function textOf(file){const doc=await pdfjs.getDocument({data:new Uint8Array(fs.readFileSync(path.join(W,'pdf-package',file)))}).promise;let t='';for(let i=1;i<=doc.numPages;i++){const p=await doc.getPage(i);const c=await p.getTextContent();t+=c.items.map(x=>x.str).join(' ')+'\n'}return{pages:doc.numPages,text:t}}
const indiv={};
for(const id of ['ar','zh','punct']){indiv[id]=await textOf(`individual-${id}.pdf`)}
const out={normalization:'NFKC, remove whitespace, Arabic presentation forms retained; reverse per Arabic word only for comparison',classFound,allClassNormalized:classFound.every(x=>x.found),individual:Object.fromEntries(Object.entries(indiv).map(([k,v])=>[k,{pages:v.pages,text:v.text.slice(0,320)}])),individualMatches:{ar:find(indiv.ar.text,'عائشة خان'),zh:indiv.zh.text.includes('李小龙'),punct:norm(indiv.punct.text).includes(norm('Renée O’Connor–Łukasz “Ł”'))}};
fs.writeFileSync(path.join(W,'test-results','pdf-normalized-verification.json'),JSON.stringify(out,null,2));
console.log(JSON.stringify(out,null,2));