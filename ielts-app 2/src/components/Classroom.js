import Archive,{useRecording} from './Archive';
import React,{useCallback,useEffect,useRef,useState} from 'react';
import {collection,doc,getDoc,onSnapshot,setDoc,deleteDoc,serverTimestamp,updateDoc} from 'firebase/firestore';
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
function stopMedia(s){
  if(s.recorder?.state==='recording')s.recorder.stop();
  const tracks=new Set([s.stream,s.screen,s.mic,s.mix?.stream].flatMap(stream=>stream?.getTracks()||[]));
  tracks.forEach(track=>{track.onended=null;track.stop();});
  s.audio?.close().catch(()=>{});
}
// Give WebRTC and the archive the same single audio track. Never play the mic locally.
async function lessonStream(s){
  const sounds=[...s.screen.getAudioTracks(),...(s.mic?.getAudioTracks()||[])];
  const video=s.screen.getVideoTracks()[0];
  if(sounds.length<=1)return new MediaStream([video,...sounds]);
  const Context=window.AudioContext||window.webkitAudioContext;
  s.audio=new Context();
  s.mix=s.audio.createMediaStreamDestination();
  s.sources=sounds.map(track=>{
    const src=s.audio.createMediaStreamSource(new MediaStream([track]));
    src.connect(s.mix);return src;
  });
  if(s.audio.state!=='running')await s.audio.resume();
  return new MediaStream([video,...s.mix.stream.getAudioTracks()]);
}
function cleanName(value){
  if(typeof value!=='string')return '';
  return value.split('@')[0].replace(/\s+/g,' ').trim().slice(0,80);
}
function connectedNames(peers){
  const names=new Map();
  for(const pc of peers.values()){
    if(pc.connectionState!=='connected')continue;
    const label=pc.profileName||pc.sentName;
    if(label||!names.has(pc.studentId))names.set(pc.studentId,label||'O‘quvchi · '+pc.studentId.slice(-4));
  }
  return Array.from(names,([uid,name])=>({uid,name})).sort((a,b)=>a.name.localeCompare(b.name,'uz'));
}
function Roster({people}){
  return <aside className="liveRoster" aria-label="Darsdagi o‘quvchilar">
    <h2>Darsdagi o‘quvchilar</h2>
    <div aria-live="polite">{people.length?<ul>{people.map(person=>
      <li key={person.uid}><span aria-hidden="true">{person.name[0].toUpperCase()}</span>{person.name}</li>)}</ul>:
      <p>Hali hech kim ulanmadi.</p>}</div>
  </aside>;
}
function watchViewers(s,alive,show,fail){
  const refresh=()=>{if(alive())show(connectedNames(s.peers));};
  s.unsub=onSnapshot(collection(s.ref,'viewers'),snap=>snap.docChanges().forEach(async change=>{
    if(!alive())return;
    const d=change.doc,key=d.id;
    if(change.type==='removed'){
      s.peers.get(key)?.close();s.peers.delete(key);refresh();return;
    }
    if(change.type!=='added')return;
    const {uid,offer}=d.data();
    if(typeof uid!=='string'||!uid||uid.includes('/'))return;
    const pc=peer();s.peers.set(key,pc);pc.studentId=uid;
    const valid=()=>alive()&&s.peers.get(key)===pc;
    const remove=()=>{if(valid()){s.peers.delete(key);pc.close();refresh();}};
    pc.onconnectionstatechange=()=>{
      if(!valid())return;
      if(['failed','closed'].includes(pc.connectionState))remove();
      else refresh();
    };
    // The viewer document remains {uid, offer} under the existing Firestore rules.
    pc.ondatachannel=({channel})=>{
      if(channel.label!=='isco-name'){channel.close();return;}
      channel.onmessage=({data})=>{
        if(!valid()||typeof data!=='string')return;
        pc.sentName=cleanName(data);refresh();channel.close();
      };
    };
    getDoc(doc(db,'users',uid)).then(profile=>{
      if(valid()){pc.profileName=cleanName(profile.data()?.name);refresh();}
    }).catch(()=>{});
    try{
      await pc.setRemoteDescription({type:'offer',sdp:offer});
      if(!valid())return;
      s.stream.getTracks().forEach(t=>pc.addTrack(t,s.stream));
      const answer=await describe(pc,await pc.createAnswer());
      if(valid())await updateDoc(d.ref,{answer});
    }catch{remove();}
  }),fail);
}
function inProgress(entries,now){
  return entries.filter(r=>r.stamp>0&&now-r.stamp<90000&&now-r.stamp>=-10000)
    .sort((a,b)=>b.stamp-a.stamp);
}

