import Classroom, { Results } from './components/Classroom';
import React, { useState, useEffect, useRef } from 'react';
import { auth, db } from './firebase';
import { onAuthStateChanged, signOut, createUserWithEmailAndPassword, updateProfile, signInWithEmailAndPassword, sendPasswordResetEmail } from 'firebase/auth';
import { doc, setDoc, serverTimestamp, collection, query, where, onSnapshot, orderBy, limit } from 'firebase/firestore';
import VocabPage from './components/VocabPage';
import WritingPage from './components/WritingPage';
import StudentWritings from './components/StudentWritings';
import TestPage from './components/TestPage';
import HomeworkPage from './components/HomeworkPage';
import ProfilePage from './components/ProfilePage';
import AdminPanel from './components/AdminPanel';

const themeCss=`@import url('https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&display=swap');
:root{color-scheme:dark;--bg:#0c0e21;--surface:#171933;--surface2:#202445;--text:#faf8ff;--muted:#b0b4d1;--accent:#b5a8ff;--accent2:#75ddcd;--green:#7ee3bf;--gold:#ffc990;--red:#ff91aa;--border:#343856}
body,button,input,textarea,select{font-family:Manrope,'DM Sans',system-ui,sans-serif}
body{background:var(--bg);color:var(--text);-webkit-font-smoothing:antialiased}
.isco{--sun:#ffb978;--ink:#281936;--soft:#ffcf9d;--sky:#ac9dff;--glass:#131630e8;--shadow:#04041d55;--muted:#b3b6d1}
.isco[data-mode="1"]{--sun:#96dcff;--soft:#c2efff;--ink:#101f43;--sky:#88abff;--glass:#0a1936eb;--bg:#080f23;--surface:#10213f;--surface2:#192e50;--border:#284265}
.isco[data-mode="2"]{--sun:#ffb1a8;--ink:#34162a;--soft:#ffd5b4;--sky:#e0a4e8;--glass:#251935ed;--bg:#180f25;--surface:#251a33;--surface2:#342541;--border:#4a3858}
.isco :is(h1,h2,h3,h4),.isco [style*="Syne"]{font-family:Manrope,'DM Sans',system-ui,sans-serif!important;letter-spacing:-.032em}
.isco button{color:inherit;cursor:pointer;background:none;border:0;transition:transform .2s,background-color .2s,border-color .2s,color .2s,box-shadow .2s}
.isco button:focus-visible,.isco a:focus-visible,.isco input:focus-visible,.isco textarea:focus-visible{outline:2px solid var(--sun)!important;outline-offset:3px}
.isco button:disabled{opacity:.55;cursor:default}
.isco button:not(:disabled):active{transform:scale(.966)!important}
.isco svg{flex-shrink:0;vertical-align:middle}
.entry{position:relative;min-height:100vh;min-height:100svh;isolation:isolate;overflow:hidden}
.backdrop,.valley{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.backdrop{z-index:-1;background:#141331}
.valley{image-rendering:pixelated;display:block}
.backdrop:after{position:absolute;inset:0;content:'';background:linear-gradient(90deg,transparent 46%,#06072030 100%),linear-gradient(0deg,#0508226b,transparent 18%)}
.entryTop,.signature,.switches,.brand,.circle,.hello,.field,.labelRow,.action,.teacherBtn,.divide,.scenes,.scenes button,.dockbtn,.rail button,.appTop,.topTools,.me,.rowTitle,.panelLink,.taskRow,.liveLink,.weekhead,.navgroup,.now,.heroFooter{display:flex;align-items:center}
.entryTop{position:absolute;z-index:2;inset:clamp(20px,4vh,44px) clamp(25px,4vw,90px) auto;justify-content:space-between}
.brand{font-size:30px;font-weight:800;line-height:1;letter-spacing:-1.7px;color:#fff;gap:10px}
.brand svg{width:43px;height:auto}
.signature>span+span{margin-left:18px;border-left:1px solid #ffffff50;padding:2px 0 2px 18px;font-size:13px;font-weight:700;letter-spacing:.2em;color:#efebff}
.switches,.topTools{gap:10px}
.isco .circle{width:42px;height:42px;border-radius:50%;border:1px solid #ffffff33;justify-content:center;color:#f4efff;background:#17193780;backdrop-filter:blur(12px)}
.isco .circle:hover,.isco .circle[aria-pressed=true]{color:var(--sun);border-color:var(--sun);background:var(--surface)}
.loginWrap{min-height:100vh;min-height:100svh;padding:98px clamp(50px,10vw,260px) 82px 0;display:flex;align-items:center;justify-content:flex-end}
.entryCard{width:clamp(428px,32vw,488px);padding:clamp(30px,2.8vw,46px);background:linear-gradient(148deg,#ffffff0b,transparent 48%),var(--glass);border:1px solid #eee4ff3b;backdrop-filter:blur(23px);-webkit-backdrop-filter:blur(23px);border-radius:29px;box-shadow:0 30px 90px #07051c5e,inset 0 1px 0 #ffffff13;animation:openCard .75s cubic-bezier(.19,1,.22,1) both}
.hello{gap:10px;justify-content:space-between}
.hello h1{font-size:clamp(30px,2.4vw,37px);font-weight:800;line-height:1.18;letter-spacing:-1.55px}
.owl{width:51px;filter:drop-shadow(0 5px 0 #0e10295c);animation:perch 4.6s ease-in-out infinite;transform-origin:bottom center}
.blinks{transform-origin:50% 52%;animation:blink 5s linear infinite}
.sheet{animation:arise .42s ease both}
.sheet>p{color:#c5c8df;font-size:14px;line-height:1.65;margin:10px 0 27px;text-wrap:pretty}
.sheet fieldset{display:grid;gap:20px;border:0;min-width:0}
.sheet label{display:block;font-size:14px;font-weight:700;letter-spacing:.01em}
.labelRow{justify-content:space-between;gap:8px}
.field{gap:12px;height:53px;border:1px solid #ffffff30;background:#090b244d;border-radius:13px;padding:0 16px;margin-top:8px;color:#b8bad5;transition:.25s}
.field:hover{border-color:#ffffff5c}
.field:focus-within{border-color:var(--sun);color:var(--sun);box-shadow:0 0 0 4px #ffbb7812;background:#07082077}
.field input{min-width:0;flex:1;font-size:15px;letter-spacing:.01em;color:white;border:0;background:transparent;height:100%;font-weight:500}
.sheet .field input:focus-visible{outline:none!important}
.field input::placeholder{color:#979ab8}
.field input:-webkit-autofill{-webkit-text-fill-color:white;-webkit-box-shadow:0 0 0 50px #1b1b35 inset}
.field button{height:42px;width:34px;margin-right:-8px}
.isco .plain{font-size:13px;color:var(--soft);font-weight:700}
.isco .plain:hover{text-decoration:underline;text-underline-offset:3px}
.isco .action,.isco .teacherBtn{width:100%;gap:11px;justify-content:center;border-radius:13px;font-weight:800;font-size:16px;height:53px}
.isco .action{color:var(--ink);background:linear-gradient(105deg,var(--soft),var(--sun) 73%);margin-top:5px;position:relative;overflow:hidden;box-shadow:inset 0 1px #ffffff70,0 7px 22px #fc946114}
.action:after{content:'';position:absolute;width:20%;height:120%;transform:skewX(-25deg);left:-35%;background:linear-gradient(90deg,transparent,#ffffff69,transparent);transition:left .55s ease}
.action:hover:after{left:120%}
.action svg,.panelLink svg,.module .jump{transition:transform .25s}
.action:hover svg,.panelLink:hover svg{transform:translateX(5px)}
.action:hover,.teacherBtn:hover{transform:translateY(-2px)}
.join{text-align:center;font-size:14px;color:#c0c0d7;margin-top:22px}
.join .plain{font-size:14px;margin-left:3px}
.divide{gap:14px;font-size:12px;color:#aaaac7;margin:22px 0}
.divide:before,.divide:after{content:'';height:1px;flex:1;background:#ffffff25}
.isco .teacherBtn{font-size:14px;font-weight:650;background:#ffffff07;border:1px solid #ffffff30;height:49px}
.teacherBtn svg{color:#d1c6ff}
.isco .teacherBtn:hover{background:#ffffff12;border-color:#ffffff65}
.fault,.success{font-size:14px;color:#ffb4bc}
.success{color:var(--green)}
.sceneDock{position:absolute;bottom:clamp(20px,5vh,58px);left:clamp(25px,4vw,90px)}
.scenes{gap:2px;background:#10132db3;border:1px solid #ece9ff38;border-radius:40px;backdrop-filter:blur(16px);padding:5px;width:fit-content}
.scenes button{justify-content:center;border-radius:28px;color:#e3dff6;width:38px;height:36px;gap:8px;font-size:13px;font-weight:750}
.scenes button:hover{background:#ffffff12}
.scenes button[aria-pressed=true]{width:auto;padding:0 16px;background:var(--sun);color:var(--ink)}
@keyframes blink{0%,41%,45%,48%,100%{transform:scaleY(1)}43%,47%{transform:scaleY(.12)}}
@keyframes perch{0%,70%,100%{transform:translateY(0)}78%{transform:translateY(-5px) rotate(-6deg)}87%{transform:rotate(5deg)}}
@keyframes openCard{from{opacity:0;transform:translateY(25px) scale(.97)}to{opacity:1;transform:none}}
@keyframes arise{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
@media(max-width:1150px){.loginWrap{padding-right:5vw}.entryCard{width:411px;padding:32px}}
@media(max-width:900px) and (min-width:761px){.entryCard{width:373px;padding:25px}.loginWrap{padding-right:3vw}.hello h1{font-size:28px}.owl{width:42px}}
@media(max-height:785px) and (min-width:761px){.loginWrap{padding-top:75px;padding-bottom:24px}.entryTop{top:18px}.entryCard{padding:26px 33px}.sheet>p{margin:6px 0 18px}.sheet fieldset{gap:14px}.join,.divide{margin-top:15px}.divide{margin-bottom:15px}.field,.isco .action{height:47px}.hello h1{font-size:30px}}
@media(max-width:760px){
.entry{background:#0d1026;padding-bottom:26px}
.entryTop{inset:17px 5% auto}
.entryTop .brand{font-size:23px;gap:6px}.entryTop .brand svg{width:32px}
.signature>span+span{font-size:11px;padding-left:12px;margin-left:12px}
.isco .circle{height:38px;width:38px}.switches{gap:7px}
.backdrop{height:clamp(354px,106vw,640px);bottom:auto}
.backdrop:after{background:linear-gradient(0deg,#0d1026,transparent 32%)}
.loginWrap{min-height:auto;padding:clamp(205px,58vw,355px) 14px 0;justify-content:center}
.entryCard{width:min(100%,445px);padding:23px;border-radius:23px}
.hello h1{font-size:27px}.owl{width:42px}.sheet>p{font-size:13px;margin:6px 0 20px}
.sheet fieldset{gap:15px}.field{height:48px}.field input{font-size:16px}.join{margin-top:16px}.divide{margin:16px 0}
.sceneDock{position:static;width:fit-content;margin:17px auto 0}
}
@media(max-width:360px){.entryCard{padding:19px}.hello h1{font-size:24px}.join,.join .plain{font-size:13px}}


.isco{min-height:100vh;color:var(--text);background:var(--bg)}
.loading{display:grid;place-content:center;justify-items:center;min-height:100svh;gap:22px;color:var(--muted);font-size:13px}
.loading .brand{animation:perch 2s ease-in-out infinite}
.workspace{display:flex;min-height:100vh;--gap:clamp(18px,3.4vw,60px);--bar:84px}
.rail{display:flex;flex-direction:column;flex:0 0 clamp(212px,17.5vw,264px);height:100vh;height:100dvh;overflow-y:auto;background:linear-gradient(160deg,#ffffff05,transparent 50%),var(--surface);border-right:1px solid var(--border);position:sticky;top:0;padding:0 16px 18px;z-index:45}
.railhead,.crumb{display:flex;align-items:center;gap:12px}
.railhead{padding:0 10px;min-height:var(--bar);justify-content:space-between}
.rail .brand{font-size:27px}
.navgroup{flex-direction:column;align-items:stretch;gap:3px;margin-top:26px}
.navgroup:first-child{margin-top:14px}
.navgroup h2{padding:0 14px 9px;font-size:11px;font-weight:750;text-transform:uppercase;letter-spacing:.14em;color:var(--muted)}
.rail .navitem{width:100%;padding:13px 14px;gap:14px;color:#c8cbe3;font-size:14px;line-height:1.25;font-weight:600;text-align:left;border-radius:13px}
.rail .navitem:hover{background:#ffffff0c;transform:translateX(2px);color:white}
.rail .navitem[aria-current=page]{background:color-mix(in srgb,var(--sun) 13%,transparent);font-weight:800;color:var(--sun)}
.navitem[aria-current=page]:after{content:'';height:6px;width:6px;margin-left:auto;background:var(--sun);border-radius:2px;box-shadow:0 0 12px var(--sun)}
.railend{margin-top:auto;padding-top:28px}
.railend:before{content:'';display:block;height:1px;background:var(--border);margin:0 10px 12px}
.rail .logout{color:#efaabe}
.rail .logout:hover{background:#ff7ca613;color:#ffd1dc}
.isco .onPhone,.dock,.shade{display:none}
.study{flex:1;min-width:0;padding:0 var(--gap) 54px}
.appTop,.frame{max-width:1240px;margin:auto}
.appTop{height:var(--bar);justify-content:space-between;gap:14px}
.crumb{font-size:16px;font-weight:750;letter-spacing:-.035em}
.crumb svg{color:var(--sun)}
.topTools{gap:9px}
.topTools .scenes,.topTools .circle{background:var(--surface);border-color:var(--border)}
.topTools .scenes{padding:3px}.topTools .scenes button{height:34px;width:34px}
.topTools .scenes button[aria-pressed=true]{width:auto;padding:0 13px}
.topTools .circle{height:40px;width:40px}
.topTools .me{gap:10px;text-align:left;padding-left:17px;margin-left:7px;border-left:1px solid var(--border)}
.avatar{display:grid;place-items:center;width:39px;height:39px;font-size:16px;color:var(--ink);font-weight:800;border-radius:50%;background:linear-gradient(135deg,var(--soft),var(--sun))}
.me b,.me small{display:block;max-width:155px;text-overflow:ellipsis;white-space:nowrap;overflow:hidden}
.me b{font-size:13px}.me small{font-size:11px;margin-top:2px;color:var(--muted)}
.me:hover b{color:var(--sun)}
.welcome{position:relative;isolation:isolate;display:flex;align-items:center;border-radius:25px;overflow:hidden;background:var(--surface);min-height:clamp(210px,17vw,265px);box-shadow:0 12px 40px #05061a33}
.welcome:after{position:absolute;content:'';inset:0;background:linear-gradient(90deg,#0a0d2af0,#141331c4 31%,transparent 67%);box-shadow:inset 0 0 0 1px #ffffff21;border-radius:inherit;pointer-events:none}
.beacon{position:relative;z-index:1;padding:30px clamp(24px,3vw,48px);max-width:70%}
.now{gap:9px;font-size:13px;font-weight:600;color:#e4e2fb}
.now svg{color:var(--soft)}
.beacon h1{font-size:clamp(30px,3.05vw,49px);margin:13px 0 22px;line-height:1.15;overflow-wrap:anywhere;font-weight:800;text-shadow:0 2px 15px #16143766}
.beacon h1 span{color:var(--soft)}
.isco .liveLink{font-size:14px;gap:10px;font-weight:800;background:var(--sun);color:var(--ink);padding:13px 18px;border-radius:13px;box-shadow:inset 0 1px #fff6}
.liveLink svg:last-child{margin-left:10px;transition:transform .25s}
.liveLink:hover{transform:translateY(-2px);background:var(--soft)}
.liveLink:hover svg:last-child{transform:translateX(5px)}
.rowTitle{justify-content:space-between;gap:8px}
.rowTitle h2{font-size:20px;line-height:1.3;font-weight:800}
.titleSpace{margin:30px 0 16px}
.moduleGrid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px}
.isco .module{position:relative;overflow:hidden;isolation:isolate;padding:22px 24px;text-align:left;border-radius:21px;border:1px solid color-mix(in srgb,var(--hi) 24%,var(--deep));background:radial-gradient(ellipse at 12% 0,var(--lo) -67%,transparent 72%),var(--deep);animation:arise .46s calc(.065s * var(--i)) backwards cubic-bezier(.19,.87,.26,1);transition:transform .28s,border-color .3s,box-shadow .28s}
.module strong,.module small{display:block}
.module strong{font-size:clamp(18px,1.4vw,22px);font-weight:800;letter-spacing:-.04em;margin:12px 0 4px}
.module small{color:color-mix(in srgb,var(--hi) 50%,#dedcf7);font-size:13px;line-height:1.45}
.module .jump{position:absolute;right:18px;top:17px;color:var(--hi)}
.pixelArt{position:relative;display:block;width:60px;color:var(--hi);filter:drop-shadow(0 5px 0 #0b0c2540);transition:transform .35s cubic-bezier(.25,1.55,.38,1);transform-origin:50% 70%}
.glint{position:absolute;background:var(--hi);width:10px;height:10px;clip-path:polygon(40% 0,60% 0,60% 35%,100% 35%,100% 60%,60% 60%,60% 100%,40% 100%,40% 60%,0 60%,0 35%,40% 35%)}
.glint{left:95px;top:33px;animation:starFlash 4s calc(-.85s * var(--i,1)) infinite}
.halo{position:absolute;inset:0;opacity:.12;background-image:radial-gradient(var(--hi) 1px,transparent 1.3px);background-size:12px 12px;mask-image:linear-gradient(130deg,transparent 47%,#000);z-index:-1}
.module:hover,.module:focus-visible{border-color:var(--hi);transform:translateY(-4px);box-shadow:0 16px 27px #03061c66}
.module:hover .pixelArt,.module:focus-visible .pixelArt{transform:rotate(-9deg) scale(1.12)}
.module:hover .jump{transform:translate(3px,-3px)}
.module:hover .notes{animation:sing 1.1s infinite ease-out}
@keyframes sing{to{transform:translate(2px,-6px);opacity:0}}
@keyframes starFlash{0%,69%,100%{opacity:.25;transform:scale(.6)}80%{opacity:1;transform:scale(1.2) rotate(90deg)}}
.panels{display:grid;grid-template-columns:1.2fr 1fr;gap:18px;margin-top:24px}
.summary{padding:23px 25px;background:var(--surface);border:1px solid var(--border);border-radius:21px;min-width:0;animation:arise .55s .14s backwards}
.summary .rowTitle{margin-bottom:13px}
.summary h2{font-size:18px}
.isco .panelLink{font-size:13px;font-weight:700;color:var(--soft);gap:7px;padding:6px 0}
.isco .taskRow{gap:14px;padding:11px 0;width:100%;text-align:left;color:var(--muted);border-radius:5px}
.isco .taskRow+.taskRow{border-top:1px solid var(--border)}
.taskRow:hover strong,.taskRow:hover>svg{color:var(--soft)}
.taskGlyph{width:38px;height:38px;flex:none;border-radius:12px;display:grid;place-items:center;background:var(--surface2);color:var(--sky)}
.taskText{flex:1;min-width:0}
.taskText strong,.taskText small{display:block;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.taskText strong{font-size:14px;color:var(--text)}.taskText small{font-size:12px;margin-top:2px}
.notice{display:flex;align-items:center;justify-content:center;gap:14px;color:var(--muted);font-size:14px;min-height:132px}
.weekhead{gap:10px;font-size:12px;color:var(--muted)}
.weekhead b{font-size:17px;color:var(--sun)}
.histogram{display:flex;justify-content:space-between;gap:8px;margin:18px 0 10px}
.histogram>div{flex:1;max-width:52px;text-align:center}
.bars{display:flex;flex-direction:column-reverse;gap:3px;align-items:center;margin-bottom:6px}
.bars i{background:var(--surface2);width:100%;max-width:33px;height:8px;border-radius:3px}
.bars i.lit{background:var(--sun);animation:light .33s calc(.06s * var(--i)) backwards}
@keyframes light{from{opacity:0;transform:translateY(6px)}}
.week small{color:var(--muted);font-size:11px}
.today small{color:var(--soft);font-weight:800}
.view:not(.view-home),.chapter,.welcome,section.classroom:not([hidden]){animation:arise .4s ease-out}
.chapter{border-radius:22px;display:flex;align-items:center;justify-content:space-between;gap:24px;background:linear-gradient(107deg,var(--deep) 35%,color-mix(in srgb,var(--deep) 63%,var(--lo)));border:1px solid color-mix(in srgb,var(--hi) 22%,var(--deep));padding:30px clamp(24px,3vw,44px);margin-bottom:22px;position:relative;overflow:hidden}
.chapter:before{position:absolute;content:'';inset:0;background-image:radial-gradient(var(--hi) 1.2px,transparent 1.3px);background-size:16px 16px;mask-image:linear-gradient(105deg, transparent 55%,#000);opacity:.17}
.chapter>div{position:relative}
.chapter>div>span:first-child{font-size:11px;letter-spacing:.16em;color:var(--hi);font-weight:800;text-transform:uppercase}
.chapter h1{font-size:clamp(28px,2.8vw,42px);margin:4px 0 6px;line-height:1.2}
.chapter p{color:#d2d5eb;font-size:14px;line-height:1.6}
.chapterArt{color:var(--hi);width:90px;display:grid;place-items:center;margin-right:3%;flex:none;animation:perch 5s infinite}
.chapterArt .glint{left:-12px;top:6px}
.chapterArt .pixelArt{width:88px}
.frame:not(.route-home){max-width:1070px}
.view>div:is([style*="max-width: 900px"],[style*="max-width: 860px"]){max-width:none!important;padding:0!important}
.view>div[style*="max-width: 900px"]>div:first-child{padding:0!important;border:0!important;background:none!important;border-radius:0!important;overflow:visible!important;margin-bottom:18px!important}
.view>div[style*="max-width: 900px"]>div:first-child>:is(h1,p,div:first-child,div[style*="text-transform"]){display:none}
.view>div[style*="max-width: 900px"]>div:first-child>button{margin:0!important;background:var(--hi)!important;color:#17152c!important;border-radius:12px!important;padding:12px 18px!important}
.view>div[style*="max-width: 900px"]>div[style*="display: grid"]>div{border-radius:17px!important;transition:background-color .2s,border-color .2s;overflow-wrap:anywhere}
.view>div[style*="max-width: 900px"]>div[style*="display: grid"]>div:hover{border-color:var(--hi)!important;background:var(--surface2)!important}
.view:is(.view-listening,.view-reading,.view-writing)>div[style*="max-width: 900px"]>div[style*="display: grid"]>div>div:first-child>div:first-child>span:first-child{background:color-mix(in srgb,var(--hi) 10%,transparent)!important;border-color:transparent!important;color:var(--hi)!important;border-radius:7px!important;font-size:12px!important}
.view:is(.view-reading,.view-writing,.view-listening)>div[style*="max-width: 900px"]>div[style*="display: grid"] button:first-child{padding:11px 17px!important;background:var(--hi)!important;color:#17162b!important;border-radius:12px!important;border:none!important}
.view :is(button:not(:disabled),a):hover,.classroom button:hover{filter:brightness(1.12)}
.view-vocab>div>div:first-child{top:0!important;z-index:25!important;padding:10px 0 16px!important}
.view-vocab>div>div[style*="max-width: 1"]{padding-left:0!important;padding-right:0!important}
.view-vocab>div>div:first-child button{border-radius:12px!important}
.view-profile>div>div:first-child{background:var(--surface)!important;overflow-wrap:anywhere}
.view-profile>div>div:first-child>div:first-child>div:first-child{background:var(--sun)!important;color:var(--ink)!important}
.frame .classroom{max-width:none;background:var(--surface);border:1px solid var(--border);border-radius:19px;padding:25px 28px;line-height:1.6}
.frame .classroom>h1,.frame .classroom>small,.frame .classroom p:empty{display:none}
.classroom>p:first-of-type{margin-top:0;color:var(--muted)}
.frame .classroom .tools button,.frame .classroom input,.frame .classroom .resultRow{background:var(--surface2);border-radius:12px;border:1px solid var(--border);color:var(--text);font-size:14px;min-height:42px}
.frame .classroom input[type=checkbox]{min-height:0;accent-color:var(--sun)}
.frame .classroom .tools button:not([aria-pressed=false]){background:var(--sun);color:var(--ink);font-weight:750;border-color:transparent}
.frame .classroom .tools button.end{background:#ab3149;color:white}
.frame .classroom .resultRow:hover{border-color:var(--sun)}
.frame .classroom strong{color:var(--sun)}
.frame .classroom small{color:var(--muted)}
.frame .classroom .tools input:not([type=checkbox]){min-width:170px}
.frame>.classroom:not(section){margin-bottom:15px}
.isco[data-motion=off] *,.isco[data-motion=off] *:before,.isco[data-motion=off] *:after{animation:none!important;transition:none!important}
@media(min-width:1001px) and (max-width:1200px){
  .rail{flex-basis:203px;padding-left:11px;padding-right:11px}.rail .navitem{gap:10px;font-size:13px}.workspace{--gap:24px}
  .isco .module{padding:18px 15px}.moduleGrid{gap:12px}.module small{font-size:12px}
}
@media(max-width:1000px){
  .workspace{--bar:74px}
  .isco .onPhone,.dock{display:flex;align-items:center;justify-content:center}
  .isco .onPhone{height:42px;width:40px}
  .rail{position:fixed;left:0;top:0;bottom:0;z-index:110;width:min(282px,85vw);visibility:hidden;transform:translateX(-102%);transition:transform .26s ease,visibility .26s}
  .rail.revealed{transform:none;visibility:visible}
  .isco .shade{display:block;position:fixed;inset:0;z-index:109;background:#03061bb8;backdrop-filter:blur(4px)}
  .dock{position:fixed;bottom:0;left:0;right:0;z-index:40;background:var(--glass);backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px);border-top:1px solid var(--border);padding:7px 8px calc(7px + env(safe-area-inset-bottom))}
  .dockbtn{flex:1;max-width:148px;height:54px;flex-direction:column;justify-content:center;gap:5px;font-weight:700;font-size:11px;color:var(--muted)!important}
  .dockbtn[aria-current=page]{color:var(--sun)!important}
  .study{padding-bottom:calc(96px + env(safe-area-inset-bottom))}
  .topTools{margin-left:auto}.moduleGrid{gap:12px}.isco .module{padding:18px}
}
@media(max-width:760px){
  .workspace{--gap:16px;--bar:70px}
  .crumb,.me span+span,.topTools .scenes button span{display:none}
  .topTools{gap:6px}.topTools .me{padding-left:0;border:0;margin-left:3px}
  .topTools .scenes button[aria-pressed=true]{width:34px;padding:0}
  .appTop{gap:4px}.topTools .circle,.avatar{height:36px;width:36px}
  .welcome{border-radius:19px;min-height:218px}
  .beacon{padding:21px;max-width:72%}.beacon h1{font-size:27px;line-height:1.16;margin:12px 0 20px}.beacon h1 span{display:block}
  .now{font-size:11px}.now svg{display:none}.isco .liveLink{padding:11px 13px;font-size:13px;gap:7px}
  .liveLink svg:last-child{margin-left:3px}
  .titleSpace{margin:23px 0 13px}
  .moduleGrid{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
  .module .pixelArt{width:47px}.module .glint{top:20px;left:72px}
  .module strong{margin:9px 0 3px;font-size:18px}
  .module .jump{right:12px;top:12px}.module small{font-size:12px}
  .isco .module{padding:16px;border-radius:18px}
  .panels{grid-template-columns:1fr;margin-top:18px}
  .summary{padding:17px 19px}.rowTitle h2{font-size:18px}
  .chapter{gap:9px;padding:21px;border-radius:18px;margin-bottom:16px}
  .chapter p{font-size:12px}.chapter h1{font-size:26px}
  .chapterArt,.chapterArt .pixelArt{width:54px;margin:0}
  .chapterArt>svg:not(.pixelArt){width:34px}
  .view>div[style*="max-width: 900px"]>div[style*="display: grid"]>div{padding:16px!important;flex-wrap:wrap}
  .view>div[style*="max-width: 900px"]>div[style*="display: grid"]>div>div:first-child{min-width:145px}
  .view-vocab>div>div:first-child button{font-size:13px!important;padding:9px!important}
  .view-profile>div>div:first-child{padding:16px!important}
  .frame .classroom{padding:16px}.frame .classroom p{font-size:14px}
  .classroom .tools{gap:8px}
}
@media(max-width:370px){
  .workspace{--gap:10px}.isco .module{padding:13px}.module small{font-size:11px}
  .topTools .scenes button,.topTools .scenes button[aria-pressed=true]{width:30px;height:30px}
  .appTop .onPhone{width:28px}.topTools{gap:4px}.beacon{padding:15px}
}

.view-homework [style*="display: grid"]>div{border-radius:18px!important;background:linear-gradient(115deg,#ffffff05,transparent 60%),var(--surface)!important}
.view-homework [style*="display: grid"]>div:hover{border-color:var(--sun)!important}
.view-vocab [style*="display: grid"]>div[style*="cursor: pointer"]{border-radius:15px!important;box-shadow:inset 0 1px 0 #ffffff07}
.view-vocab [style*="display: grid"]>div[style*="cursor: pointer"]:hover{border-color:var(--hi)!important}
.view-studentwritings>div>div:nth-child(2) input,.view-studentwritings>div>div:nth-child(2) button{border-radius:13px!important;min-height:44px}
.workspace>div[style*="position: fixed"],.frame div[style*="z-index: 500"]{backdrop-filter:blur(7px)}
.workspace>div[style*="position: fixed"]>div,.frame div[style*="z-index: 500"]>div{border-radius:22px!important;box-shadow:0 30px 65px #02041c65}
@media(max-width:760px){.frame input[type=text],.frame input[type=search],.frame input:not([type]),.frame textarea{font-size:16px!important}}
.liveStage{display:grid;grid-template-columns:minmax(0,1fr) minmax(180px,24%);align-items:start;gap:16px}
.liveRoster{border:1px solid var(--border);border-radius:14px;padding:16px;background:var(--bg);margin-top:12px}
.liveRoster h2{font-size:15px;letter-spacing:-.025em;margin:0 0 8px}
.liveRoster ul{list-style:none;padding:0;margin:0;max-height:58vh;overflow:auto}
.liveRoster li{display:flex;align-items:center;gap:10px;padding:9px 0;border-top:1px solid var(--border);font-size:14px;font-weight:650;overflow-wrap:anywhere}
.liveRoster li span{position:relative;display:grid;place-items:center;flex:none;height:30px;width:30px;border-radius:50%;color:var(--sun);background:var(--surface2);font-weight:800}
.liveRoster li span:after{content:"";position:absolute;right:0;bottom:0;width:8px;height:8px;border-radius:50%;background:var(--green);box-shadow:0 0 0 2px var(--bg)}
.frame .liveRoster p{font-size:13px;margin:0}
@media(max-width:820px){.liveStage{grid-template-columns:1fr;gap:4px}.liveRoster ul{max-height:36vh}}
.isco[data-focus=on] .workspace{--bar:68px;--gap:clamp(12px,2vw,32px)}
.isco[data-focus=on] .rail{position:fixed;inset:0 auto 0 0;z-index:110;width:min(282px,85vw);visibility:hidden;transform:translateX(-102%)}
.isco[data-focus=on] .rail.revealed{transform:none;visibility:visible}
.isco[data-focus=on] .onPhone{display:flex;align-items:center;justify-content:center;width:38px;height:38px}
.isco[data-focus=on] .shade{display:block;position:fixed;inset:0;z-index:109;background:#03061bb8;backdrop-filter:blur(4px)}
.isco[data-focus=on] .topTools{margin-left:auto}
.isco[data-focus=on] .dock,.isco[data-focus=on] .chapterArt,.isco[data-focus=on] .route-live>.chapter{display:none}
.isco[data-focus=on] .frame,.isco[data-focus=on] .appTop{max-width:1600px}
.isco[data-focus=on] .route-live video:not([hidden]){display:block;max-height:calc(100dvh - 220px)!important;min-height:min(40vh,16rem)}
.isco[data-focus=on] .appTop{position:sticky;top:0;z-index:38;background:var(--bg);box-shadow:0 1px var(--border);margin-bottom:12px}
.topTools .focusBtn{display:inline-flex;align-items:center;justify-content:center;gap:7px;min-height:40px;padding:0 13px;white-space:nowrap;border-radius:13px;font:750 13px Manrope,sans-serif;border:1px solid var(--border);color:var(--sun);background:var(--surface)}
.topTools .focusBtn:hover{border-color:var(--sun);background:var(--surface2)}
.topTools .focusBtn[aria-pressed=true]{color:var(--ink);background:var(--sun);border-color:var(--sun)}
.topTools .resumeScreen{width:40px;padding:0}
.focusNotice{position:absolute;top:95%;right:0;max-width:min(355px,95%);background:var(--surface2);border-radius:12px;padding:13px;display:flex;gap:10px;font-size:13px;box-shadow:0 8px 40px #01021860}
.focusNotice button{padding:0 5px;font-size:18px}
.exitDialog{margin:auto;background:var(--surface);color:var(--text);box-shadow:0 20px 90px #01021980;border:1px solid var(--border);border-radius:22px;padding:24px;width:min(390px,92vw);text-align:left}
.exitDialog::backdrop{background:#040620b8;backdrop-filter:blur(6px)}
.exitDialog h2{font-size:20px;letter-spacing:-.04em;margin:0 0 20px}
.exitDialog label{color:var(--muted);font-size:14px}
.exitDialog input{display:block;width:100%;margin:8px 0;padding:12px 14px;border:1px solid var(--border);border-radius:11px;background:var(--bg);color:var(--text);font-size:16px}
.exitDialog [role=alert]{min-height:26px;font-size:13px;color:var(--red)}
.exitDialog form>div:last-child{display:flex;gap:8px;justify-content:flex-end;margin-top:10px}
.exitDialog form button{font-size:14px;font-weight:750;border-radius:11px;background:var(--surface2);min-height:42px;padding:0 16px}
.exitDialog form button[type=submit]{background:var(--sun);color:var(--ink)}
@media(min-width:761px) and (max-width:1170px){.topTools .scenes button span,.me span+span{display:none}.topTools .scenes button[aria-pressed=true]{padding:0;width:34px}.appTop{gap:6px}}
@media(max-width:760px){.topTools .focusBtn{font-size:12px;padding:0 9px;min-height:36px}.topTools .resumeScreen{width:36px}.topTools .me{margin-left:0}}
@media(max-width:458px){.topTools .scenes{display:none}}
@media(max-width:340px){.topTools .focusBtn[aria-pressed] svg{display:none}.topTools .focusBtn{padding:0 7px}}
.isco .winGuide{width:min(466px,93vw);max-height:90vh;overflow:auto;padding:24px}
.winGuide .winTop{display:flex;align-items:center;justify-content:space-between;margin-bottom:6px}
.winGuide .winTop span{color:var(--sun);font-weight:800;letter-spacing:.12em;font-size:11px}
.winGuide .winTop button{width:30px;height:30px;border-radius:10px;font-size:22px;background:var(--surface2)}
.winGuide h2{font-size:23px;margin:4px 0 12px}
.winGuide p,.winGuide ol{font-size:14px;line-height:1.55;color:var(--muted);margin:10px 0 15px}
.winGuide ol{padding-left:20px}.winGuide li{padding-left:4px;margin:9px 0}.winGuide li::marker{color:var(--sun);font-weight:700}
.winGuide b,.winGuide kbd{color:var(--text)}
.winGuide a{color:var(--sun);font-weight:750;text-decoration:underline;text-underline-offset:3px}
.winGuide .winTip{border-radius:12px;background:var(--surface2);padding:13px;color:var(--text)}
.winGuide kbd{font-family:inherit;font-weight:800;color:var(--sun)}
.winGuide .winPrimary,.winGuide .winBasic{display:block;width:100%;font-size:14px;font-weight:750;border-radius:12px;padding:13px 7px;margin-top:9px}
.winGuide .winPrimary{background:var(--sun);color:var(--ink)}
.winGuide .winBasic{border:1px solid var(--border);color:var(--text)}
.winGuide [role=status]{color:var(--sun)}.winGuide [role=status]:empty{display:none}
`;

