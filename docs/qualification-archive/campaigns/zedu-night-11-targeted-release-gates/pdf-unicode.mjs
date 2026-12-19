import fs from 'node:fs';
import { buildClassResultsPDF } from 'file:///D:/REA%20cloned%20apps/evalBee%20v2/src/services/reports.js';
const exam={id:'unicode-exam',name:'Long Name & Unicode Inspection',classId:'Class 9-A Morning',subjectLabel:'Physics',academicYear:'2026-27',instituteName:'Zedu School and College',maxMarks:100};
const names=['Muhammad Abdul Rahman Siddiqui-Worthington the Third','عائشة خان','Zoë Ångström-Łukasiewicz','李小龙'];
const models=names.map((name,i)=>({exam,student:{studentId:'00070'+(i+1),rollNumber:'00070'+(i+1),studentName:name},result:{id:'u'+i,obtainedMarks:75-i*5,maximumMarks:100,percentage:75-i*5,grade:'B',rank:i+1,percentile:80,status:'complete',provisional:false,reviewCount:0,setId:'01'},questions:[],reads:[],sheet:{}}));
const pdf=await buildClassResultsPDF({models,exam});
fs.writeFileSync('D:/REA cloned apps/spikes/zedu-night-11-targeted-release-gates/pdf-package/unicode-longname.pdf',Buffer.from(pdf));
console.log(JSON.stringify({bytes:pdf.length,names},null,2));