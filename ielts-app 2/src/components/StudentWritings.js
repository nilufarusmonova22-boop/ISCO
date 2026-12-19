import {downloadWord} from './writingWord';
import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, onSnapshot, deleteDoc, doc } from 'firebase/firestore';
import { EntryModal } from './WritingPage';

const COLOR = '#ec4899';
const fmt = (s) => String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
const fmtDate = (ts) => (ts && ts.toDate ? ts.toDate().toLocaleString('uz-UZ') : '');

export default function StudentWritings({teacher}) {
  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [view, setView] = useState(null);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'writing_entries'), (snap) => {
      const arr = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      arr.sort((a, b) => ((b.createdAt && b.createdAt.seconds) || 0) - ((a.createdAt && a.createdAt.seconds) || 0));
      setItems(arr);
    }, () => {});
    return unsub;
  }, []);

  const remove = async (id) => {
    if (!window.confirm("O'chirilsinmi? (o'quvchi qayta topshira oladi)")) return;
    await deleteDoc(doc(db, 'writing_entries', id));
  };

  const blockedCount = items.filter((x) => x.status === 'blocked').length;
  const shown = items.filter((x) => {
    if (filter === 'blocked' && x.status !== 'blocked') return false;
    if (filter === 'submitted' && x.status === 'blocked') return false;
    const s = search.trim().toLowerCase();
    return !s || (x.userName || '').toLowerCase().includes(s) || (x.testTitle || '').toLowerCase().includes(s);
  });

  return (
    <div style={{ maxWidth: 900, margin: '0 auto', padding: '24px 20px' }}>
      <div style={{ background: 'linear-gradient(135deg,#2a1020,#1a1030)', border: '1px solid ' + COLOR + '44', borderRadius: 18, padding: '22px 24px', marginBottom: 20 }}>
        <div style={{ fontFamily: 'Syne', fontSize: '0.75rem', color: COLOR, letterSpacing: 2, textTransform: 'uppercase', marginBottom: 6 }}>Teacher</div>
        <h1 style={{ fontFamily: 'Syne', fontSize: '1.7rem', fontWeight: 800, marginBottom: 10 }}>📋 <span style={{ color: COLOR }}>Students</span> Writings</h1>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', fontSize: '0.8rem' }}>
          <span style={{ background: '#00e5a011', border: '1px solid #00e5a033', borderRadius: 8, padding: '5px 12px', color: '#00e5a0' }}>✅ {items.length - blockedCount} yuborilgan</span>
          <span style={{ background: '#ff5c7d11', border: '1px solid #ff5c7d33', borderRadius: 8, padding: '5px 12px', color: '#ff5c7d' }}>🚫 {blockedCount} bloklangan</span>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="🔍 Ism yoki test..."
          style={{ flex: 1, minWidth: 160, background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 9, padding: '9px 14px', color: 'var(--text)', fontSize: '0.88rem', outline: 'none' }} />
        {[['all', 'Hammasi'], ['submitted', '✅ Yuborilgan'], ['blocked', '🚫 Bloklangan']].map(([id, label]) => (
          <button key={id} onClick={() => setFilter(id)} style={{ background: filter === id ? COLOR + '22' : 'var(--surface)', border: '1px solid ' + (filter === id ? COLOR : 'var(--border)'), borderRadius: 9, padding: '8px 14px', color: filter === id ? COLOR : 'var(--muted)', fontFamily: 'Syne', fontWeight: 700, fontSize: '0.78rem', cursor: 'pointer' }}>{label}</button>
        ))}
      </div>

      {shown.length === 0 && (
        <div style={{ textAlign: 'center', padding: 50, color: 'var(--muted)', background: 'var(--surface)', borderRadius: 14, border: '1px solid var(--border)' }}>
          <div style={{ fontSize: 40, marginBottom: 10 }}>📭</div>Hozircha hech narsa yo'q
        </div>
      )}

      <div style={{ display: 'grid', gap: 10 }}>
        {shown.map((x) => {
          const b = x.status === 'blocked';
          return (
            <div key={x.id} style={{ background: 'var(--surface)', border: '1px solid ' + (b ? '#ff5c7d44' : '#00e5a033'), borderRadius: 14, padding: '14px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
                  <span style={{ fontFamily: 'Syne', fontWeight: 800, fontSize: '0.98rem' }}>👤 {x.userName}</span>
                  <span style={{ background: b ? '#ff5c7d22' : '#00e5a022', border: '1px solid ' + (b ? '#ff5c7d55' : '#00e5a055'), borderRadius: 5, padding: '2px 7px', color: b ? '#ff5c7d' : '#00e5a0', fontSize: '0.68rem', fontFamily: 'Syne', fontWeight: 700 }}>{b ? '🚫 Bloklangan' : '✅ Yuborilgan'}</span>
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>{x.testTitle} · {fmtDate(x.createdAt)}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--muted)', marginTop: 3 }}>
                  Task 1: <b style={{ color: 'var(--text)' }}>{x.wc1 || 0}</b> · Task 2: <b style={{ color: 'var(--text)' }}>{x.wc2 || 0}</b> so'z · ⏱ {fmt(x.timeSpent || 0)} · ⚠️ {x.violations || 0}
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, flexShrink: 0 }}>
                {teacher&&<button onClick={()=>downloadWord(x)} style={{background:'#184d87',border:0,borderRadius:8,padding:'8px 14px',color:'white',cursor:'pointer'}}>↓ Word (.docx)</button>}
                <button onClick={() => setView(x)} style={{ background: COLOR, border: 'none', borderRadius: 8, padding: '8px 16px', color: '#fff', fontFamily: 'Syne', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer' }}>{teacher?'O‘qish va feedback':'O‘qish'}</button>
                <button onClick={() => remove(x.id)} style={{ background: 'none', border: '1px solid #ff5c7d55', borderRadius: 8, padding: '5px 10px', color: '#ff5c7d', cursor: 'pointer', fontSize: '0.75rem' }}>🗑</button>
              </div>
            </div>
          );
        })}
      </div>

      {view && items.some(e=>e.id===view.id) && <EntryModal teacher={teacher} entry={items.find(e=>e.id===view.id)} onClose={() => setView(null)} />}
    </div>
  );
}