// The valley is drawn on two low-resolution planes. Each layer has its own palette.
const palettes=[
  ['#121139','#272362','#554296','#a25aaa','#f8848b','#ffb479','#ffe6a6','#ff9a77','#bd6594','#825498','#564783','#393769','#242950','#171d40','#0b1029','#080c20','#55428c','#ef8592','#ffd794','#fff2ba'],
  ['#070c29','#101a46','#1f397c','#345ba1','#6484c0','#9ba0d7','#d1eafa','#769cef','#565da3','#3e5496','#2e427f','#1c2e62','#142449','#0c1836','#07112b','#050b1e','#274582','#688ee7','#accaff','#e2ffff'],
  ['#343267','#695292','#cc7ea3','#ffaaa2','#ffd19a','#ffe1b2','#fff4d5','#ffaf94','#dc8797','#ac7c99','#826a93','#575482','#353960','#222950','#121931','#0c1125','#726698','#fab595','#ffe8af','#fffad7']
];
function rng(seed){
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
}
function createValley(canvas,mode,compact){
  const c=canvas.getContext('2d',{alpha:false});
  const aspect=canvas.clientWidth/Math.max(1,canvas.clientHeight);
  const mobile=aspect<1.07&&!compact;
  const H=compact?210:mobile?390:410,W=Math.max(170,Math.min(Math.round(H*aspect),1150));
  canvas.width=W;canvas.height=H;
  const p=palettes[mode],R=rng(1584),round=Math.round,pi=Math.PI, sin=Math.sin;
  const horizon=round(H*(compact?.72:.695)),sx=round(W*(compact?.71:mobile?.64:.352)),sy=round(H*(compact?.48:mobile?.305:.47));
  const rad=round(Math.min(H*.087,W*.088)),tx=round(W*(compact?.867:mobile?.22:.17));
  let g=c;
  function layer(){const a=document.createElement('canvas');a.width=W;a.height=H;g=a.getContext('2d');return a;}
  function box(x,y,w,h,color){g.fillStyle=color;g.fillRect(round(x),round(y),round(w),round(h));}
  function line(x,y,u,v,color,b=1){
    const n=Math.ceil(Math.max(Math.abs(u-x),Math.abs(v-y),1));
    for(let k=0;k<=n;k++) box(x+(u-x)*k/n,y+(v-y)*k/n,b,b,color);
  }
  function sun(x,y,r,color){
    for(let i=-r;i<=r;i++){
      const a=round(Math.sqrt(r*r-i*i));box(x-a,y+i,a*2+1,1,color);
    }
  }
  function wash(y,to,colors){
    const grad=g.createLinearGradient(0,y,0,to);
    colors.forEach((a,i)=>grad.addColorStop(i/(colors.length-1),a));box(0,y,W,to-y,grad);
  }
  function glow(x,y,r,color){
    const a=g.createRadialGradient(x,y,0,x,y,r);a.addColorStop(0,color);a.addColorStop(1,'transparent');
    box(x-r,y-r,2*r,2*r,a);
  }
  const sky=layer();
  wash(0,horizon,p.slice(0,7));
  if(mode===1){
    g.globalCompositeOperation='screen';
    for(let x=0;x<W;x++){
      const y=H*(.23+.05*sin(x/61)+.045*sin(x/34)),a=g.createLinearGradient(0,0,0,y+20);
      a.addColorStop(0,'#39527700');a.addColorStop(.85,'#42fdd429');a.addColorStop(1,'#36e6ea00');
      g.globalAlpha=.55+.2*R()+.25*sin(x/9);box(x,0,1,y+20,a);
    }
    g.globalCompositeOperation='source-over';g.globalAlpha=1;
  }
  g.globalCompositeOperation='screen';
  glow(sx,sy,rad*5.5,mode===1?'#78bdff95':'#ff7e328a');
  glow(sx,sy,rad*1.8,p[18]+'af');g.globalCompositeOperation='source-over';
  sun(sx,sy,rad,p[19]);
  if(mode===1){
    for(let i=0;i<18;i++){
      const x=(R()-.5)*rad*1.45,y=(R()-.5)*rad*1.45;
      if(Math.hypot(x,y)<rad*.76)sun(sx+x,sy+y,round(1+R()*rad*.14),'#78a6e02b');
    }
  }else{
    for(let k=1;k<=4;k++){
      const h=round(rad*(.14+k*.16)),l=round(Math.sqrt(rad*rad-h*h));
      box(sx-l,sy+h,l*2+1,k>2?2:1,p[5]+'bb');
    }
  }
  const stars=Array.from({length:round(W*H/850)},()=>[R()*W,R()*H*.43,R()*6,R()]);
  // Scalloped cloud banks, terraced at pixel boundaries, with sunlit undersides.
  function cloud(x,y,w,h,opacity){
    const humps=Array.from({length:12},()=>[R(),.05+R()*.18,.15+R()*.8]);
    g.globalAlpha=opacity;
    for(let j=0;j<w;j+=2){
      let m=0;
      for(const [center,width,height] of humps){
        const d=(j/w-center)/width;
        if(Math.abs(d)<1)m=Math.max(m,height*Math.sqrt(1-d*d));
      }
      const a=round((m+.06*sin(j/4)+.04*R())*h*Math.pow(sin(pi*j/w),.6));
      const base=round(y+sin(j/23)*1.3);
      if(a>0){box(x+j,base-a,2,a,p[8]);box(x+j,base-a,2,Math.max(1,round(a*.61)),p[9]);box(x+j,base,2,1,p[7]);}
    }
    for(let j=0;j<18;j++)box(x+R()*w,y+2+round(R()*h*.4),1+R()*w*.17,1,p[R()>.6?7:8]);
    g.globalAlpha=1;
  }
  const clouds=layer();
  for(let j=0;j<28;j++){
    const x=R()*W,y=H*(.26+.32*R());
    if(Math.abs(x-sx)<rad*1.3&&y<sy+rad*.5)continue;
    cloud(x,y,H*(.06+R()*.32),H*(.009+R()*.028),.25+R()*.28);
  }
  cloud(-W*.08,H*.365,W*.29,H*.086,.72);
  cloud(sx+rad*1.65,H*.406,W*.29,H*.061,.56);
  cloud(sx-rad*1.92,sy+rad*.65,rad*1.7,H*.013,.74);
  cloud(sx+rad*.22,sy+rad*.8,rad*2.6,H*.018,.62);
  function noise(x,scale,salt){
    const y=x/scale,i=Math.floor(y),f=y-i;
    const hash=k=>{const u=sin(k*37.5+salt*102.3)*4625.73;return u-Math.floor(u)-.5;};
    return hash(i)*(1-f)+hash(i+1)*f;
  }
  function pine(x,y,size,dark,light){
    const h=round(size),a=.11+R()*.12;
    box(x,y-h,1,h,dark);box(x-Math.floor(h/90),y-h*.67,Math.max(1,h/44),h*.67,dark);
    for(let j=1;j<h*.9;j++){
      const d=j/h,b=d*h*a*(.65+.36*sin(Math.sqrt(j)*7)+R()*.48);
      const left=round(b*(.55+R()*.57)),right=round(b*(.55+R()*.57));
      box(x-left,y-h+j,1+left+right,1,dark);
      if(h>20&&j%2===0){
        const step=round(b*.44);
        line(x-left,y-h+j+step,x,y-h+j,dark);
        line(x+right,y-h+j+step,x,y-h+j,dark);
        if(light&&R()>.25)box(x+(x<sx?right:-left),y-h+j+step,1+R()*b*.4,1,light);
      }
    }
  }
  const ridge=layer();
  const edge=(points,x)=>{
    let k=1;while(k<points.length-1&&points[k][0]<x)k++;
    const [a,b]=points[k-1],[u,v]=points[k];return b+(v-b)*(x-a)/(u-a);
  };
  const outlines=[
    [[0,.48],[.08,.52],[.16,.43],[.21,.5],[.25,.485],[.32,.57],[.38,.55],[.45,.48],[.5,.42],[.54,.45],[.61,.35],[.69,.5],[.8,.37],[1,.51]],
    [[0,.4],[.1,.51],[.16,.57],[.215,.54],[.26,.575],[.31,.6],[.38,.61],[.44,.58],[.51,.48],[.57,.515],[.64,.43],[.78,.58],[.9,.47],[1,.39]],
    [[0,.49],[.11,.52],[.18,.6],[.25,.59],[.33,.64],[.41,.63],[.5,.59],[.64,.53],[.7,.56],[.9,.46],[1,.49]],
    [[0,.54],[.13,.59],[.24,.645],[.33,.675],[.42,.666],[.56,.59],[.7,.625],[.8,.56],[1,.43]]
  ];
  outlines.forEach((outline,j)=>{
    for(let x=0;x<W;x++){
      const k=compact?(x/W-.71)*.95+.35:x/W;
      const u=k<0?.01:Math.min(1,k);
      const base=edge(outline,u);
      const height=(base+(noise(x,26,2+j)*.044+noise(x,9,j)*.023+noise(x,3,j)*.012)*(1-j*.14));
      const y=round(H*height)-(mobile?45:0);
      box(x,y,1,horizon-y,p[9+j]);
      if(j<2){
        const a=round((.54-height)*H*(.23+R()*.07+.34*noise(x,13,6+j)));
        if(a>0&&noise(x+y*.57,9,5)>-.48){
          box(x,y,1,a,p[j===0?7:8]+'80');
          if(a>3)box(x,y+a+2,1,a*.23,p[7]+'47');
        }
      }
      if(j>1&&R()>.22)pine(x,y+2,R()*H*.019+2,p[9+j]);
    }
    if(j<3)wash(horizon-H*.12,horizon,['#00000000',p[6]+'23']);
  });
  wash(horizon,H,[p[17],p[16],p[11],p[13]]);
  for(let i=0;i<W*1.4;i++){
    const y=R()*(H-horizon);
    box(R()*W,horizon+y,1+R()*(4+y*.21),1,p[R()>.4?11:6]+'36');
  }
  const shore=layer();
  for(let j=0;j<3;j++){
    for(const side of [-1,1]){
      const end=sx+side*W*[.045,.12,.195][j];
      for(let x=0;x<W;x++){
        const d=side*(x-end)/W;if(d<0)continue;
        const y=round(horizon+(j*.052+.018)*H-H*(d*(side===1?.43:.68)+noise(x,28,j)*.026));
        const base=round(horizon+H*(.01+j*.046+Math.sqrt(d)*.08)+sin(x/17)*1.4);
        box(x,y,1,base-y,p[12+j]);
        if(R()>.42)pine(x,y+2,2+R()*H*(.012+j*.011+d*.09),p[12+j]);
        if(R()>.6)box(x,base+1+R()*4,1+R()*6,1,p[j+12]+'aa');
      }
    }
  }
  const ground=layer();
  const towerY=round(H*(compact?.54:mobile?.365:.542)),floor=round(H*(mobile?.58:.777));
  const scale=Math.min(H/410,W/390)*(compact?.82:1);
  const X=n=>round(tx+n*scale),Y=n=>round(towerY+n*scale);
  const dark=p[15],rail=p[14],wood=p[13];
  const beam=(x,y,u,v,color,b=1)=>line(X(x),Y(y),X(u),Y(v),color,Math.max(1,round(b*scale)));
  const rect=(x,y,w,h,color)=>box(X(x),Y(y),Math.max(1,round(w*scale)),Math.max(1,round(h*scale)),color);
  const lamp=mode===1?'#ffcb7d':'#ffb060';
  // Timber lookout, deck, cross-braced legs and exterior stairs.
  for(const x of [-26,-15,17,25]){
    line(X(x),Y(8),X(x*1.26),floor+6,dark,Math.max(2,round(4*scale)));
  }
  for(let j=0;j<2;j++){
    const y=13+j*39;
    beam(-27,y,27,y,rail,3);beam(-26,y,28,y+39,dark,2);beam(26,y,-28,y+39,dark,3);
    beam(24,y,-24,y+39,wood,1);
  }
  for(let j=0;j<3;j++){
    const y=10+j*27,a=j%2?-26:0,b=j%2?0:-26;
    beam(a,y,b,y+27,rail,3);
    for(let i=0;i<=9;i++){const x=a+(b-a)*i/9;rect(x-2,y+i*3,6,2,dark);if(i%3===0)rect(x,y+i*3-7,1,7,rail);}
    beam(a,y-7,b,y+20,rail);
  }
  rect(-35,0,71,8,dark);rect(-37,-1,74,2,rail);
  rect(-26,-27,51,27,wood);rect(-26,-24,14,24,rail);rect(-10,-23,34,20,'#71355a');
  for(let j=0;j<6;j++){
    rect(-9+j*5.5,-21,4.6,13,j===4?'#ffe399':lamp);
    rect(-9+j*5.5,-21,4.6,4,'#fff4bb');rect(-9+j*5.5,-12,4,3,'#ff863f');
  }
  rect(-23,-20,7,9,'#b85e52');rect(-22,-19,5,7,lamp);rect(-20,-19,1,7,rail);
  rect(-26,-16,52,1,wood);rect(-25,-7,51,7,rail);
  for(let i=0;i<10;i++){rect(-34+i*7.6,-8,1,9,dark);}
  rect(-36,-9,72,2,dark);rect(-36,-5,72,1,dark);
  for(let j=0;j<13;j++){
    const a=j*1.95;
    rect(-7-a,-39+j,14+a*2,2,j<3?wood:rail);rect(-6+a,-39+j,13,1,p[10]);
  }
  rect(-33,-27,66,4,dark);rect(-24,-42,5,13,rail);rect(-25,-43,7,2,dark);
  rect(4,-60,1,23,dark);rect(1,-52,7,1,dark);beam(4,-51,-9,-36,rail);
  rect(31,-35,2,36,dark);rect(29,-36,6,2,dark);
  for(let i=0;i<2;i++){
    const a=X(32),b=X(102),y=Y(-32+i*4);
    for(let x=a;x<b;x++){const t=(x-a)/(b-a);box(x,y+scale*(77*t+18*sin(t*pi)),1,1,rail);}
  }
  rect(100,39,3,56,rail);rect(96,43,12,2,dark);
  for(let x=0;x<W;x++){
    const k=x/W;
    const y=round(floor+H*(.36*Math.max(0,(k-.2)*3)-.14*Math.max(0,(.18-k)*5)+noise(x,18,6)*.035+noise(x,4,9)*.012));
    if(k<.5){
      box(x,y,1,H-y,dark);
      if(R()>.36)box(x,y-2-R()*4,1,R()*7+2,rail);
      if(R()>.73)box(x,y,1+R()*6,1,p[11]);
      if(x<tx-32*scale||x>tx+34*scale)if(R()>.91)pine(x,y+5,scale*(8+R()*45),dark,rail);
    }
    const z=H*(.876+.16*sin(k*5.4-1)+noise(x,21,4)*.04);
    if(k>.49)box(x,z,1,H-z,dark);
    if(compact&&k>.74){
      const base=round(floor+H*(Math.max(0,.827-k)*1.45+noise(x,20,8)*.035));
      box(x,base,1,H-base,dark);
      if(R()>.7)box(x,base-1,1,2,rail);
    }
  }
  for(let j=0;j<65;j++){
    const k=R();if(k>.1&&k<.57)continue;
    if(compact&&k>.55&&k<.92)continue;
    pine(k*W,H*1.06,H*(.13+R()*.42)*(.53+Math.abs(k-.5)),dark,rail);
  }
  for(const [x,y,h] of [[.008,.815,.51],[.049,.8,.36],[.079,.8,.277],[.103,.78,.21],[.282,.884,.2],[.305,.9,.14],[.364,1.055,.19],[.97,1,.51],[.93,.97,.38],[.997,.88,.57]]){
    if(!compact||x<.4)pine(x*W,y*H,h*H,dark,rail);
  }
  const sparks=Array.from({length:55},()=>[R()*W,H*(.68+R()*.32),R()*7,R()]);
  const ripples=Array.from({length:420},()=>[R(),R()-.5,R(),R()*5]);
  return time=>{
    g=c;c.imageSmoothingEnabled=false;c.drawImage(sky,0,0);
    for(const [x,y,a,b] of stars){
      if(Math.hypot(x-sx,y-sy)<rad+3)continue;
      g.globalAlpha=(.56+.38*sin(time*1.7+a))*(mode===2?.35:1);
      box(x,y,1,1,p[19]);
      if(b>.958){box(x-1,y,3,1,p[19]);box(x,y-2,1,5,p[19]);glow(x,y,5,'#fff4b465');}
    }
    g.globalAlpha=1;
    const pass=(time+1)%13;
    if(pass<1.6){
      const x=W*.49-pass*H*.24,y=H*(.04+pass*.13);
      for(let j=0;j<33;j++){g.globalAlpha=sin(pi*pass/1.6)*(1-j/33);box(x+j,y-j*.54,1,1,'#fff3da');}
      g.globalAlpha=1;
    }
    const shift=round((time*.8)%W);
    c.drawImage(clouds,shift,0);if(shift)c.drawImage(clouds,shift-W,0);
    c.drawImage(ridge,0,0);
    for(const [k,dx,b,t] of ripples){
      const a=sin(time*(1+b)+t);
      g.globalAlpha=(1-k*.84)*(.56+.43*a);
      box(sx+dx*rad*(.7+1.6*k)+sin(time+t)*3,horizon+k*(H-horizon),1+b*(2+k*9),1,p[b>.25?19:18]);
    }
    g.globalAlpha=1;c.drawImage(shore,0,0);
    for(let i=0;i<7;i++){
      const x=(W*.26+i*10+time*3.6)%(W+130)-30,y=H*.411-Math.abs(i-3)*3+sin(time*.65+i)*3;
      const wing=round(sin(time*4+i)*1.55);
      line(x-3,y+wing,x,y+1,p[12]);line(x,y+1,x+3,y+wing,p[12]);
    }
    c.drawImage(ground,0,0);
    g.globalCompositeOperation='screen';glow(tx,Y(-14),24*scale,'#ff762a65');
    const light=(.5+.45*sin(time*2));g.globalAlpha=light;
    glow(X(4),Y(-60),5,'#ff6956');box(X(4),Y(-60),1,2,'#ff7846');
    for(const [x,y,a,b] of sparks){
      g.globalAlpha=Math.max(0,sin(time*(.45+b)+a))*.95;
      const u=x+sin(time*.5+a)*9,v=y+sin(time*.8+a*2)*4;
      glow(u,v,3,'#ff963789');box(u,v,1,1,'#ffdd93');
    }
    g.globalCompositeOperation='source-over';g.globalAlpha=1;
  };
}

