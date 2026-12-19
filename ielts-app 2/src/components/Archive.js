import LessonDetails from './LessonDetails';
import React,{useState,useEffect,useRef} from 'react';
import {collection,doc,setDoc,onSnapshot,serverTimestamp} from 'firebase/firestore';
import {getStorage,ref,uploadBytesResumable,getBlob} from 'firebase/storage';
import {db} from '../firebase';

export function capture(stream,finish){
  const mimeType=['video/webm;codecs=vp8,opus','video/webm','video/mp4'].find(t=>MediaRecorder.isTypeSupported(t));
  const recorder=new MediaRecorder(stream,{...(mimeType?{mimeType}:{}),videoBitsPerSecond:1400000});
  const chunks=[];
  let failed=false;
  recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
  recorder.onerror=()=>{failed=true;};
  recorder.onstop=()=>finish(new Blob(chunks,{type:recorder.mimeType.split(';')[0]}),failed);
  recorder.start(5000);
  return recorder;
}

export function useRecording(){
  const [progress,set]=useState(''), [pending,keep]=useState(null);
  const [busy,lock]=useState(false);
  useEffect(()=>{
    if(!busy&&!pending)return;
    const warn=e=>{e.preventDefault();e.returnValue='';};
    window.addEventListener('beforeunload',warn);
    return ()=>window.removeEventListener('beforeunload',warn);
  },[busy,pending]);
  async function upload(item){
    lock(true);set('Arxivga yuklanmoqda…');
    try{
      const file=ref(getStorage(),'lessons/'+item.id);
      const task=uploadBytesResumable(file,item.blob,{contentType:item.blob.type});
      task.on('state_changed',s=>set('Arxivga yuklanmoqda · '+Math.round(100*s.bytesTransferred/s.totalBytes)+'%'),()=>{});
      await task;
      await setDoc(doc(db,'lessonArchive',item.id),{title:item.title,createdAt:serverTimestamp(),duration:item.duration});
      keep(null);set('Dars arxivga saqlandi.');
    }catch{set('Yuklanmadi. Internet va Firebase ruxsatlarini tekshiring. Sahifani yopishdan oldin nusxa oling.');}
    finally{lock(false);}
  }
  function begin(s,title){
    const started=Date.now();
    try{
      s.recorder=capture(s.stream,(blob,failed)=>{
        if(!blob.size){lock(false);set('Yozuv bo‘sh. Arxivga saqlanmadi.');return;}
        const item={id:s.ref.id,blob,title:title.trim()||'Jonli dars',duration:Math.round((Date.now()-started)/1000)};
        keep(item);
        if(failed){lock(false);set('Yozuv uzildi. Mavjud qismini yuklab oling.');}
        else upload(item);
      });
      lock(true);set('🔴 Yozilmoqda · '+(s.stream.getAudioTracks().length?'ekran va ulashilgan ovoz':'faqat ekran'));
      return true;
    }catch{set('Brauzer yozuvni boshlay olmadi. Dars yozilmayapti.');return false;}
  }
  function download(){
    const a=document.createElement('a');
    a.href=URL.createObjectURL(pending.blob);
    a.download='lesson.'+(pending.blob.type==='video/mp4'?'mp4':'webm');
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
  }
  return {begin,busy:busy||!!pending,progress,actions:pending&&!busy&&<div className="tools">
    <button onClick={()=>upload(pending)}>Qayta yuklash</button><button onClick={download}>Nusxa olish</button>
    <button onClick={()=>{if(window.confirm('Saqlanmagan yozuvdan voz kechasizmi?')){keep(null);set('');}}}>Bekor qilish</button>
  </div>};
}

export default function Archive({teacher}){
  const [selected,select]=useState('');
  function close(){request.current++;select('');play('');say('');}
  const [items,list]=useState(null), [message,say]=useState(''), [url,play]=useState('');
  const request=useRef(0);
  useEffect(()=>onSnapshot(collection(db,'lessonArchive'),snap=>list(snap.docs.map(d=>({...d.data(),id:d.id})).sort((a,b)=>(b.createdAt?.seconds||0)-(a.createdAt?.seconds||0))),()=>say('Arxivga kirish ruxsatini tekshiring.')),[]);
  useEffect(()=>()=>{request.current++;},[]);
  useEffect(()=>()=>{if(url)URL.revokeObjectURL(url);},[url]);
  const lesson=items?.find(i=>i.id===selected);
  async function watch(item){
    const id=++request.current;
    play('');say('Video yuklanmoqda…');
    try{
      const blob=await getBlob(ref(getStorage(),'lessons/'+item.id));
      if(id===request.current){play(URL.createObjectURL(blob));say(item.title);}
    }catch{if(id===request.current)say('Video ochilmadi. Storage va CORS sozlamalarini tekshiring.');}
  }
  return <div style={{marginTop:32}}><h2>Darslar arxivi</h2>
    <p role="status">{message||(!items?'Yuklanmoqda…':items.length?'Darsni tanlang':'Hozircha yozuv yo‘q.')}</p>
    {lesson&&<div className="tools"><button onClick={()=>watch(lesson)}>▶ Videoni ko‘rish</button><button onClick={close}>Yopish</button></div>}
    {lesson&&url&&<video src={url} controls playsInline style={{width:'100%',maxHeight:'65vh'}} onError={()=>say('Bu brauzer video formatini ocholmadi.')}/>}
    {lesson&&<LessonDetails key={selected} item={lesson} teacher={teacher} close={close}/>}
    {!lesson&&items?.map(i=><button className="resultRow" key={i.id} onClick={()=>{close();select(i.id);}}><span>Batafsil › {i.title}<br/><small>{i.createdAt?.toDate?.().toLocaleString('uz-UZ')}</small></span><strong>{Math.floor(i.duration/60)}:{String(i.duration%60).padStart(2,'0')}</strong></button>)}
  </div>;
}