export default function Classroom({teacher,user,studentName,visible}){
  const recording=useRecording();
  const [title,nameLesson]=useState(''),[save,enable]=useState(true),[useMic,requestMic]=useState(true);
  const [micState,setMic]=useState('off'),[quiet,setQuiet]=useState(true);
  const video=useRef(null),current=useRef(null),attempt=useRef(null);
  const [status,say]=useState(''),[active,setActive]=useState(false),[available,list]=useState([]),[people,show]=useState([]);
  const stop=useCallback((message='')=>{
    const s=current.current;
    current.current=null;
    if(s){
      clearInterval(s.timer);clearTimeout(s.timeout);s.unsub?.();
      stopMedia(s);
      s.peers.forEach(pc=>pc.close());s.peers.clear();
      if(s.ref)deleteDoc(s.ref).catch(()=>{});
    }
    if(video.current)video.current.srcObject=null;
    setActive(false);setMic('off');setQuiet(true);show([]);say(message);
  },[]);
  useEffect(()=>{
    const leave=()=>stop();
    window.addEventListener('pagehide',leave);
    return ()=>{window.removeEventListener('pagehide',leave);leave();};
  },[stop]);

  useEffect(()=>{
    if(teacher||!visible)return;
    let entries=[],closed=false,base=Date.now()-performance.now();
    const refresh=()=>{
      if(closed)return;
      const live=inProgress(entries,base+performance.now());
      list(live);
      if(current.current&&!live.some(r=>r.id===current.current.room))stop('Dars tugadi.');
    };
    // Student PCs may have an incorrect system clock. Use the host's clock, then
    // resync from Firestore's server timestamps as new heartbeats arrive.
    const abort=new AbortController();
    fetch('/index.html',{method:'HEAD',cache:'no-store',signal:abort.signal}).then(res=>{
      const time=Date.parse(res.headers.get('Date'));
      if(!closed&&res.ok&&Number.isFinite(time)){base=time-performance.now();refresh();}
    }).catch(()=>{});
    const unsub=onSnapshot(rooms,{includeMetadataChanges:true},snap=>{
      if(closed||snap.metadata.fromCache)return;
      const next=snap.docs.map(d=>({id:d.id,recording:d.data().recording,stamp:d.data().pulse?.toMillis()||0}));
      const heartbeats=next.filter(r=>entries.some(old=>old.id===r.id&&r.stamp>old.stamp));
      if(heartbeats.length)base=Math.max(...heartbeats.map(r=>r.stamp))-performance.now();
      entries=next;refresh();
    },()=>{entries=[];list([]);stop('Darslar ochilmadi. Internet va Firebase ruxsatlarini tekshiring.');});
    const timer=setInterval(refresh,10000);
    return ()=>{closed=true;abort.abort();clearInterval(timer);unsub();attempt.current=null;list([]);stop();};
  },[teacher,visible,stop]);

  async function share(){
    if(current.current||recording.busy)return;
    if(!navigator.mediaDevices?.getDisplayMedia)return say('Ekranni ulashish uchun saytni kompyuterda HTTPS orqali oching.');
    const s={peers:new Map()};
    current.current=s;setActive(true);say('Ulashiladigan oynani tanlang.');
    const alive=()=>current.current===s;
    const fail=()=>{if(alive())stop('Dars ochilmadi. Internet va Firebase ruxsatlarini tekshiring.');};
    let step='screen';
    try{
      s.screen=await navigator.mediaDevices.getDisplayMedia({video:{frameRate:{ideal:15}},audio:true});
      if(!alive()){stopMedia(s);return;}
      s.screen.getVideoTracks()[0].onended=()=>{if(alive())stop();};
      if(useMic){
        step='mic';say('Mikrofondan foydalanishga ruxsat bering.');
        s.mic=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true},video:false});
        if(!alive()){stopMedia(s);return;}
        const track=s.mic.getAudioTracks()[0];
        track.onended=()=>{if(alive()){setMic('lost');say('Mikrofon uzildi. Ovozni tiklash uchun darsni qayta boshlang.');}};
        setMic('on');
      }
      step='mix';
      s.stream=await lessonStream(s);
      if(!alive()){stopMedia(s);return;}
      if(video.current)video.current.srcObject=s.stream;
      step='room';s.ref=doc(rooms);
      await setDoc(s.ref,{host:user.uid,pulse:serverTimestamp(),recording:false});
      if(!alive())return;
      if(save&&recording.begin(s,title))await updateDoc(s.ref,{recording:true});
      if(!alive())return;
      say('Ekran ulashilmoqda.');
      s.timer=setInterval(()=>updateDoc(s.ref,{pulse:serverTimestamp()}).catch(fail),25000);
      watchViewers(s,alive,show,fail);
    }catch{
      if(!alive())return;
      if(step==='screen')stop('Ekran tanlanmadi yoki ulashishga ruxsat berilmadi.');
      else if(step==='mic')stop('Mikrofon ochilmadi. Brauzerda ruxsat bering yoki mikrofon belgisini olib, qayta boshlang.');
      else if(step==='mix')stop('Ovozlarni qo‘shib bo‘lmadi. Ekran ovozini ulashmasdan, mikrofon bilan qayta boshlang.');
      else fail();
    }
  }
  function toggleMic(){
    const track=current.current?.mic?.getAudioTracks()[0];
    if(!track||track.readyState==='ended')return;
    track.enabled=!track.enabled;setMic(track.enabled?'on':'muted');
  }

  const join=useCallback(async room=>{
    if(teacher||!visible||current.current)return;
    attempt.current=room.id;
    const s={peers:new Map(),room:room.id};
    current.current=s;setActive(true);say('Darsga ulanmoqda…');
    const alive=()=>current.current===s;
    const fail=()=>{if(alive())stop('Ulanish uzildi. Internetni tekshirib, qayta ulaning.');};
    try{
      const pc=peer();s.peers.set('teacher',pc);
      const channel=pc.createDataChannel('isco-name');
      channel.onopen=()=>{if(alive()&&channel.readyState==='open')channel.send(cleanName(studentName)||cleanName(user.displayName)||cleanName(user.email));};
      s.stream=new MediaStream();
      video.current.muted=true;video.current.srcObject=s.stream;
      pc.ontrack=e=>{if(alive())s.stream.addTrack(e.track);};
      pc.onconnectionstatechange=()=>{
        if(!alive())return;
        clearTimeout(s.timeout);
        if(pc.connectionState==='connected'){say('');video.current?.play().catch(()=>{});}
        else if(pc.connectionState==='failed'||pc.connectionState==='closed')fail();
        else{
          if(pc.connectionState==='disconnected')say('Aloqa tiklanmoqda…');
          s.timeout=setTimeout(fail,pc.connectionState==='disconnected'?13000:30000);
        }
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
    }catch{fail();}
  },[teacher,visible,studentName,user,stop]);
  useEffect(()=>{
    const room=available[0];
    if(!teacher&&visible&&room&&!current.current&&attempt.current!==room.id)join(room);
  },[teacher,visible,available,join]);
  useEffect(()=>{
    if(teacher&&video.current&&current.current?.stream)video.current.srcObject=current.current.stream;
  },[teacher,visible,active]);

  const micButton=(micState==='on'||micState==='muted')&&<button aria-pressed={micState==='on'} onClick={toggleMic}>
    {micState==='on'?'Mikrofonni o‘chirish':'Mikrofonni yoqish'}</button>;
  if(!visible&&teacher&&active)return <div className="classroom" style={{padding:8}}><div className="tools">
    {status} {recording.progress} {micButton}<button className="end" onClick={()=>stop()}>To‘xtatish</button>
    <video hidden ref={video} autoPlay muted playsInline/></div></div>;
  return <section className="classroom" hidden={!visible}>
    <small>LIVE CLASS</small><h1>Jonli dars</h1>
    {teacher&&!active&&<>
      <p>Ulashmoqchi bo‘lgan oynani tanlang. Mikrofon yoqilsa, ovozingiz darsda va uning yozuvida eshitiladi.</p>
      <div className="tools" style={{marginBottom:16}}>
        <input placeholder="Dars nomi" aria-label="Dars nomi" maxLength={100} value={title} onChange={e=>nameLesson(e.target.value)}/>
        <label><input type="checkbox" checked={useMic} onChange={e=>requestMic(e.target.checked)}/> Mikrofon</label>
        <label><input type="checkbox" checked={save} onChange={e=>enable(e.target.checked)}/> Arxivga saqlash</label>
      </div>
      {save&&<p>Yozuvni saytga kirgan barcha foydalanuvchilar ko‘ra oladi. Yuklash tugaguncha sahifani yopmang.</p>}
    </>}
    {teacher&&<><p role="status">{recording.progress}</p>{recording.actions}</>}
    {!teacher&&active&&available.find(r=>r.id===current.current?.room)?.recording&&<p>🔴 Dars yozilmoqda</p>}
    <div className="tools">
      {active?<>{micButton}
        {!teacher&&quiet&&<button onClick={()=>{
          const player=video.current;player.muted=false;player.volume=1;
          player.play().catch(()=>say('Ovoz uchun videodagi ijro tugmasini bosing.'));
        }}>Ovozni yoqish</button>}
        <button className="end" onClick={()=>stop()}>{teacher?'Ulashishni to‘xtatish':'Darsdan chiqish'}</button></>:
        teacher?<button disabled={recording.busy} onClick={share}>Ekranni ulashish</button>:
        available.length?available.map((r,i)=><button key={r.id} onClick={()=>join(r)}>Qayta ulanish {available.length>1?i+1:''}</button>):
        'Ustoz darsni boshlaganda ekrani shu yerda ochiladi.'}
    </div>
    <p role="status">{status}</p>
    <div className={teacher&&active?'liveStage':''}>
      <video hidden={!active} ref={video} autoPlay playsInline muted={teacher||quiet} controls={!teacher}
        onVolumeChange={e=>{if(!teacher)setQuiet(e.currentTarget.muted||!e.currentTarget.volume);}}
        style={{width:'100%',maxHeight:'68vh',background:'#05070e',borderRadius:14,objectFit:'contain',marginTop:12}}/>
      {teacher&&active&&<Roster people={people}/>}
    </div>
    {visible&&!active&&<Archive teacher={teacher}/>}
  </section>;
}
