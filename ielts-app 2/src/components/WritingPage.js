import React, { useState, useEffect, useRef } from 'react';
import { db } from '../firebase';
import { collection, updateDoc, setDoc, getDoc, deleteDoc, doc, onSnapshot, query, where, serverTimestamp, writeBatch } from 'firebase/firestore';

const COLOR = '#6c63ff';
const MAX_VIOLATIONS = 2;
const MAX_PDF = 650 * 1024;
const MIN_WORDS = { 1: 150, 2: 250 };

const countWords = (t) => (t || '').trim().split(/\s+/).filter(Boolean).length;
const fmt = (s) => String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
const fmtDate = (ts) => (ts && ts.toDate ? ts.toDate().toLocaleString('uz-UZ') : '');

export default function WritingPage({ user, userProfile, isAdmin }) {
  const [tests, setTests] = useState([]);
  const [mine, setMine] = useState({});
  const [active, setActive] = useState(null);
  const [viewEntry, setViewEntry] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [files, setFiles] = useState({ 1: null, 2: null });
  const [formKey, setFormKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'writing_tasks'), (snap) => {
      const arr = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      arr.sort((a, b) => ((b.createdAt && b.createdAt.seconds) || 0) - ((a.createdAt && a.createdAt.seconds) || 0));
      setTests(arr);
    }, () => {});
    return unsub;
  }, []);

  useEffect(() => {
    if (!user) return undefined;
    const q = query(collection(db, 'writing_entries'), where('userId', '==', user.uid));
    const unsub = onSnapshot(q, (snap) => {
      const m = {};
      snap.docs.forEach((d) => { const x = d.data(); m[x.testId] = { id: d.id, ...x }; });
      setMine(m);
    }, () => {});
    return unsub;
  }, [user]);

  const upload = async () => {
    if (!title.trim() || !files[1] || !files[2]) { setMsg("❌ Sarlavha va ikkala task rasmi kerak!"); return; }
    for (const n of [1, 2]) {
      const f = files[n];
      if (!['image/png', 'image/jpeg'].includes(f.type) && !(f.type === '' && /\.(png|jpe?g)$/i.test(f.name))) {
        setMsg('❌ Task ' + n + ': faqat PNG yoki JPEG!'); return;
      }
      if (f.size > MAX_PDF) { setMsg('❌ Task ' + n + ': rasm 650KB dan oshmasin!'); return; }
    }
    setBusy(true); setMsg('');
    try {
      const readImage = (f) => new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const mime = /\.png$/i.test(f.name) ? 'image/png' : 'image/jpeg';
          resolve(String(reader.result).replace(/^data:[^;]*;/, 'data:' + mime + ';'));
        };
        reader.onerror = () => reject(new Error("Rasmni o'qib bo'lmadi"));
        reader.readAsDataURL(f);
      });
      const images = await Promise.all([readImage(files[1]), readImage(files[2])]);
      const ref = doc(collection(db, 'writing_tasks'));
      const batch = writeBatch(db);
      batch.set(ref, { title: title.trim(), format: 'images', fileNames: [files[1].name, files[2].name], createdAt: serverTimestamp() });
      images.forEach((data, i) => batch.set(doc(db, 'writing_pdfs', ref.id + '_task' + (i + 1)), { data }));
      await batch.commit();
      setMsg('✅ Yuklandi!'); setTitle(''); setFiles({ 1: null, 2: null }); setFormKey((k) => k + 1);
      setTimeout(() => { setMsg(''); setShowForm(false); }, 1200);
    } catch (e) { setMsg('❌ ' + e.message); }
    setBusy(false);
  };

  const removeTest = async (id) => {
    if (!window.confirm("Writing testi o'chirilsinmi?")) return;
    await deleteDoc(doc(db, 'writing_tasks', id));
    await deleteDoc(doc(db, 'writing_pdfs', id));
    await Promise.all([1, 2].map((n) => deleteDoc(doc(db, 'writing_pdfs', id + '_task' + n))));
  };

  const start = (t) => {
    if (window.confirm("DIQQAT!\n\nBoshqa oynaga/tabga 2 marta o'tsangiz test BLOKLANADI va yozganingiz ustozga yuboriladi.\nTest faqat 1 marta topshiriladi.\n\nBoshlaymizmi?")) setActive(t);
  };

  if (active) {
    return <WritingExam test={active} user={user} userProfile={userProfile} onClose={() => setActive(null)} />;
  }

  return (
    <div style={{ maxWidth: 900, margin: '0 auto', padding: '24px 20px' }}>
      <div style={{ background: 'linear-gradient(135deg,#1a1030,#201840)', border: '1px solid ' + COLOR + '44', borderRadius: 18, padding: '22px 24px', marginBottom: 22, position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', top: -20, right: -10, fontSize: 90, opacity: 0.05 }}>✍️</div>
        <div style={{ fontFamily: 'Syne', fontSize: '0.75rem', color: COLOR, letterSpacing: 2, textTransform: 'uppercase', marginBottom: 6 }}>IELTS Academic</div>
        <h1 style={{ fontFamily: 'Syne', fontSize: '1.8rem', fontWeight: 800, marginBottom: 4 }}>✍️ <span style={{ color: COLOR }}>Writing</span> Tests</h1>
        <p style={{ color: 'var(--muted)', fontSize: '0.83rem' }}>Task 1 & Task 2 · Imtihon rejimi · Natija ustozga yuboriladi</p>
        {isAdmin && (
          <button onClick={() => setShowForm((s) => !s)} style={{ marginTop: 14, background: COLOR, border: 'none', borderRadius: 9, padding: '9px 20px', color: '#fff', fontFamily: 'Syne', fontWeight: 700, fontSize: '0.88rem', cursor: 'pointer' }}>
            {showForm ? '✕ Yopish' : '+ Writing yuklash'}
          </button>
        )}
      </div>

      {isAdmin && showForm && (
        <div style={{ background: 'var(--surface)', border: '1px solid ' + COLOR + '55', borderRadius: 14, padding: 22, marginBottom: 20 }}>
          <div style={{ marginBottom: 10 }}>
            <label style={{ fontSize: '0.76rem', color: 'var(--muted)', display: 'block', marginBottom: 5 }}>Sarlavha *</label>
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Writing Test 1"
              style={{ width: '100%', background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 8, padding: '9px 12px', color: 'var(--text)', fontSize: '0.88rem', outline: 'none' }} />
          </div>
          {[1, 2].map((n) => (
            <div key={n + '_' + formKey} style={{ marginBottom: 14 }}>
              <label style={{ fontSize: '0.76rem', color: 'var(--muted)', display: 'block', marginBottom: 5 }}>
                Task {n} rasmi * (PNG yoki JPEG, max 650KB)
                <input type="file" accept="image/png,image/jpeg,.png,.jpg,.jpeg"
                  onChange={(e) => setFiles((old) => ({ ...old, [n]: e.target.files[0] || null }))}
                  style={{ display: 'block', marginTop: 5, background: 'var(--surface2)', border: '1px solid ' + COLOR + '44', borderRadius: 8, padding: '8px 11px', color: 'var(--text)', fontSize: '0.83rem', width: '100%' }} />
              </label>
              {files[n] && <p style={{ fontSize: '0.73rem', color: 'var(--accent2)', marginTop: 4 }}>🖼 {files[n].name} — {(files[n].size / 1024).toFixed(0)}KB</p>}
            </div>
          ))}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button onClick={upload} disabled={busy} style={{ background: COLOR, border: 'none', borderRadius: 9, padding: '9px 22px', color: '#fff', fontFamily: 'Syne', fontWeight: 700, cursor: 'pointer', opacity: busy ? 0.6 : 1 }}>
              {busy ? 'Yuklanmoqda...' : '⬆️ Yuklash'}
            </button>
            {msg && <span style={{ fontSize: '0.83rem', color: msg.startsWith('✅') ? 'var(--green)' : 'var(--red)' }}>{msg}</span>}
          </div>
        </div>
      )}

      {tests.length === 0 && (
        <div style={{ textAlign: 'center', padding: 50, color: 'var(--muted)', background: 'var(--surface)', borderRadius: 14, border: '1px solid var(--border)' }}>
          <div style={{ fontSize: 40, marginBottom: 10 }}>📭</div>
          <div>Hali writing testi yuklanmagan</div>
        </div>
      )}

      <div style={{ display: 'grid', gap: 12 }}>
        {tests.map((t, i) => {
          const e = mine[t.id];
          const blocked = e && e.status === 'blocked';
          return (
            <div key={t.id} style={{ background: 'var(--surface)', border: '1px solid ' + (e ? (blocked ? '#ff5c7d55' : '#00e5a055') : 'var(--border)'), borderRadius: 14, padding: '18px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14 }}>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 5, flexWrap: 'wrap' }}>
                  <span style={{ background: COLOR + '22', border: '1px solid ' + COLOR + '55', borderRadius: 5, padding: '2px 7px', color: COLOR, fontSize: '0.7rem', fontFamily: 'Syne', fontWeight: 700 }}>Test {tests.length - i}</span>
                  <span style={{ fontSize: '0.7rem', color: 'var(--muted)' }}>{fmtDate(t.createdAt)}</span>
                  {e && <span style={{ background: blocked ? '#ff5c7d22' : '#00e5a022', border: '1px solid ' + (blocked ? '#ff5c7d55' : '#00e5a055'), borderRadius: 5, padding: '2px 7px', color: blocked ? '#ff5c7d' : '#00e5a0', fontSize: '0.7rem', fontFamily: 'Syne', fontWeight: 700 }}>{blocked ? '🚫 Bloklangan' : '✅ Yuborilgan'}</span>}
                </div>
                <div style={{ fontFamily: 'Syne', fontSize: '1rem', fontWeight: 700 }}>{t.title}</div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'flex-end' }}>
                {e ? (
                  <button onClick={() => setViewEntry(e)} style={{ background: 'var(--surface2)', border: '1px solid ' + COLOR + '66', borderRadius: 9, padding: '9px 16px', color: COLOR, fontFamily: 'Syne', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer' }}>{e.feedback1||e.feedback2?'💬 Ustoz fikri':'👁 Yozganim'}</button>
                ) : (
                  <button onClick={() => start(t)} style={{ background: COLOR, border: 'none', borderRadius: 9, padding: '9px 18px', color: '#fff', fontFamily: 'Syne', fontWeight: 700, fontSize: '0.85rem', cursor: 'pointer' }}>▶ Boshlash</button>
                )}
                {isAdmin && <button onClick={() => removeTest(t.id)} style={{ background: 'none', border: '1px solid #ff5c7d55', borderRadius: 8, padding: '5px 10px', color: '#ff5c7d', cursor: 'pointer', fontSize: '0.75rem' }}>🗑 O'chir</button>}
              </div>
            </div>
          );
        })}
      </div>

      {viewEntry && mine[viewEntry.testId] && <EntryModal entry={mine[viewEntry.testId]} onClose={() => setViewEntry(null)} />}
    </div>
  );
}

export function EntryModal({ entry, onClose, teacher=false }) {
  const [draft,edit]=useState({1:entry.feedback1||'',2:entry.feedback2||''});
  const [saving,lock]=useState(false);
  const [notice,say]=useState('');
  async function send(){
    lock(true);say('');
    try{
      await updateDoc(doc(db,'writing_entries',entry.id),{feedback1:draft[1].trim(),feedback2:draft[2].trim(),feedbackAt:serverTimestamp()});
      say('Fikr saqlandi. O‘quvchi uni Writing bo‘limida ko‘radi.');
    }catch{say('Saqlanmadi. Internet va Firestore ruxsatlarini tekshiring.');}
    finally{lock(false);}
  }
  const [tab, setTab] = useState(1);
  const text = tab === 1 ? entry.task1 : entry.task2;
  const wc = tab === 1 ? entry.wc1 : entry.wc2;
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.9)', zIndex: 500, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div style={{ background: '#0f1120', border: '2px solid ' + COLOR, borderRadius: 18, width: 'min(720px,100%)', maxHeight: '90vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <div style={{ padding: '16px 22px', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
          <div style={{ fontFamily: 'Syne', fontWeight: 800, color: COLOR }}>{entry.testTitle}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--muted)', marginTop: 3 }}>
            {entry.userName} · {fmtDate(entry.createdAt)} · ⏱ {fmt(entry.timeSpent || 0)} · {entry.status === 'blocked' ? '🚫 Bloklangan' : '✅ Yuborilgan'}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, padding: '10px 18px', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
          {[1, 2].map((n) => (
            <button key={n} onClick={() => setTab(n)} style={{ flex: 1, background: tab === n ? COLOR + '22' : 'var(--surface2)', border: '1px solid ' + (tab === n ? COLOR : 'var(--border)'), borderRadius: 8, padding: 8, color: tab === n ? COLOR : 'var(--muted)', fontFamily: 'Syne', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer' }}>
              Task {n} · {n === 1 ? entry.wc1 : entry.wc2} so'z
            </button>
          ))}
        </div>
        <div style={{ flex: 1, overflowY: 'auto', padding: '18px 22px', fontSize: '0.95rem', lineHeight: 1.9, whiteSpace: 'pre-wrap' }}>
          {text ? text : <i style={{ color: 'var(--muted)' }}>Hech narsa yozilmagan ({wc || 0} so'z)</i>}
        </div>
        <div style={{padding:'10px 18px',maxHeight:'35vh',overflowY:'auto',flexShrink:0,background:'#171c32'}}>
          <b style={{color:'#78e6d1'}}>Task {tab} · Ustoz fikri</b>
          {teacher?<><textarea disabled={saving} maxLength={8000} aria-label={'Task '+tab+' feedback'} value={draft[tab]} placeholder="Kuchli tomonlar, xatolar va tavsiyalar…" onChange={e=>{edit({...draft,[tab]:e.target.value});say('');}} style={{width:'100%',minHeight:78,margin:'8px 0',padding:10,borderRadius:8,background:'#0c1020',color:'white'}}/>
            <button disabled={saving} onClick={send} style={{border:0,borderRadius:8,padding:10,background:'#71e2ce',cursor:'pointer'}}>{saving?'Saqlanmoqda…':'Ikkala Task fikrini saqlash'}</button>
            <p role="status">{notice}</p></>:<p style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{entry['feedback'+tab]||'Hozircha fikr yozilmagan.'}</p>}
        </div>
        <div style={{ padding: '12px 18px', borderTop: '1px solid var(--border)', flexShrink: 0 }}>
          <button disabled={saving} onClick={()=>{if(!teacher||[1,2].every(n=>draft[n].trim()===(entry['feedback'+n]||''))||window.confirm('Saqlanmagan fikrlar yo‘qoladi. Yopilsinmi?'))onClose();}} style={{ width: '100%', background: COLOR, border: 'none', borderRadius: 10, padding: 11, fontFamily: 'Syne', fontWeight: 800, color: '#fff', cursor: 'pointer' }}>✕ Yopish</button>
        </div>
      </div>
    </div>
  );
}

function WritingExam({ test, user, userProfile, onClose }) {
  const [taskImages, setTaskImages] = useState({});
  const [pdfUrl, setPdfUrl] = useState('');
  const [pdfErr, setPdfErr] = useState('');
  const [task, setTask] = useState(1);
  const [essays, setEssays] = useState({ 1: '', 2: '' });
  const [elapsed, setElapsed] = useState(0);
  const [vio, setVio] = useState(0);
  const [warn, setWarn] = useState(false);
  const [finished, setFinished] = useState('');
  const [saveErr, setSaveErr] = useState('');

  const essaysRef = useRef(essays);
  const timeRef = useRef(0);
  const vioRef = useRef(0);
  const doneRef = useRef(false);
  const awayRef = useRef(false);
  essaysRef.current = essays;

  // Load PDF as blob URL
  useEffect(() => {
    let url = '';
    let dead = false;
    (async () => {
      try {
        if (test.format === 'images') {
          const snaps = await Promise.all([1, 2].map((n) => getDoc(doc(db, 'writing_pdfs', test.id + '_task' + n))));
          if (snaps.some((snap) => !snap.exists() || !snap.data().data)) throw new Error('Task rasmi topilmadi');
          if (!dead) setTaskImages({ 1: snaps[0].data().data, 2: snaps[1].data().data });
          return;
        }
        const snap = await getDoc(doc(db, 'writing_pdfs', test.id));
        if (!snap.exists()) { setPdfErr('PDF topilmadi'); return; }
        const blob = await (await fetch(snap.data().data)).blob();
        url = URL.createObjectURL(blob);
        if (!dead) setPdfUrl(url);
      } catch (e) { setPdfErr(e.message); }
    })();
    return () => { dead = true; if (url) URL.revokeObjectURL(url); };
  }, [test.id, test.format]);

  // Timer
  useEffect(() => {
    const id = setInterval(() => {
      if (doneRef.current) return;
      timeRef.current += 1;
      setElapsed(timeRef.current);
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const save = async (status) => {
    if (doneRef.current) return;
    doneRef.current = true;
    setFinished(status);
    const e = essaysRef.current;
    try {
      await setDoc(doc(db, 'writing_entries', user.uid + '_' + test.id), {
        userId: user.uid,
        userName: (userProfile && userProfile.name) || user.email,
        testId: test.id,
        testTitle: test.title,
        task1: e[1],
        task2: e[2],
        wc1: countWords(e[1]),
        wc2: countWords(e[2]),
        status,
        violations: vioRef.current,
        timeSpent: timeRef.current,
        createdAt: serverTimestamp()
      });
      setSaveErr('');
    } catch (err) {
      doneRef.current = false;
      setSaveErr(err.message);
    }
  };

  // Anti-cheat: 2 away episodes => blocked
  useEffect(() => {
    const away = () => {
      if (doneRef.current || awayRef.current) return;
      awayRef.current = true;
      vioRef.current += 1;
      setVio(vioRef.current);
      if (vioRef.current >= MAX_VIOLATIONS) save('blocked');
      else { setWarn(true); setTimeout(() => setWarn(false), 4500); }
    };
    const back = () => { awayRef.current = false; };
    const onVis = () => { if (document.hidden) away(); else back(); };
    const onBlur = () => setTimeout(() => { if (document.hidden || !document.hasFocus()) away(); }, 150);
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('blur', onBlur);
    window.addEventListener('focus', back);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('focus', back);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const submit = () => {
    const short = [1, 2].filter((n) => countWords(essays[n]) < MIN_WORDS[n]).map((n) => 'Task ' + n);
    const warnText = short.length ? '\n\n⚠️ ' + short.join(', ') + " da so'z kam." : '';
    if (window.confirm('Yuborasizmi? Keyin o\'zgartirib bo\'lmaydi.' + warnText)) save('submitted');
  };

  const block = (e) => e.preventDefault();
  const wc1 = countWords(essays[1]);
  const wc2 = countWords(essays[2]);

  if (finished) {
    const isBlocked = finished === 'blocked';
    return (
      <div style={{ position: 'fixed', inset: 0, zIndex: 200, background: '#070810', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16, padding: 20, textAlign: 'center' }}>
        <div style={{ fontSize: '4rem' }}>{isBlocked ? '🚫' : '✅'}</div>
        <div style={{ fontFamily: 'Syne', fontWeight: 800, fontSize: '1.5rem', color: isBlocked ? '#ff5c7d' : '#00e5a0' }}>{isBlocked ? 'Test bloklandi!' : 'Yuborildi!'}</div>
        <div style={{ color: '#8a90b0', fontSize: '0.9rem', maxWidth: 360, lineHeight: 1.7 }}>
          {isBlocked ? "Siz 2 marta boshqa oynaga o'tdingiz. Yozganingiz ustozga yuborildi." : 'Yozganingiz ustozga yuborildi.'}
        </div>
        {saveErr && (
          <div style={{ color: '#ff5c7d', fontSize: '0.83rem' }}>
            ❌ Saqlanmadi: {saveErr}
            <div><button onClick={() => save(finished)} style={{ marginTop: 8, background: '#ff5c7d', border: 'none', borderRadius: 8, padding: '8px 18px', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>🔄 Qayta urinish</button></div>
          </div>
        )}
        <button onClick={onClose} style={{ background: COLOR, border: 'none', borderRadius: 10, padding: '11px 28px', color: '#fff', fontFamily: 'Syne', fontWeight: 700, cursor: 'pointer' }}>← Orqaga</button>
      </div>
    );
  }

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 200, background: 'var(--bg)', display: 'flex', flexDirection: 'column' }}>
      {warn && (
        <div style={{ position: 'absolute', top: 64, left: '50%', transform: 'translateX(-50%)', zIndex: 998, background: '#1a0f00', border: '2px solid #ffd700', borderRadius: 12, padding: '12px 22px', display: 'flex', alignItems: 'center', gap: 12, boxShadow: '0 8px 32px rgba(0,0,0,.6)' }}>
          <span style={{ fontSize: '1.3rem' }}>⚠️</span>
          <div>
            <div style={{ fontFamily: 'Syne', fontWeight: 700, color: '#ffd700', fontSize: '0.9rem' }}>Ogohlantirish {vio}/{MAX_VIOLATIONS}</div>
            <div style={{ fontSize: '0.78rem', color: '#a08040' }}>Yana bir marta chiqsangiz test bloklanadi!</div>
          </div>
        </div>
      )}

      <div style={{ background: '#0b0d12', borderBottom: '1px solid #1e2235', padding: '8px 14px', display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', flexShrink: 0 }}>
        <span style={{ fontFamily: 'Syne', color: COLOR, fontWeight: 800, fontSize: '0.9rem' }}>✍️ {test.title}</span>
        <div style={{ display: 'flex', gap: 6, marginLeft: 6 }}>
          {[1, 2].map((n) => (
            <button key={n} onClick={() => setTask(n)} style={{ background: task === n ? COLOR : '#161828', border: '1px solid ' + (task === n ? COLOR : '#1e2235'), borderRadius: 8, padding: '6px 14px', color: task === n ? '#fff' : '#8a90b0', fontFamily: 'Syne', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer' }}>
              Task {n} <span style={{ opacity: 0.8, fontWeight: 500 }}>({n === 1 ? wc1 : wc2})</span>
            </button>
          ))}
        </div>
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontFamily: 'Syne', fontWeight: 800, color: '#00e5a0', fontSize: '0.95rem' }}>⏱ {fmt(elapsed)}</span>
          <span style={{ fontSize: '0.78rem', color: vio > 0 ? '#ffd700' : '#5a6080', fontWeight: 700 }}>⚠️ {vio}/{MAX_VIOLATIONS}</span>
          <button onClick={submit} style={{ background: '#00e5a0', border: 'none', borderRadius: 8, padding: '8px 18px', color: '#000', fontFamily: 'Syne', fontWeight: 800, fontSize: '0.85rem', cursor: 'pointer' }}>📤 Yuborish</button>
        </div>
      </div>

      <div style={{ flex: 1, minHeight: 0, display: 'flex', flexWrap: 'wrap', overflowY: 'auto' }}>
        <div style={{ flex: '1 1 420px', minHeight: '70vh', background: '#fff', display: 'flex' }}>
          {test.format === 'images' && taskImages[task] ? (
            <div style={{ width: '100%', overflow: 'auto', padding: 12 }}>
              <img src={taskImages[task]} alt={'Writing Task ' + task} style={{ display: 'block', width: '100%', height: 'auto' }} />
            </div>
          ) : pdfUrl ? (
            <iframe src={pdfUrl} title="Writing PDF" style={{ flex: 1, border: 'none', width: '100%' }} />
          ) : (
            <div style={{ margin: 'auto', color: pdfErr ? '#ff5c7d' : '#5a6080', fontSize: '0.9rem' }}>{pdfErr ? '❌ ' + pdfErr : '⏳ Task yuklanmoqda...'}</div>
          )}
        </div>
        <div style={{ flex: '1 1 420px', minHeight: '70vh', display: 'flex', flexDirection: 'column', padding: 14, gap: 8 }}>
          <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
            Task {task} · kamida {MIN_WORDS[task]} so'z · <span style={{ color: (task === 1 ? wc1 : wc2) >= MIN_WORDS[task] ? '#00e5a0' : 'var(--muted)', fontWeight: 700 }}>{task === 1 ? wc1 : wc2} so'z</span>
          </div>
          <textarea
            key={task}
            value={essays[task]}
            onChange={(e) => setEssays({ ...essays, [task]: e.target.value })}
            onPaste={block} onCopy={block} onCut={block} onDrop={block} onContextMenu={block}
            spellCheck={false} autoComplete="off" autoCorrect="off"
            placeholder={'Task ' + task + " javobingizni shu yerga yozing..."}
            style={{ flex: 1, minHeight: 300, width: '100%', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: '14px 16px', color: 'var(--text)', fontSize: '0.95rem', resize: 'none', outline: 'none', fontFamily: 'DM Sans', lineHeight: 1.8 }} />
        </div>
      </div>
    </div>
  );
}