const scenes=['Shom','Tun','Tong'];
const icons={
  mail:'M4 5h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2Zm-1 2 9 6 9-6',
  lock:'M6 10h12q2 0 2 2v7q0 2-2 2H6q-2 0-2-2v-7q0-2 2-2zm1 0V7a5 5 0 1 1 10 0v3m-5 4v3',
  eye:'M2 12Q12-4 22 12 12 28 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  hide:'m3 3 18 18M9 5q7-2 13 7l-3 4m-3 2Q8 22 2 12l3-5',
  right:'M4 12h16m-7-7 7 7-7 7', up:'M5 19 19 5M6 5h13v13',left:'m15 6-6 6 6 6',next:'m9 6 6 6-6 6',
  teacher:'m2 9 10-5 10 5-10 5zM6 12v5q6 5 12 0v-5m4-3v7',
  home:'m3 10 9-7 9 7v9q0 2-2 2h-5v-7h-4v7H5q-2 0-2-2z',
  listening:'M3 16v-4a9 9 0 1 1 18 0v4M3 13h4v7H5q-2 0-2-2zm18 0h-4v7h2q2 0 2-2z',
  reading:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5Q17 3 12 6v14',
  writing:'m4 16 13-13 4 4-13 13-5 1zm10-10 4 4M13 21h8',
  vocab:'M4 4q0-1 2-1h13v14H6q-2 0-2 2V4zm0 15q0 2 2 2h13m-2-4v4M9 12l2.5-6 2.5 6m-4-2h3',
  live:'M4 5h11a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4q-2 0-2-2V7q0-2 2-2zm13 5 5-3v10l-5-3',
  homework:'M8 5H5q-1 0-1 2v12q0 2 2 2h12q2 0 2-2V7q0-2-2-2h-2M8 3h8v4H8zm0 11 3 3 5-6',
  studentwritings:'M5 2h10l4 4v15H5zm4 6h3m-3 4h6m-6 4h6',
  results:'M3 3v18h18M8 16v-5m5 5V5m5 11V9',
  profile:'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21a8 7 0 0 1 16 0',
  logout:'M10 3H5Q3 3 3 5v14q0 2 2 2h5m-1-9h12m-5-5 5 5-5 5',
  close:'M5 5l14 14M5 19 19 5',menu:'M3 6h18M3 12h18M3 18h18',
  play:'M7 4v16l13-8z',pause:'M8 5v14m8 0V5',
  mute:'M3 9h4l5-5v16l-5-5H3zm14 1 5 5m0-5-5 5',sound:'M3 9h4l5-5v16l-5-5H3zm13-1q4 4 0 8m3-11q7 7 0 14',
  sun:'M4 17h16m-13 3h10M7 14a5 5 0 1 1 10 0M2 13h2m16 0h2M12 3v2M4 6l2 2m12 0 2-2',
  moon:'M20 14A9 9 0 0 1 10 3a9 9 0 1 0 10 11ZM18 3v5m-2.5-2.5h5',
  dawn:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
  calendar:'M4 5h16v16H4zm0 5h16M8 3v4m8-4v4'
};
function Icon({id,size=20}){
  return <svg width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" viewBox="0 0 24 24"><path d={icons[id]}/></svg>;
}
function Brand(){
  return <span className="brand"><svg width="46" height="40" viewBox="0 0 46 40" aria-hidden="true">
    <path fill="var(--sun)" d="M24 4h7v2h4v3h2v4h2v6h-3v3h-5v-3h-3v-3h-4v-3h-4v-3h-2V8h3V6h3z"/>
    <path fill="currentColor" d="M1 32h3v-4h3v-4h3v-4h3v-4h3v-4h5v4h3v4h3v4h3v-3h4v3h3v4h3v4h4v4H1z"/>
    <path fill="#56518a" d="M10 34h4v-4h3v-4h3v-5h2v4h3v4h3v3h4v2z"/>
    <path fill="var(--sun)" d="M5 6h2V3h2v3h3v2H9v3H7V8H5z"/></svg>ISCO</span>;
}
function Owl(){
  return <svg className="owl" aria-hidden="true" viewBox="0 0 32 27" shapeRendering="crispEdges">
    <path fill="#685da0" d="M6 2h3v2h3v2h8V4h3V2h3v11h2v8h-3v3h-4v1H11v-1H7v-3H4v-8h2z"/>
    <path fill="#b7a4fc" d="M7 4h2v2h3v1h8V6h3V4h2v8h1v8h-2v2H8v-2H6v-8h1z"/>
    <path fill="#8174b9" d="M5 15h3v3h2v4H7v-2H5zm22 0h-3v3h-2v4h3v-2h2z"/>
    <path fill="#fef2da" d="M8 9h6v1h4V9h6v2h1v5h-2v2h-2v4H11v-4H9v-2H7v-5h1z"/>
    <g className="blinks" fill="#211f43"><path d="M10 11h4v5h-4zm8 0h4v5h-4z"/><path fill="white" d="M10 11h2v2h-2zm8 0h2v2h-2z"/></g>
    <path fill="#ffb260" d="M14 15h4v2h-1v1h-2v-1h-1zM9 24h5v2H9zm9 0h5v2h-5z"/>
    <path fill="#514985" d="M3 12V8h2V5h2V3h3V1h12v2h3v2h2v3h2v4h-2V9h-2V6h-3V4H10v2H7v3H5v3z"/>
    <path fill="#ffb362" d="M2 11h4v8H2v-2H1v-4h1zm24 0h4v2h1v4h-1v2h-4zM10 1h12v2H10z"/>
    <path fill="#ffe8b6" d="M2 12h2v4H2zm25 0h2v4h-2z"/></svg>;
}
function Landscape({mode,motion,compact=false}){
  const ref=useRef(null),clock=useRef(0),lastMode=useRef(mode);
  useEffect(()=>{
    const el=ref.current;
    let paint,raf,last=0,inside=true,w=0,h=0,previous;
    // Reveal the new sky in pixel-sized bands following the contours of a wave.
    if(motion&&lastMode.current!==mode){
      previous=document.createElement('canvas');
      previous.width=el.width;previous.height=el.height;
      previous.getContext('2d').drawImage(el,0,0);
    }
    lastMode.current=mode;
    const begin=clock.current;
    function draw(){
      paint(clock.current);
      if(!previous)return;
      const t=(clock.current-begin)/.76;
      if(t>=1){previous=null;return;}
      const ctx=el.getContext('2d'),W=el.width,H=el.height;
      ctx.save();ctx.beginPath();
      for(let y=0;y<H;y+=6){
        const u=1.2*t-.11+.06*Math.sin(y/35+3*t)+.04*Math.cos(y*12.7);
        const x=Math.max(0,Math.min(W,6*Math.round(W*u/6)));
        ctx.rect(x,y,W-x,6);
      }
      ctx.clip();ctx.drawImage(previous,0,0,W,H);ctx.restore();
    }
    function tick(now){
      if(!inside||document.hidden||!paint)return;
      if(now-last>53){
        clock.current+=Math.min(.1,(now-last)/1000);last=now;draw();
      }
      if(motion)raf=requestAnimationFrame(tick);
    }
    function restart(){
      cancelAnimationFrame(raf);
      if(!inside||document.hidden||!el.clientWidth)return;
      if(w!==el.clientWidth||h!==el.clientHeight){
        w=el.clientWidth;h=el.clientHeight;paint=createValley(el,mode,compact);
      }
      draw();if(motion)raf=requestAnimationFrame(tick);
    }
    const observer=new ResizeObserver(restart);
    const view=new IntersectionObserver(([entry])=>{inside=entry.isIntersecting;restart();});
    observer.observe(el);view.observe(el);document.addEventListener('visibilitychange',restart);
    restart();
    return ()=>{observer.disconnect();view.disconnect();cancelAnimationFrame(raf);document.removeEventListener('visibilitychange',restart);};
  },[mode,motion,compact]);
  return <canvas ref={ref} className="valley" aria-hidden="true"/>;
}
function startAudio(){
  const ctx=new (window.AudioContext||window.webkitAudioContext)();
  const master=ctx.createGain();master.gain.value=.0001;master.gain.linearRampToValueAtTime(.22,ctx.currentTime+2);master.connect(ctx.destination);
  const buffer=ctx.createBuffer(1,ctx.sampleRate*6,ctx.sampleRate),wave=buffer.getChannelData(0);
  let s=0;
  for(let i=0;i<wave.length;i++){s=.97*s+.025*(Math.random()*2-1);wave[i]=s;}
  const wind=ctx.createBufferSource();wind.buffer=buffer;wind.loop=true;wind.connect(master);wind.start();
  let seq=0;
  function ring(){
    const at=ctx.currentTime,f=[293.66,440,587.33,659.25,493.88,440,369.99,293.66,220,329.63,440,493.88][seq++%12];
    for(const n of [1,2]){
      const a=ctx.createOscillator(),b=ctx.createGain();
      a.frequency.value=f*n;b.gain.value=.00001;b.gain.exponentialRampToValueAtTime(.105/(n*n),at+.14);
      b.gain.exponentialRampToValueAtTime(.00001,at+5);
      a.connect(b);b.connect(master);a.start();a.stop(at+5.2);
    }
  }
  ring();const timer=setInterval(ring,1850);
  return ()=>{clearInterval(timer);master.gain.cancelScheduledValues(ctx.currentTime);master.gain.setTargetAtTime(0,ctx.currentTime,.08);setTimeout(()=>ctx.close(),480);};
}
function Radio(){
  const [sound,toggle]=useState(false),audio=useRef(null);
  useEffect(()=>()=>audio.current?.(),[]);
  const label=sound?'Ovozni o‘chirish':'Tabiat ovozi va musiqa';
  return <button className="circle" aria-label={label} title={label} aria-pressed={sound} onClick={()=>{
    if(sound){audio.current?.();audio.current=null;}else{audio.current=startAudio();}
    toggle(!sound);
  }}><Icon id={sound?'sound':'mute'}/></button>;
}
function Motion({motion,flip}){
  const label=motion?'Animatsiyani to‘xtatish':'Animatsiyani yoqish';
  return <button className="circle" title={label} aria-label={label} onClick={flip}><Icon id={motion?'pause':'play'} size={18}/></button>;
}
function TimePicker({mode,change}){
  return <div className="scenes" aria-label="Manzara">
    {scenes.map((title,i)=><button key={i} type="button" aria-label={title} title={title} aria-pressed={i===mode} onClick={()=>change(i)}>
      <Icon id={['sun','moon','dawn'][i]} size={18}/>{i===mode&&<span>{title}</span>}
    </button>)}
  </div>;
}
function Entrance({mode,motion,flip,change}){
  const [form,switchTo]=useState('login'),[name,setName]=useState(''),[email,setEmail]=useState(''),[pass,setPass]=useState('');
  const [pending,setPending]=useState(false),[error,setError]=useState(''),[info,note]=useState(''),[show,reveal]=useState(false);
  const register=form==='register',teacher=form==='teacher',reset=form==='reset';
  function go(m){switchTo(m);setError('');note('');reveal(false);setPass('');}
  async function submit(e){
    e.preventDefault();if(pending)return;
    setError('');note('');setPending(true);
    try{
      const addr=teacher?'aisha.isco.teacher@gmail.com':email.trim();
      if(reset){
        await sendPasswordResetEmail(auth,addr);note('Hisob mavjud bo‘lsa, emailga tiklash havolasi yuboriladi.');
      }else if(register){
        if(!name.trim()){setError('Ismingizni kiriting.');return;}
        const cred=await createUserWithEmailAndPassword(auth,addr,pass);
        await updateProfile(cred.user,{displayName:name.trim()});
        await setDoc(doc(db,'users',cred.user.uid),{name:name.trim(),role:'student',email:addr,createdAt:serverTimestamp()});
      }else await signInWithEmailAndPassword(auth,addr,pass);
    }catch(err){
      setError(({'auth/invalid-email':'Email manzilini tekshiring.','auth/network-request-failed':'Internet aloqasini tekshiring.','auth/too-many-requests':'Birozdan keyin qayta urining.','auth/weak-password':'Kamida 6 belgili parol tanlang.','auth/email-already-in-use':'Bu email bilan hisob ochilgan.'})[err.code]||(reset||register?'Amal bajarilmadi. Qayta urinib ko‘ring.':teacher?'Parolni tekshiring.':'Email yoki parol noto‘g‘ri.'));
    }finally{setPending(false);}
  }
  return <div className="entry">
    <div className="backdrop"><Landscape mode={mode} motion={motion}/></div>
    <header className="entryTop"><div className="signature"><Brand/><span>IELTS</span></div>
      <div className="switches"><Radio/><Motion motion={motion} flip={flip}/></div>
    </header>
    <main className="loginWrap">
      <div className="entryCard">
        <form onSubmit={submit} key={form} className="sheet">
          <div className="hello"><h1>{register?'Hisob ochish':teacher?'Ustoz kabineti':reset?'Parolni tiklash':'Xush kelibsiz!'}</h1><Owl/></div>
          <p>{register?'Mashqlarni boshlash uchun ro‘yxatdan o‘ting.':teacher?'Darslarni boshqarish uchun parolingizni kiriting.':reset?'Hisobingizga bog‘langan emailni kiriting.':'Mashqlarni davom ettirish uchun hisobingizga kiring.'}</p>
          <fieldset disabled={pending}>
            {register&&<label>Ism va familiya<span className="field"><Icon id="profile"/><input required autoComplete="name" maxLength="80" placeholder="To‘liq ismingiz" value={name} onChange={e=>setName(e.target.value)}/></span></label>}
            {!teacher&&<label>Email<span className="field"><Icon id="mail"/><input type="email" required autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="ism@example.com"/></span></label>}
            {!reset&&<div>
              <div className="labelRow"><label htmlFor="entry-password">Parol</label>
                {form==='login'&&<button className="plain" type="button" onClick={()=>go('reset')}>Parolni unutdingizmi?</button>}
              </div>
              <span className="field"><Icon id="lock"/><input id="entry-password" type={show?'text':'password'} required minLength={register?6:1} autoComplete={register?'new-password':'current-password'} placeholder={register?'Kamida 6 ta belgi':'••••••••'} value={pass} onChange={e=>setPass(e.target.value)}/>
                <button type="button" aria-label={show?'Parolni yashirish':'Parolni ko‘rsatish'} onClick={()=>reveal(!show)}><Icon id={show?'hide':'eye'} size={19}/></button>
              </span>
            </div>}
            {(error||info)&&<div role="status" className={error?'fault':'success'}>{error||info}</div>}
            <button type="submit" className="action">{pending?'Kuting…':register?'Ro‘yxatdan o‘tish':reset?'Havola yuborish':'Kirish'}<Icon id="right"/></button>
          </fieldset>
          <div className="join">{form==='login'?'Hisobingiz yo‘qmi? ':register?'Hisobingiz bormi? ':''}<button disabled={pending} type="button" className="plain" onClick={()=>go(form==='login'?'register':'login')}>{form==='login'?'Ro‘yxatdan o‘tish':'Kirishga qaytish'}</button></div>
          {form==='login'&&<><div className="divide">yoki</div><button className="teacherBtn" type="button" disabled={pending} onClick={()=>go('teacher')}><Icon id="teacher" size={22}/>Ustoz sifatida kirish</button></>}
        </form>
      </div>
    </main>
    <div className="sceneDock"><TimePicker mode={mode} change={change}/></div>
  </div>;
}

