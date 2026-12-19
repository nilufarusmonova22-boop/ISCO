import JSZip from 'jszip';

function paragraph(value,size=23,color='202940',bold=false){
  const safe=Array.from(String(value??'')).filter(c=>c.charCodeAt(0)>=32||c==='\t').join('').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  return '<w:p><w:pPr><w:spacing w:after="140" w:line="330" w:lineRule="auto"/></w:pPr><w:r><w:rPr>'+(bold?'<w:b/>':'')+'<w:color w:val="'+color+'"/><w:sz w:val="'+size+'"/></w:rPr><w:t xml:space="preserve">'+safe+'</w:t></w:r></w:p>';
}
export async function makeWord(e){
  const zip=new JSZip();
  zip.file('[Content_Types].xml','<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
  zip.file('_rels/.rels','<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
  let body='';
  for(const n of [1,2]){
    if(n===2)body+='<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
    body+=paragraph('IELTS ACADEMIC  /  WRITING',20,'08766A',true)+paragraph(e.testTitle,34,'18284A',true);
    body+=paragraph([e.userName,e.createdAt?.toDate?.().toLocaleString('uz-UZ'),e.status==='blocked'?'Bloklangan':''].filter(Boolean).join('  ·  '),21,'52627C');
    body+=paragraph('Task '+n+'  ·  '+(e['wc'+n]||0)+' so‘z',27,'394BA8',true);
    for(const line of (e['task'+n]||'Javob yozilmagan').split(/\r?\n/))body+=paragraph(line);
    if(e['feedback'+n]){
      body+=paragraph('Ustoz fikri',24,'08766A',true);
      for(const line of e['feedback'+n].split(/\r?\n/))body+=paragraph(line);
    }
  }
  zip.file('word/document.xml','<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'+body+'<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1100" w:bottom="1100" w:left="1250" w:right="1250"/></w:sectPr></w:body></w:document>');
  return zip.generateAsync({type:'blob',mimeType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});
}
export async function downloadWord(entry){
  const link=document.createElement('a');
  link.href=URL.createObjectURL(await makeWord(entry));
  link.download=[entry.userName,entry.testTitle,'Writing'].join(' - ').replace(/[/\\:*?"<>|]/g,'_')+'.docx';
  link.click();setTimeout(()=>URL.revokeObjectURL(link.href),60000);
}
