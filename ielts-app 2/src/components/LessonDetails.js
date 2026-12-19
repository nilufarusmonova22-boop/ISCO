import React,{useState} from 'react';
import {doc,updateDoc,deleteDoc,arrayUnion,arrayRemove,collection} from 'firebase/firestore';
import {getStorage,ref,getBlob,deleteObject,uploadBytes} from 'firebase/storage';
import {db} from '../firebase';

async function erase(path){
  try{await deleteObject(ref(getStorage(),path));}
  catch(e){if(e.code!=='storage/object-not-found')throw e;}
}
export default function LessonDetails({item,teacher,close}){
  const [notes,edit]=useState(item.notes||''),[busy,lock]=useState(false),[msg,say]=useState('');
  const record=doc(db,'lessonArchive',item.id);
  const files=item.files||[];
  const path=f=>'materials/'+item.id+'/'+f.id;
  async function run(action){
    lock(true);say('');
    try{await action();}
    catch{say('Amal bajarilmadi. Internet va Firebase ruxsatlarini tekshiring.');}
    finally{lock(false);}
  }
  async function attach(file){
    if(!file)return;
    if(file.size>25*1024*1024||!file.size||!/[.](pdf|docx|txt|pptx|xlsx|png|jpe?g)$/i.test(file.name)){
      say('25 MB gacha PDF, DOCX, TXT, PPTX, XLSX, PNG yoki JPG tanlang.');return;
    }
    const f={id:doc(collection(db,'lessonArchive')).id,name:file.name};
    await run(async()=>{
      await uploadBytes(ref(getStorage(),path(f)),file);
      try{await updateDoc(record,{files:arrayUnion(f)});}
      catch(e){await erase(path(f));throw e;}
      say('Fayl biriktirildi.');
    });
  }
  async function download(f){
    const data=await getBlob(ref(getStorage(),path(f)));
    const link=document.createElement('a');
    link.href=URL.createObjectURL(data);link.download=f.name;link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),60000);
  }
  return <fieldset disabled={busy} style={{border:0,minWidth:0,padding:'18px 0'}}>
    <h3>{item.title} · Dars materiallari</h3>
    {teacher?<><textarea aria-label="Dars izohlari" maxLength={20000} value={notes} onChange={e=>edit(e.target.value)} placeholder="Muhim fikrlar, misollar va uyga vazifa…" style={{width:'100%',minHeight:110,background:'#101526',color:'white',padding:12,margin:'12px 0',borderRadius:8}}/>
    <div className="tools"><button onClick={()=>run(async()=>{await updateDoc(record,{notes});say('Izoh saqlandi.');})}>Izohni saqlash</button>
    <label>Fayl biriktirish · 25 MB gacha <input style={{maxWidth:'100%'}} type="file" accept=".pdf,.docx,.txt,.pptx,.xlsx,.png,.jpg,.jpeg" onChange={e=>{attach(e.target.files[0]);e.target.value='';}}/></label></div></>:<p style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{item.notes||'Izoh yo‘q'}</p>}
    {files.map(f=><div className="tools" key={f.id} style={{marginTop:10}}><button style={{overflowWrap:'anywhere'}} onClick={()=>run(()=>download(f))}>↓ {f.name}</button>
      {teacher&&<button onClick={()=>{if(window.confirm(f.name+' o‘chirilsinmi?'))run(async()=>{await erase(path(f));await updateDoc(record,{files:arrayRemove(f)});});}}>Faylni o‘chirish</button>}</div>)}
    <p role="status">{busy?'Bajarilmoqda…':msg}</p>
    {teacher&&<div className="tools"><button className="end" onClick={()=>{
      if(window.confirm('“'+item.title+'” videosi, izohi va barcha biriktirilgan fayllari butunlay o‘chiriladi. Davom etasizmi?'))run(async()=>{
        for(const f of files)await erase(path(f));
        await erase('lessons/'+item.id);await deleteDoc(record);close();
      });
    }}>Darsni o‘chirish</button></div>}
  </fieldset>;
}