const modules=[
  ['listening','Listening','Audio testlar','#88ddff','#375586','#151f3d'],
  ['reading','Reading','Matn va savollar','#a8efcb','#357578','#112c35'],
  ['writing','Writing','Task 1 va Task 2','#ffca88','#995846','#34202e'],
  ['vocab','Vocabulary','So‘zlar va mashqlar','#d5b4ff','#7354b9','#241b44']
];
const labels={home:'Bosh sahifa',live:'Jonli dars',results:'Natijalar',studentwritings:'Yozma ishlar',profile:'Profilim',homework:'Uy vazifalari',...Object.fromEntries(modules.map(([id,title])=>[id,title]))};
function PixelArt({kind}){
  const art={
    listening:<>
      <path fill="var(--lo)" d="M4 14V9h3V6h3V4h12v2h3v3h3v5h2v10h-4v3h-6V14h5v-4h-3V8H10v2H7v4h5v13H6v-3H2V14z"/>
      <path fill="currentColor" d="M4 13V8h2V6h2V4h3V2h10v2h3v2h2v2h2v5h-3V9h-2V7h-3V6h-8v1H9v2H7v4zM6 14h5v11H6zM21 14h5v11h-5zM2 16h3v6H2zM27 16h3v6h-3z"/>
      <path fill="#fff" d="M11 2h8v1h-8zM6 14h4v2H7v3H6zM21 14h4v2h-4z"/>
      <path className="notes" fill="#fecc90" d="M14 13h4v2h-2v5h-4v-3h2zM28 2h3v1h-1v4h-3V5h1z"/>
    </>,
    reading:<>
      <path fill="var(--lo)" d="M1 7h11v2h8V7h11v19h-9v1h-4v2h-4v-2h-4v-1H1z"/>
      <path fill="currentColor" d="M2 6h9v1h3v2h4V7h3V6h9v18H20v1h-3v2h-2v-2h-3v-1H2z"/>
      <path fill="#fff5d9" d="M4 4h7v1h3v2h1v16h-2v-1h-3v-1H4zM17 7h1V5h3V4h7v17h-7v1h-2v1h-2z"/>
      <path fill="#bdac9c" d="M6 8h6v1H6zM6 11h7v1H6zM6 14h6v1H6zM6 17h4v1H6zM19 10h7v1h-7zM19 13h7v1h-7zM19 16h5v1h-5z"/>
      <path fill="#ff896c" d="M22 4h4v11h-1v-1h-2v1h-1z"/>
    </>,
    writing:<>
      <path fill="var(--lo)" d="M3 6h19v23H3z"/>
      <path fill="#f1d1b2" d="M4 4h18v22H4z"/><path fill="#fff2d6" d="M5 3h16v21H5z"/>
      <path fill="#b98872" d="M7 7h10v2H7zM7 12h8v1H7zM7 15h6v1H7zM7 18h4v1H7z"/>
      <g className="pencil" transform="rotate(40 21 13)">
        <path fill="#7c414d" d="M18 2h7v19h-2v3h-1v2h-2v-3h-1v-2h-1z"/>
        <path fill="currentColor" d="M18 7h5v13h-5z"/><path fill="#fff0be" d="M18 6h7v2h-7zm0 13h7v2h-2v2h-3v-2h-2zM18 8h2v11h-2z"/>
        <path fill="#ff917b" d="M18 2h6v4h-6z"/>
      </g>
    </>,
    vocab:<>
      <path fill="var(--lo)" d="M1 10h3V8h4V6h4V4h5v4h7v20H8v-3H6v-4H4v-4H2z"/>
      <path fill="currentColor" d="M2 9h4V7h5V5h5V3h4v4h2v3h2v9h-6v2h-5v2H8v-3H6v-4H4v-4H2z"/>
      <path fill="#f6eaff" d="M5 10h4V8h4V6h4v2h-3v2h-4v2H5zM12 8h17v20H12z"/>
      <path fill="var(--lo)" d="M12 9h18v20H12z"/>
      <path fill="#e4cbff" d="M13 9h16v18H13z"/>
      <path fill="#614697" d="M16 23v-6h2v-4h5v2h2v2h1v6h-3v-3h-4v3zm3-5h4v-1h-1v-2h-2v2h-1z" fillRule="evenodd"/>
    </>
  };
  return <svg viewBox="0 0 32 32" className="pixelArt" shapeRendering="crispEdges" aria-hidden="true">{art[kind]}</svg>;
}
function paintProps(id){
  const m=modules.find(a=>a[0]===id);
  return m?{'--hi':m[3],'--lo':m[4],'--deep':m[5]}:{'--hi':'var(--sun)','--lo':'#775478','--deep':'var(--surface)'};
}
function useStudy(uid){
  const [tasks,setTasks]=useState(null),[log,record]=useState({});
  useEffect(()=>{
    const stop=onSnapshot(query(collection(db,'homework'),orderBy('createdAt','desc'),limit(3)),
      snap=>setTasks(snap.docs.map(d=>({...d.data(),id:d.id}))),()=>setTasks(false));
    const subs=['listening_results','reading_results','writing_entries'].map(key=>
      onSnapshot(query(collection(db,key),where('userId','==',uid)),snap=>{
        const rows=snap.docs.map(d=>d.data()).filter(d=>d.status!=='blocked')
          .map(d=>(d.updatedAt||d.createdAt)?.toDate?.()).filter(Boolean);
        record(prev=>({...prev,[key]:rows}));
      },()=>record(prev=>({...prev,[key]:false}))));
    return ()=>{stop();subs.forEach(fn=>fn());};
  },[uid]);
  return {tasks,log};
}
const shortDay = d=>['Ya','Du','Se','Cho','Pa','Ju','Sha'][d.getDay()];
function Week({log,navigate}){
  const values=Object.values(log),ready=values.length===3,failed=values.some(x=>x===false);
  const dates=values.filter(Boolean).flat();
  const days=Array.from({length:7},(_,i)=>{
    const d=new Date();d.setDate(d.getDate()-6+i);
    return {d,count:dates.filter(t=>t.toDateString()===d.toDateString()).length};
  });
  const peak=Math.max(5,...days.map(day=>day.count));
  const total=days.reduce((sum,d)=>sum+d.count,0);
  return <section className="summary week">
    <div className="rowTitle"><h2>Faolligim</h2><button className="panelLink" onClick={()=>navigate('profile')}>Profil <Icon id="right" size={16}/></button></div>
    {failed?<p className="notice">Natijalarni yuklab bo‘lmadi.</p>:!ready?<p className="notice">Yuklanmoqda…</p>:<>
      <div className="weekhead"><b>{total} ta test</b><span>Oxirgi 7 kunda</span></div>
      <div className="histogram">
        {days.map(({d,count},i)=><div key={i} title={d.toLocaleDateString('uz-UZ')+' · '+count+' ta test'} className={i===6?'today':''}>
          <span className="bars" aria-label={count+' ta test'}>{Array.from({length:5},(_,k)=><i key={k} className={k<Math.ceil(5*count/peak)?'lit':''} style={{'--i':k+i}}/>)}</span>
          <small>{i===6?'Bugun':shortDay(d)}</small>
        </div>)}
      </div>
      <small>Har bir testning oxirgi urinishi hisoblanadi.</small>
    </>}
  </section>;
}
function Home({user,name,navigate,mode,motion,teacher}){
  const {tasks,log}=useStudy(user.uid);
  const d=new Date(),h=d.getHours();
  const dayName=['Yakshanba','Dushanba','Seshanba','Chorshanba','Payshanba','Juma','Shanba'][d.getDay()];
  const monthName=['yanvar','fevral','mart','aprel','may','iyun','iyul','avgust','sentabr','oktabr','noyabr','dekabr'][d.getMonth()];
  const date=dayName+', '+d.getDate()+'-'+monthName;
  const greeting=h<5?'Xayrli tun':h<12?'Xayrli tong':h<17?'Xayrli kun':'Xayrli kech';
  return <>
    <section className="welcome">
      <Landscape mode={mode} motion={motion} compact/>
      <div className="beacon">
        <div className="now"><Icon id="calendar" size={17}/>{date}</div>
        <h1>{greeting}, <span>{name.split(' ')[0]}!</span></h1>
        <button className="liveLink" onClick={()=>navigate('live')}><Icon id="live"/>{teacher?'Darsni boshqarish':'Jonli dars'}<Icon id="right" size={17}/></button>
      </div>
    </section>
    <div className="rowTitle titleSpace"><h2>IELTS mashqlari</h2></div>
    <div className="moduleGrid">
      {modules.map(([id,title,subtitle],i)=><button key={id} onClick={()=>navigate(id)} className="module" style={{...paintProps(id),'--i':i}}>
        <span className="glint"/><span className="halo"/><PixelArt kind={id}/>
        <span className="jump"><Icon id="up" size={19}/></span>
        <strong>{title}</strong><small>{subtitle}</small>
      </button>)}
    </div>
    <div className="panels">
      <section className="summary">
        <div className="rowTitle"><h2>Uy vazifalari</h2><button className="panelLink" onClick={()=>navigate('homework')}>Barchasi <Icon id="right" size={16}/></button></div>
        {tasks?.length?tasks.map(t=><button key={t.id} onClick={()=>navigate('homework')} className="taskRow">
          <span className="taskGlyph"><Icon id="homework"/></span><span className="taskText"><strong>{t.title||t.text||'Vazifa'}</strong>
          <small>{t.date||t.createdAt?.toDate?.().toLocaleDateString('uz-UZ')}</small></span><Icon id="next" size={17}/>
        </button>):<div className="notice"><Owl/>{tasks===null?'Yuklanmoqda…':tasks===false?'Vazifalarni yuklab bo‘lmadi.':'Hozircha vazifa yo‘q.'}</div>}
      </section>
      <Week log={log} navigate={navigate}/>
    </div>
  </>;
}
function PageHeading({page,teacher}){
  const skill=modules.some(m=>m[0]===page);
  const desc={listening:'Audioni tinglang va savollarga javob bering.',reading:'Matnni o‘qing va savollarga javob bering.',writing:'Task 1 va Task 2 javoblaringiz ustozga yuboriladi.',vocab:'Yangi so‘zlarni toping va kartochkalarda takrorlang.',homework:'Ustoz bergan topshiriqlar va dars materiallari.',studentwritings:teacher?'Javoblarni o‘qing, Word faylini yuklab oling va fikr bildiring.':'O‘quvchilarning Task 1 va Task 2 javoblari.',live:'Ekran namoyishi va yozib olingan darslar.',results:'Listening va Reading bo‘yicha oxirgi javoblar.',profile:'Shaxsiy ma’lumotlar va test natijalari.'};
  return <div className="chapter">
    <div><span>{skill?'IELTS Academic':page==='results'||page==='studentwritings'?'Ustoz kabineti':'ISCO IELTS'}</span>
      <h1>{labels[page]}</h1><p>{desc[page]}</p></div>
    <div className="chapterArt">{skill?<PixelArt kind={page}/>:<Icon id={page} size={48}/>}<span className="glint"/></div>
  </div>;
}

