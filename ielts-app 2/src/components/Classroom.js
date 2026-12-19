import Archive,{useRecording} from './Archive';
import React,{useEffect,useRef,useState} from 'react';
import {collection,doc,onSnapshot,setDoc,deleteDoc,serverTimestamp,updateDoc} from 'firebase/firestore';
import {db} from '../firebase';
import {ResultModal} from './TestPage';
import './Classroom.css';

export function Results(){
  const [kind,choose]=useState('listening');
  const [rows,setRows]=useState(null), [search,find]=useState(''), [selected,open]=useState(null);
  const [titles,setTitles]=useState({}), [error,fail]=useState('');
  useEffect(()=>{
    setRows(null); fail(''); setTitles({}); open(null);
    const stop=onSnapshot(collection(db,kind+'_results'),s=>setRows(s.docs.map(d=>({...d.data(),id:d.id})).sort((a,b)=>(b.updatedAt?.seconds||0)-(a.updatedAt?.seconds||0))),()=>fail("Natijalarni ochib bo‘lmadi. Firestore ruxsatlarini tekshiring."));
    const names=onSnapshot(collection(db,kind+'_tests'),s=>setTitles(Object.fromEntries(s.docs.map(d=>[d.id,d.data().title]))),()=>{});
    return ()=>{stop();names();};
  },[kind]);
  const title=r=>r.testTitle||titles[r.testId]||r.testId;
  const filtered=rows?.filter(r=>(r.userName+' '+title(r)).toLowerCase().includes(search.trim().toLowerCase()));
  const result=rows?.find(r=>r.id===selected);
  return <section className="classroom"><small>TEACHER</small><h1>O‘quvchilar natijalari</h1>
    <div className="tools">{['listening','reading'].map(k=><button key={k} aria-pressed={kind===k} onClick={()=>choose(k)}>{k==='reading'?'Reading':'Listening'}</button>)}
    <input aria-label="Qidirish" placeholder="Ism yoki test nomi" value={search} onChange={e=>find(e.target.value)}/></div>
    <p>Har bir test bo‘yicha oxirgi urinish. Javoblarni ko‘rish uchun natijani bosing.</p>
    {error||(!rows?'Yuklanmoqda…':!filtered.length?'Natija topilmadi':filtered.map(r=><button className="resultRow" key={r.id} onClick={()=>open(r.id)}>
      <span><b>{r.userName||'O‘quvchi'}</b><br/>{title(r)}<br/><small>{r.updatedAt?.toDate?.().toLocaleString('uz-UZ')} · {r.answers?.length?r.answers.length+' ta savol':'Faqat ball'}</small></span>
      <strong>{r.score} ›</strong></button>))}
    {result&&<ResultModal result={result} test={{title:result.userName+' · '+title(result)}} color="#00d4aa" icon="" label={kind} onClose={()=>open(null)}/>}
  </section>;
}