function readPref(key,fallback){
  try{return window.localStorage.getItem('isco-'+key)??fallback;}catch{return fallback;}
}
function savePref(key,value){
  try{window.localStorage.setItem('isco-'+key,String(value));}catch{}
}
function Rail({teacher,admin,open,onAdmin,onExit,close,page,navigate}){
  const groups=[
    ['Asosiy',['home','live','homework']],
    ['IELTS',modules.map(m=>m[0])],
    ['Ustoz',[...(teacher?['results']:[]),...(teacher||admin?['studentwritings']:[])]]
  ];
  const item=id=><button type="button" key={id} className="navitem" onClick={()=>navigate(id)} aria-current={page===id?'page':undefined}>
    <Icon id={id}/>{labels[id]}</button>;
  return <>
    {open&&<button type="button" aria-label="Menyuni yopish" className="shade" onClick={close}/>}
    <aside className={'rail'+(open?' revealed':'')} aria-label="Menyu">
      <div className="railhead"><button onClick={()=>navigate('home')} aria-label="ISCO bosh sahifa"><Brand/></button>
        <button className="onPhone" onClick={close} aria-label="Yopish"><Icon id="close"/></button></div>
      <nav>{groups.map(([title,items])=>items.length?<div key={title} className="navgroup">
        <h2>{title}</h2>{items.map(item)}
      </div>:null)}</nav>
      <div className="railend">
        {admin&&<button type="button" className="navitem" onClick={onAdmin}><Icon id="teacher"/>Admin paneli</button>}
        {item('profile')}
        <button type="button" className="navitem logout" onClick={onExit}><Icon id="logout"/>Chiqish</button>
      </div>
    </aside>
    <nav className="dock" aria-label="Tezkor menyu">{['home','live','homework','profile'].map((id,i)=>
      <button key={id} className="dockbtn" onClick={()=>navigate(id)} aria-current={page===id?'page':undefined}>
        <Icon id={id} size={21}/>{['Asosiy','Dars','Vazifalar','Profil'][i]}
      </button>)}<button className="dockbtn" onClick={()=>navigate('menu')} aria-label="Barcha bo‘limlar"><Icon id="menu"/>Menyu</button></nav>
  </>;
}

// This identifies which help to display. It is not proof of an exam session.
const sebClient=/\bSEB\b|SafeExamBrowser/i.test(navigator.userAgent);
const windowsPC=/Windows NT/i.test(navigator.userAgent);
async function createLessonProfile(passphrase){
  // SEB uses a hexadecimal SHA-256 quit verifier in its session plist.
  const encoder=new TextEncoder();
  const digest=await window.crypto.subtle.digest('SHA-256',encoder.encode(passphrase));
  const verifier=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('').toUpperCase();
  const settings={
    sebConfigPurpose:0,startURL:'https://isco-ielts.vercel.app/',browserViewMode:1,
    allowQuit:true,hashedQuitPassword:verifier,quitURL:'',allowReconfiguration:false,
    createNewDesktop:true,killExplorerShell:false,enableBrowserWindowToolbar:false,
    showTaskBar:true,showSideMenu:false,showReloadButton:false,showTime:true,
    audioMute:false,allowAudioCapture:false,allowVideoCapture:false,allowWlan:false,
    enableStartMenu:false,enableAltTab:false,enableAltF4:false,enableAltEsc:false,
    enableCtrlEsc:false,enableChromeNotifications:false,allowBrowsingBackForward:false,
    newBrowserWindowByLinkPolicy:0,newBrowserWindowByScriptPolicy:0,
    newBrowserWindowByLinkBlockForeign:true,newBrowserWindowByScriptBlockForeign:true,
    allowDownUploads:false,allowDownloads:false,allowUploads:false,
    URLFilterEnable:true,URLFilterEnableContentFilter:false,
    URLFilterRules:[{active:true,action:1,regex:true,expression:'^https://isco-ielts\\.vercel\\.app(:443)?([/?#].*)?$'}]
  };
  function plist(v){
    if(Array.isArray(v))return '<array>'+v.map(plist).join('')+'</array>';
    if(typeof v==='object')return '<dict>'+Object.entries(v).map(([k,item])=>'<key>'+k+'</key>'+plist(item)).join('')+'</dict>';
    if(typeof v==='boolean')return v?'<true/>':'<false/>';
    if(typeof v==='number')return '<integer>'+v+'</integer>';
    return '<string>'+v.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')+'</string>';
  }
  const xml='<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">\n<plist version="1.0">'+plist(settings)+'</plist>';
  async function gz(parts){
    const stream=new Blob(parts).stream().pipeThrough(new window.CompressionStream('gzip'));
    return new Response(stream).arrayBuffer();
  }
  return new Blob([await gz(['plnd',await gz([xml])])],{type:'application/seb'});
}
function WindowsLesson({teacher,box,ordinary}){
  const [editor,showEditor]=useState(false),[message,tell]=useState(''),[busy,setBusy]=useState(false);
  function reset(){showEditor(false);tell('');}
  async function prepare(e){
    e.preventDefault();
    if(busy)return;
    const form=e.currentTarget,code=form.elements.newCode,confirm=form.elements.confirmCode;
    if(code.value!==confirm.value){tell('Ikkala parol bir xil bo‘lishi kerak.');confirm.focus();return;}
    setBusy(true);tell('');
    try{
      const data=createLessonProfile(code.value);
      form.reset();
      const blob=await data;
      if(!form.isConnected||!box.current?.open)return;
      const url=URL.createObjectURL(blob),link=document.createElement('a');
      link.download='ISCO-Windows.seb';link.href=url;
      form.appendChild(link);link.click();link.remove();
      setTimeout(()=>URL.revokeObjectURL(url),30000);
      tell('Fayl tayyor. Avval bitta Windows kompyuterida ochib, Ctrl + Q orqali chiqishni sinang.');
    }catch{tell('Fayl yaratilmadi. Chrome yoki Edge brauzerini yangilab ko‘ring.');}
    finally{setBusy(false);}
  }
  return <dialog className="exitDialog winGuide" ref={box} aria-labelledby="modeHeading" onClose={reset}>
    <div className="winTop"><span>ISCO · WINDOWS 11</span><button type="button" aria-label="Yopish" onClick={()=>box.current.close()}>×</button></div>
    {sebClient?<><h2 id="modeHeading">SEB’dan chiqish</h2><p><kbd>Ctrl + Q</kbd> tugmalarini bosing. Ochilgan oynada ustoz chiqish parolini kiritadi.</p></>:
    editor&&teacher?<form onSubmit={prepare} autoComplete="off">
      <h2 id="modeHeading">Sinf uchun yangi profil</h2>
      <p>Bu parol shu fayl bilan ochilgan darsdan chiqishda so‘raladi. Akkaunt parolini ishlatmang.</p>
      <label htmlFor="newCode">Yangi chiqish paroli</label>
      <input type="password" name="newCode" id="newCode" minLength={8} maxLength={128} required autoComplete="new-password"/>
      <label htmlFor="confirmCode">Parolni takrorlang</label>
      <input type="password" name="confirmCode" id="confirmCode" minLength={8} maxLength={128} required autoComplete="new-password"/>
      <p>Profil shu qurilmada yaratiladi. Faylni faqat sinfingizga bering. Avvalgi fayllar o‘zgarmaydi.</p>
      <p role="status">{message}</p>
      <div><button type="button" onClick={reset}>Ortga</button><button type="submit" disabled={busy}>.seb faylini olish</button></div>
    </form>:<>
      <h2 id="modeHeading">Himoyalangan dars</h2>
      <p>Safe Exam Browser (SEB) dars davomida ISCO’ni to‘liq ekranda ochadi va boshqa oynalarga o‘tishni cheklaydi.</p>
      <ol>
        <li>Avval ishlaringizni saqlang. Windows 11 kompyuteriga <a href="https://safeexambrowser.org/download_en.html" target="_blank" rel="noopener noreferrer">Safe Exam Browser</a>ni bir marta o‘rnating.</li>
        <li>Bildirishnomalarni vaqtincha o‘chirish uchun <b>Settings → System → Notifications</b> bo‘limida <b>Notifications</b>ni o‘chiring.</li>
        <li>Ustoz bergan <b>ISCO-Windows.seb</b> faylini ikki marta bosing va SEB ichida ISCO hisobingizga kiring.</li>
      </ol>
      <p className="winTip"><kbd>Ctrl + Q</kbd> orqali chiqishda ustoz paroli kerak. Faylni faqat roziligingiz bilan, ustoz yoningizda bo‘lganda oching.</p>
      {teacher&&<><p>Ustoz ekran ulashish uchun oddiy brauzerda qoladi. Profil o‘quvchilar uchun.</p>
        <button className="winPrimary" type="button" onClick={()=>showEditor(true)}>Sinf uchun profil yaratish</button></>}
      {(teacher||!windowsPC)&&<button className="winBasic" type="button" onClick={()=>{box.current.close();ordinary();}}>Oddiy to‘liq ekran · cheklovsiz</button>}
    </>}
  </dialog>;
}