const rooms=collection(db,'liveClasses');
function peer(){
  return new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]});
}
async function describe(pc,description){
  await pc.setLocalDescription(description);
  if(pc.iceGatheringState!=='complete') await new Promise(resolve=>{
    const done=()=>{clearTimeout(timer);pc.onicegatheringstatechange=null;resolve();};
    const timer=setTimeout(done,4500);
    pc.onicegatheringstatechange=()=>{if(pc.iceGatheringState==='complete') done();};
  });
  return pc.localDescription.sdp;
}
export default function Classroom({teacher,user,visible}){
  const recording=useRecording();
  const [title,nameLesson]=useState(''),[save,enable]=useState(true);
  const video=useRef(null), current=useRef(null);
  const [status,say]=useState(''), [active,setActive]=useState(false), [available,list]=useState([]), [count,show]=useState(0);
  function stop(message=''){
    const s=current.current;
    current.current=null;
    if(s){
      clearInterval(s.timer); clearTimeout(s.timeout); s.unsub?.();
      if(s.recorder?.state==='recording')s.recorder.stop();
      s.stream?.getTracks().forEach(t=>t.stop());
      s.peers.forEach(pc=>pc.close());
      if(s.ref) deleteDoc(s.ref).catch(()=>{});
    }
    if(video.current) video.current.srcObject=null;
    setActive(false);show(0);say(message);
  }
  useEffect(()=>{
    const leave=()=>stop();
    window.addEventListener('pagehide',leave);
    return ()=>{window.removeEventListener('pagehide',leave);leave();};
  },[]);
  useEffect(()=>{
    if(teacher||!visible)return;
    let entries=[];
    const refresh=()=>{
      const live=entries.filter(r=>Date.now()-r.pulse?.toMillis()<90000);
      list(live);
      if(current.current&&!live.some(r=>r.id===current.current.room))stop('Dars tugadi.');
    };
    const unsub=onSnapshot(rooms,s=>{entries=s.docs.map(d=>({...d.data(),id:d.id}));refresh();},()=>stop('Darslar ochilmadi. Firestore ruxsatlarini tekshiring.'));
    const timer=setInterval(refresh,10000);
    return ()=>{clearInterval(timer);unsub();stop();};
  },[teacher,visible]);
  async function start(room){
    const s={peers:new Map(),room:room?.id};
    current.current=s;setActive(true);
    const alive=()=>current.current===s;
    const fail=()=>{if(alive())stop('Ulanib bo‘lmadi. Internet va Firestore ruxsatlarini tekshirib, qayta urining.');};
    try{
      if(teacher){
        if(!navigator.mediaDevices?.getDisplayMedia)return stop('Kompyuterda HTTPS orqali oching.');
        say('Ulashiladigan oynani tanlang.');
        const stream=await navigator.mediaDevices.getDisplayMedia({video:{frameRate:{ideal:15}},audio:true});
        if(!alive()){stream.getTracks().forEach(t=>t.stop());return;}
        s.stream=stream;video.current.srcObject=stream;
        stream.getVideoTracks()[0].onended=()=>{if(alive())stop();};
        s.ref=doc(rooms);
        await setDoc(s.ref,{host:user.uid,pulse:serverTimestamp(),recording:false});
        if(alive()&&save&&recording.begin(s,title))await updateDoc(s.ref,{recording:true});
        if(!alive())return;
        say('Ekran ulashilmoqda');
        s.timer=setInterval(()=>updateDoc(s.ref,{pulse:serverTimestamp()}).catch(fail),25000);
        const recount=()=>show([...s.peers.values()].filter(p=>p.connectionState==='connected').length);
        s.unsub=onSnapshot(collection(s.ref,'viewers'),snap=>snap.docChanges().forEach(async change=>{
          const d=change.doc,key=d.id;
          if(change.type==='removed'){s.peers.get(key)?.close();s.peers.delete(key);recount();return;}
          if(change.type!=='added'||!alive())return;
          const pc=peer();s.peers.set(key,pc);
          pc.onconnectionstatechange=()=>{if(alive()){if(pc.connectionState==='failed')pc.close();recount();}};
          try{
            await pc.setRemoteDescription({type:'offer',sdp:d.data().offer});
            stream.getTracks().forEach(t=>pc.addTrack(t,stream));
            const answer=await describe(pc,await pc.createAnswer());
            if(alive()&&s.peers.get(key)===pc)await updateDoc(d.ref,{answer});
          }catch{pc.close();if(alive())recount();}
        }),fail);
      }else{
        say('Darsga ulanmoqda…');
        const pc=peer();s.peers.set('teacher',pc);
        const stream=new MediaStream();video.current.srcObject=stream;
        pc.ontrack=e=>{if(alive())stream.addTrack(e.track);};
        pc.onconnectionstatechange=()=>{
          if(!alive())return;
          if(pc.connectionState==='connected'){clearTimeout(s.timeout);say('Jonli dars · Ovoz uchun video boshqaruvidan foydalaning.');}
          if(pc.connectionState==='failed')fail();
          if(pc.connectionState==='disconnected')say('Aloqa uzildi. Qayta ulaning.');
        };
        pc.addTransceiver('video',{direction:'recvonly'});pc.addTransceiver('audio',{direction:'recvonly'});
        const offer=await describe(pc,await pc.createOffer());
        if(!alive())return;
        s.ref=doc(collection(rooms,room.id,'viewers'));
        s.timeout=setTimeout(fail,30000);
        await setDoc(s.ref,{uid:user.uid,offer});
        if(!alive())return;
        s.unsub=onSnapshot(s.ref,d=>{
          if(alive()&&d.data()?.answer&&!pc.remoteDescription)pc.setRemoteDescription({type:'answer',sdp:d.data().answer}).catch(fail);
        },fail);
      }
    }catch(e){if(alive()&&e.name==='NotAllowedError')stop('Ekran ulashish bekor qilindi yoki ruxsat berilmadi.');else fail();}
  }
  useEffect(()=>{if(teacher&&video.current&&current.current?.stream)video.current.srcObject=current.current.stream;},[teacher,visible]);
  if(!visible&&teacher&&active)return <div className="classroom" style={{padding:8}}><div className="tools">Ekran ulashilmoqda {recording.progress} <button className="end" onClick={()=>stop()}>To‘xtatish</button><video hidden ref={video} autoPlay muted/></div></div>;
  return <section className="classroom" hidden={!visible}>
    <small>LIVE CLASS</small><h1>Jonli dars</h1>
    <p>{teacher?'Faqat kerakli oynani tanlang. Darsga kirgan o‘quvchilar uni ko‘radi.':'O‘qituvchi ekranini tomosha qiling. Kamera va mikrofon kerak emas.'}</p>
    {teacher&&!active&&<div className="tools" style={{marginBottom:16}}>
      <input placeholder="Dars nomi" aria-label="Dars nomi" maxLength={100} value={title} onChange={e=>nameLesson(e.target.value)}/>
      <label><input type="checkbox" checked={save} onChange={e=>enable(e.target.checked)}/> Darsni arxivga saqlash</label>
    </div>}
    {teacher&&save&&<p>Yozuvni barcha akkauntga kirgan foydalanuvchilar ko‘ra oladi. Mikrofon yozilmaydi. Yuklash tugaguncha sahifani yopmang.</p>}
    {teacher&&<><p role="status">{recording.progress}</p>{recording.actions}</>}
    {!teacher&&active&&available.find(r=>r.id===current.current?.room)?.recording&&<p>🔴 Dars yozilmoqda</p>}
    <div className="tools">{active?<button className="end" onClick={()=>stop()}>{teacher?'Ulashishni to‘xtatish':'Chiqish'}</button>:teacher?<button disabled={recording.busy} onClick={()=>start()}>Ekranni ulashish</button>:available.length?available.map((r,i)=><button key={r.id} onClick={()=>start(r)}>{r.recording?'🔴 Yozilmoqda · ':''}Darsga kirish {available.length>1?i+1:''}</button>):'O‘qituvchi darsni boshlashini kuting…'}
    {teacher&&active&&<span>{count} ta ulanish</span>}</div>
    <p role="status">{status}</p>
    <video hidden={!active} ref={video} autoPlay playsInline muted controls={!teacher} style={{width:'100%',maxHeight:'68vh',background:'#05070e',borderRadius:14}}/>
    {visible&&!active&&<Archive teacher={teacher}/>}
  </section>;
}