// This only gates a UI preference. It grants no account or device privileges.
async function matchesFocusCode(value){
  const subtle=window.crypto.subtle;
  const key=await subtle.importKey('raw',new TextEncoder().encode(value),'PBKDF2',false,['deriveBits']);
  const salt=Uint8Array.from(atob('w/KaZQB9vB8cVHTG9bZFihbg0vs='),c=>c.charCodeAt(0));
  const bits=await subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt,iterations:600000},key,256);
  return btoa(String.fromCharCode(...new Uint8Array(bits)))==='H1KQRX6hrWoA6a9szGPHqYcFTAPNszJlNxCjGlH20Ns=';
}
function fullElement(){return document.fullscreenElement||document.webkitFullscreenElement;}
function releaseFocusScreen(){
  if(fullElement()!==document.documentElement)return;
  try{(document.exitFullscreen||document.webkitExitFullscreen)?.call(document)?.catch(()=>{});}catch{}
}
function FocusButton({active,onChange,teacher}){
  const guide=useRef(null);
  const openGuide=()=>guide.current.showModal();
  const protectedSetup=teacher||windowsPC||sebClient;
  const dialog=useRef(null),input=useRef(null);
  const [full,setFull]=useState(!!fullElement()),[error,report]=useState(''),[checking,check]=useState(false);
  const [notice,notify]=useState('');
  useEffect(()=>{
    const sync=()=>{setFull(!!fullElement());notify('');};
    document.addEventListener('fullscreenchange',sync);
    document.addEventListener('webkitfullscreenchange',sync);
    return ()=>{
      document.removeEventListener('fullscreenchange',sync);
      document.removeEventListener('webkitfullscreenchange',sync);
    };
  },[]);
  useEffect(()=>{
    if(!active)return;
    function shortcuts(e){
      if((e.ctrlKey||e.metaKey)&&!e.altKey&&['KeyP','KeyS','KeyO'].includes(e.code)&&e.cancelable)e.preventDefault();
    }
    document.addEventListener('keydown',shortcuts);
    return ()=>document.removeEventListener('keydown',shortcuts);
  },[active]);
  useEffect(()=>{
    if(!notice)return;
    const timer=setTimeout(()=>notify(''),8500);
    return ()=>clearTimeout(timer);
  },[notice]);
  async function enter(){
    onChange(true);notify('');
    if(fullElement())return;
    const root=document.documentElement;
    try{
      if(root.requestFullscreen)await root.requestFullscreen({navigationUI:'hide'});
      else await root.webkitRequestFullscreen();
    }catch{
      const touch=/Android|iPhone|iPad/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
      const shortcut=/Mac/i.test(navigator.platform)?'Fn + F':'F11';
      notify('Dars rejimi shu oynada ishlayapti.'+(touch?'':' To‘liq ekran uchun '+shortcut+' tugmasini bosing.'));
    }
  }
  async function submit(e){
    e.preventDefault();
    if(checking)return;
    const form=dialog.current;
    const value=input.current.value;
    input.current.value='';check(true);report('');
    try{
      const valid=await matchesFocusCode(value);
      if(!form.isConnected||!form.open)return;
      if(!valid){report('Parol noto‘g‘ri. Qayta kiriting.');return;}
      form.close();onChange(false);releaseFocusScreen();notify('');
    }catch{report('Parol tekshirilmadi. Saytni HTTPS orqali oching.');}
    finally{check(false);if(form.open)input.current?.focus();}
  }
  function ask(){
    report('');input.current.value='';
    dialog.current.showModal();input.current.focus();
  }
  return <>
    <WindowsLesson teacher={teacher} box={guide} ordinary={enter}/>
    {!sebClient&&active&&!full&&<button className="focusBtn resumeScreen" onClick={enter} title="To‘liq ekranga qaytish" aria-label="To‘liq ekranga qaytish">
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5"/></svg>
    </button>}
    <button className="focusBtn" aria-pressed={active} onClick={sebClient?openGuide:active?ask:protectedSetup?openGuide:enter}
      title={sebClient?'SEB’dan chiqish':!active&&protectedSetup?'Windows 11 uchun himoyalangan dars':active?'Dars rejimini o‘chirish uchun parol kerak':'To‘liq ekran · Sayt musiqasi va animatsiyalar o‘chadi · Chiqish uchun parol kerak'}>
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {active?<><rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/></>:<><path d="M9 3H5a2 2 0 0 0-2 2v4m12-6h4a2 2 0 0 1 2 2v4M3 15v4a2 2 0 0 0 2 2h4m6 0h4a2 2 0 0 0 2-2v-4"/><circle cx="12" cy="12" r="4"/></>}
      </svg>{sebClient?'SEB · Chiqish':active?'Rejimdan chiqish':'Dars rejimi'}
    </button>
    {active&&notice&&<div className="focusNotice" role="status">{notice}<button aria-label="Yopish" onClick={()=>notify('')}>×</button></div>}
    <dialog ref={dialog} className="exitDialog" aria-labelledby="focusTitle" onClose={()=>{if(input.current)input.current.value='';report('');}}>
      <form onSubmit={submit} autoComplete="off">
        <h2 id="focusTitle">Dars rejimidan chiqish</h2>
        <label htmlFor="exitCode">Chiqish parolini kiriting</label>
        <input id="exitCode" type="password" required maxLength={128} autoComplete="off" ref={input} readOnly={checking} aria-invalid={!!error} aria-describedby="codeError"/>
        <div id="codeError" role="alert">{error}</div>
        <div><button type="button" onClick={()=>dialog.current.close()}>Bekor qilish</button>
          <button type="submit" disabled={checking}>{checking?'Tekshirilmoqda…':'Chiqish'}</button></div>
      </form>
    </dialog>
  </>;
}

export default function App(){
  const [basicFocus,setFocused]=useState(false);
  const focused=sebClient||basicFocus;
  function changeFocus(value){
    setFocused(value);
    try{
      if(value)sessionStorage.setItem('isco:focus',user.uid);
      else sessionStorage.removeItem('isco:focus');
    }catch{}
  }
  const [user,setUser]=useState(null),[userRole,setUserRole]=useState(null),[userProfile,setUserProfile]=useState(null);
  const [authLoading,setAuthLoading]=useState(true),[isAdmin,setIsAdmin]=useState(false);
  const [page,setPage]=useState('home'),[showAdminPanel,setShowAdminPanel]=useState(false),[sideOpen,setSideOpen]=useState(false);
  const [mode,setMode]=useState(()=>[0,1,2][Number(readPref('scene','0'))]||0);
  const [motion,setMotion]=useState(()=>readPref('motion',window.matchMedia('(prefers-reduced-motion: reduce)').matches?'off':'on')==='on');
  function change(next){savePref('scene',next);setMode(next);}
  function flip(){savePref('motion',motion?'off':'on');setMotion(!motion);}
  useEffect(()=>{
    let stopProfile;
    const unsub=onAuthStateChanged(auth,u=>{
      stopProfile?.();
      setIsAdmin(false);setShowAdminPanel(false);setSideOpen(false);
      setUserProfile(null);setUserRole(null);setPage('home');setUser(u);
      try{sessionStorage.removeItem('mb_admin');}catch{}
      if(!u){
        try{sessionStorage.removeItem('isco:focus');}catch{}
        setFocused(false);releaseFocusScreen();setAuthLoading(false);return;
      }
      try{setFocused(!(windowsPC&&!sebClient)&&sessionStorage.getItem('isco:focus')===u.uid);}catch{}
      setAuthLoading(true);
      u.getIdTokenResult().then(({claims})=>{
        if(auth.currentUser?.uid===u.uid)setIsAdmin(claims.admin===true);
      }).catch(()=>{});
      const apply=data=>{
        if(auth.currentUser?.uid!==u.uid)return;
        setUserRole(data?.role||'student');
        setUserProfile(data||{name:u.displayName||u.email?.split('@')[0]||'O‘quvchi'});
        setAuthLoading(false);
      };
      stopProfile=onSnapshot(doc(db,'users',u.uid),snap=>apply(snap.data()),()=>apply(null));
    });
    return ()=>{unsub();stopProfile?.();};
  },[]);
  useEffect(()=>{
    if(!sideOpen)return;
    function escape(e){if(e.key==='Escape')setSideOpen(false);}
    document.addEventListener('keydown',escape);
    return ()=>document.removeEventListener('keydown',escape);
  },[sideOpen]);
  useEffect(()=>{
    document.title=user?labels[page]+' · ISCO IELTS':'ISCO — IELTS';
    window.scrollTo({top:0,behavior:'instant'});
  },[page,user]);
  const navigate=p=>{
    if(p==='menu'){setSideOpen(true);return;}
    setPage(p);setSideOpen(false);
  };
  const isTeacher=userRole==='teacher';
  const canUploadHomework=isTeacher||isAdmin;
  const name=String(userProfile?.name||user?.displayName||user?.email?.split('@')[0]||'O‘quvchi').trim()||'O‘quvchi';
  return <div className="isco" data-mode={mode} data-focus={focused?'on':'off'} data-motion={!focused&&motion?'on':'off'}>
    <style>{themeCss}</style>
    {authLoading?<div role="status" className="loading"><Brand/><span>Yuklanmoqda…</span></div>:!user?
      <Entrance mode={mode} motion={motion} flip={flip} change={change}/>:
      <div className="workspace">
        <Rail teacher={isTeacher} admin={isAdmin} page={page} open={sideOpen} close={()=>setSideOpen(false)}
          onExit={()=>signOut(auth)} onAdmin={()=>{setSideOpen(false);setShowAdminPanel(true);}} navigate={navigate}/>
        <main className="study">
          <header className="appTop">
            <button className="onPhone reveal" aria-label="Menyuni ochish" onClick={()=>setSideOpen(true)}><Icon id="menu" size={24}/></button>
            <div className="crumb"><Icon id={page} size={19}/>{labels[page]}</div>
            <div className="topTools">
              <FocusButton teacher={isTeacher||isAdmin} active={focused} onChange={changeFocus}/>
              {!focused&&<><TimePicker mode={mode} change={change}/>
                {page==='home'&&<Radio/>}
                <Motion motion={motion} flip={flip}/></>}
              <button className="me" aria-label="Profilni ochish" onClick={()=>navigate('profile')}>
                <span className="avatar">{name[0].toUpperCase()}</span>
                <span><b>{name}</b><small>{isTeacher?'Ustoz':isAdmin?'Admin':'O‘quvchi'}</small></span>
              </button>
            </div>
          </header>
          <div className={'frame route-'+page} style={paintProps(page)}>
            {page!=='home'&&<PageHeading page={page} teacher={isTeacher} key={page}/>}
            <Classroom key={user.uid+String(isTeacher)} teacher={isTeacher} user={user} studentName={name} visible={page==='live'}/>
            <div key={'view-'+page} className={'view view-'+page}>
              {page==='home'&&<Home user={user} name={name} navigate={navigate} mode={mode} motion={!focused&&motion} teacher={isTeacher}/>}
              {page==='results'&&isTeacher&&<Results/>}
              {page==='vocab'&&<VocabPage isAdmin={isAdmin}/>}
              {(page==='listening'||page==='reading')&&<TestPage key={page} type={page} isTeacher={isAdmin} user={user} userProfile={userProfile}/>}
              {page==='studentwritings'&&(isTeacher||isAdmin)&&<StudentWritings teacher={isTeacher}/>}
              {page==='writing'&&<WritingPage isAdmin={isAdmin} user={user} userProfile={userProfile}/>}
              {page==='homework'&&<HomeworkPage isTeacher={canUploadHomework} user={user} userProfile={userProfile}/>}
              {page==='profile'&&<ProfilePage user={user} userProfile={userProfile}/>}
            </div>
          </div>
        </main>
        {showAdminPanel&&isAdmin&&<AdminPanel onClose={()=>setShowAdminPanel(false)}/>}
      </div>}
  </div>;
}
