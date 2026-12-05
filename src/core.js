/* =====================================================================
   WEB ROYALE — core.js  (shared engine; other files plug into this)
   Load order: core.js → content.js → loot.js → battle.js → ui.js
   Everything is a plain global (no modules).
   ===================================================================== */
'use strict';
// ---------- constants ----------
const W = 1280, H = 720;          // logical canvas size
const PW = 1040;                  // play viewport width (left part); sidebar = PW..W
const TOP = 44;                   // browser-chrome / HUD bar height at the top
const GRAV = 2200, JUMP_V = 820, SPEED = 270;   // jump height ≈ 153px
const ENT_W = 26, ENT_H = 46;     // entity hitbox (x = centre, y = feet)
const CHAR_SC = 0.74;             // drawChar scale (character ≈ 57px tall; hitbox stays ENT_W×ENT_H)
const FONT = '"PingFang TC","Noto Sans TC","Noto Sans CJK TC","Microsoft JhengHei",system-ui,sans-serif';
const EMOJI_FONT = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
const C = { bg:'#0b0f1a', panel:'#141a2a', panel2:'#1c2438', org:'#ff8a3d', cyan:'#3ad0ff', yel:'#ffd23f', red:'#ff4d5e', grn:'#3ddc84', mut:'#8d9bb8', armor:'#5aa9ff' };
const COLORS = ['#ffd23f','#ff5fa2','#3ad0ff','#3ddc84','#a77bff','#ff8a3d','#4de0c9','#ff6b6b','#c5e35a','#7aa2ff'];
const BOT_NAMES = ['Mia','阿凱','小胖','Ryo','雪莉','Tony','阿明','Nana','Ken','Leo','小美','Zoe'];

// ---------- utils ----------
const clamp = (x,a,b) => Math.max(a, Math.min(b, x));
const lerp = (a,b,t) => a + (b-a)*t;
const eo = t => 1 - Math.pow(1 - clamp(t,0,1), 3);
const eio = t => { t = clamp(t,0,1); return t < .5 ? 4*t*t*t : 1 - Math.pow(-2*t+2,3)/2; };
const eback = t => { t = clamp(t,0,1); const c1=1.9,c3=c1+1; return 1 + c3*Math.pow(t-1,3) + c1*Math.pow(t-1,2); };
function rng(seed){ let a = seed>>>0; return function(){ a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
const pick = (r,arr) => arr[Math.floor(r()*arr.length)];
function shuffle(r,arr){ for(let i=arr.length-1;i>0;i--){ const j=Math.floor(r()*(i+1)); [arr[i],arr[j]]=[arr[j],arr[i]]; } return arr; }
function hashStr(s){ let h=2166136261; for(const ch of String(s)){ h^=ch.codePointAt(0); h=Math.imul(h,16777619); } return h>>>0; }
function todayKey(){ const d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
const fmtTime = s => { s=Math.max(0,Math.ceil(s)); return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0'); };

// ---------- canvas ----------
const wrap = document.getElementById('wrap');
const cv = document.getElementById('cv');
const ctx = cv.getContext('2d');
let VIEW_SCALE = 1;
function resize(){
  const s = Math.min(innerWidth/W, innerHeight/H); VIEW_SCALE = s;
  const dpr = window.devicePixelRatio || 1;
  wrap.style.transform = `translate(${(innerWidth-W*s)/2}px,${(innerHeight-H*s)/2}px) scale(${s})`;
  cv.width = Math.round(W*s*dpr); cv.height = Math.round(H*s*dpr);
  ctx.setTransform(s*dpr,0,0,s*dpr,0,0);
}
addEventListener('resize', resize); resize();
// drawing helpers
function rr(x,y,w,h,r){ ctx.beginPath(); ctx.roundRect(x,y,w,h,r); }
function txt(s,x,y,size,color='#fff',weight=700,align='left',base='alphabetic'){
  ctx.font=`${weight} ${size}px ${FONT}`; ctx.fillStyle=color; ctx.textAlign=align; ctx.textBaseline=base; ctx.fillText(String(s),x,y);
}
function txtW(s,size,weight=700){ ctx.font=`${weight} ${size}px ${FONT}`; return ctx.measureText(String(s)).width; }
function drawEmoji(ch,x,y,size,rot=0,alpha=1){
  ctx.save(); ctx.globalAlpha*=alpha; ctx.translate(x,y); if(rot) ctx.rotate(rot);
  ctx.font=`${size}px ${EMOJI_FONT}`; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillStyle='#000'; ctx.fillText(ch,0,size*0.06); ctx.restore();
}

// ---------- input ----------
// KEY.* = held; pressed('x') = edge since last frame (consumed by endFrameInput)
const KEY = { left:false,right:false,up:false,down:false,attack:false,use:false,swap:false,heal:false };
const _pressed = new Set();
const KEYMAP = { ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'up',KeyW:'up',Space:'up',ArrowDown:'down',KeyS:'down',
  KeyJ:'attack',KeyK:'attack',KeyE:'use',KeyQ:'swap',KeyH:'heal',Digit1:'slot1',Digit2:'slot2',Digit3:'slot3' };
addEventListener('keydown', e => { const k=KEYMAP[e.code]; if(!k) return;
  if(document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
  e.preventDefault(); if(!KEY[k]) _pressed.add(k); KEY[k]=true; });
addEventListener('keyup', e => { const k=KEYMAP[e.code]; if(k) KEY[k]=false; });
cv.addEventListener('mousedown', e => { if(e.button===0){ if(!KEY.attack) _pressed.add('attack'); KEY.attack=true; } });
addEventListener('mouseup', e => { if(e.button===0) KEY.attack=false; });
addEventListener('blur', () => { for(const k in KEY) KEY[k]=false; });
const pressed = k => _pressed.has(k);
// prep.js 的關鍵詞指令列：輸入框有焦點時由它接手按鍵（含 edge），見 prep.js 鍵盤橋接
function feedKey(k){ if(!KEY[k]) _pressed.add(k); KEY[k] = true; }
window.__WR_KEY = feedKey;
function endFrameInput(){ _pressed.clear(); }

// ---------- sound (WebAudio, synthesised) ----------
const SFX = (() => {
  let ac=null, master=null; let on=true;
  function ensure(){ if(!ac){ try{ ac=new (window.AudioContext||window.webkitAudioContext)(); master=ac.createGain(); master.gain.value=0.35; master.connect(ac.destination);}catch(e){ ac=null; } } if(ac&&ac.state==='suspended') ac.resume().catch(()=>{}); }
  function tone(f0,f1,dur,type='sine',vol=0.5,delay=0){ if(!ac) return; const t=ac.currentTime+delay; const o=ac.createOscillator(), g=ac.createGain(); o.type=type; o.frequency.setValueAtTime(f0,t); o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur); g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(0.001,t+dur); o.connect(g); g.connect(master); o.start(t); o.stop(t+dur+0.02); }
  function noise(dur,vol=0.5,hp=800,delay=0){ if(!ac) return; const t=ac.currentTime+delay; const n=Math.floor(ac.sampleRate*dur); const b=ac.createBuffer(1,n,ac.sampleRate); const d=b.getChannelData(0); for(let i=0;i<n;i++) d[i]=(Math.random()*2-1)*(1-i/n); const s=ac.createBufferSource(); s.buffer=b; const f=ac.createBiquadFilter(); f.type='highpass'; f.frequency.value=hp; const g=ac.createGain(); g.gain.value=vol; s.connect(f); f.connect(g); g.connect(master); s.start(t); }
  const P = {
    jump:()=>tone(300,700,0.12,'square',0.12), pickup:()=>{tone(990,990,0.07,'square',0.15);tone(1480,1480,0.18,'square',0.15,0.07);},
    swing:()=>noise(0.16,0.35,1500), hit:()=>{noise(0.12,0.6,300);tone(180,60,0.15,'sine',0.6);}, throw:()=>noise(0.25,0.25,900),
    shoot:()=>tone(1800,700,0.12,'square',0.12), portal:()=>tone(200,1600,0.45,'sawtooth',0.15), ko:()=>{tone(400,90,0.45,'square',0.25);tone(70,40,0.4,'sine',0.6);},
    heal:()=>{tone(660,660,0.1,'sine',0.3);tone(880,880,0.2,'sine',0.3,0.1);}, click:()=>tone(1200,1200,0.03,'square',0.1), block:()=>tone(1250,1250,0.4,'triangle',0.3),
    alarm:()=>{for(let i=0;i<4;i++)tone(i%2?660:880,i%2?660:880,0.2,'sawtooth',0.15,i*0.22);}, win:()=>{[523,659,784,1047].forEach((f,i)=>tone(f,f,i===3?0.9:0.18,'triangle',0.3,i*0.15));},
    tick:()=>tone(2000,2000,0.04,'sine',0.2), hurt:()=>tone(300,120,0.2,'square',0.2),
  };
  return { ensure, play(n){ if(!on) return; ensure(); try{ P[n]&&P[n](); }catch(e){} }, set enabled(v){on=v;}, get enabled(){return on;} };
})();
addEventListener('pointerdown', () => SFX.ensure(), { once:false });

// ---------- weapons & items ----------
// Item def (from content.js): { name, emoji, kind:'melee'|'throw'|'ranged'|'armor'|'heal', power:1..5 }
// Weapon instance: { name, emoji, kind, power, dmg, cd, range, ammo (Infinity for melee) }
function makeWeapon(def){
  const p = clamp(Math.round(def.power||3),1,5);
  if(def.kind==='melee')  return { name:def.name, emoji:def.emoji, kind:'melee',  power:p, dmg:12+p*4, cd:0.45, range:58+p*5, ammo:Infinity };
  if(def.kind==='throw')  return { name:def.name, emoji:def.emoji, kind:'throw',  power:p, dmg:14+p*3, cd:0.7,  range:420, ammo:4 };
  if(def.kind==='ranged') return { name:def.name, emoji:def.emoji, kind:'ranged', power:p, dmg:6+p*2,  cd:0.32, range:640, ammo:12 };
  return null;
}
const FIST = { name:'拳頭', emoji:'👊', kind:'melee', power:1, dmg:7, cd:0.4, range:48, ammo:Infinity };
const armorValue = def => 15 + clamp(Math.round(def.power||3),1,5)*10;   // 25..65
const healValue  = def => 20 + clamp(Math.round(def.power||3),1,5)*6;    // 26..50
// Give an item def to an entity. Returns a short description for toasts.
function giveItem(e, def){
  if(def.kind==='armor'){ e.armor = Math.min(100, e.armor + armorValue(def)); e.stats.items++; return `護甲 +${armorValue(def)}`; }
  if(def.kind==='heal'){ e.heals.push({ name:def.name, emoji:def.emoji, amount:healValue(def) }); e.stats.items++; return `補血 +${healValue(def)}`; }
  const w = makeWeapon(def); if(!w) return '';
  e.stats.items++;
  if(e.weapons.length < 3){ e.weapons.push(w); e.cur = e.weapons.length-1; }
  else { e.weapons[e.cur] = w; }
  return w.kind==='melee' ? `近戰 傷害 ${w.dmg}` : w.kind==='throw' ? `投擲 傷害 ${w.dmg} ×${w.ammo}` : `遠程 傷害 ${w.dmg} ×${w.ammo}`;
}
const curWeapon = e => e.weapons[e.cur] || FIST;
function useHeal(e){
  if(!e.alive || !e.heals.length || e.healCd>0 || e.hp>=100) return false;
  const h = e.heals.shift(); e.hp = Math.min(100, e.hp + h.amount); e.healCd = 1.2;
  if(e===S.me) SFX.play('heal');
  addFloat(e.space, e.x, e.y-60, `+${h.amount}`, C.grn);
  return true;
}
// shared inventory controls for the human player (Q swap, 1-3 select, H heal)
function handleInventoryInput(e){
  if(pressed('swap') && e.weapons.length>1){ e.cur = (e.cur+1) % e.weapons.length; SFX.play('click'); }
  ['slot1','slot2','slot3'].forEach((k,i)=>{ if(pressed(k) && e.weapons[i]){ e.cur=i; SFX.play('click'); } });
  if(pressed('heal')) useHeal(e);
}

// ---------- entities ----------
// space: 'page:<index>' during loot, 'battle' during battle — entities only interact within one space.
function makeEnt(id, name, color, bot){
  return { id, name, color, bot, x:0, y:0, vx:0, vy:0, kbx:0, face:1, grounded:false, dropT:0,
    hp:100, armor:0, weapons:[], cur:0, heals:[], alive:true, kills:0, dmgDealt:0,
    atkCd:0, swingT:0, hurtT:0, healCd:0, space:'', page:0, place:0,
    stats:{ pages:new Set(), items:0 }, ai:{} };
}
// one-way platforms: plats = [{x,y,w}] (top surface at y). floorY is solid ground.
function stepPhysics(e, plats, floorY, minX, maxX, dt){
  e.vy += GRAV*dt;
  e.x += (e.vx + e.kbx)*dt; e.kbx *= Math.pow(0.002, dt);
  e.x = clamp(e.x, minX+ENT_W/2, maxX-ENT_W/2);
  const prev = e.y; e.y += e.vy*dt; e.grounded = false;
  if(e.dropT>0) e.dropT -= dt;
  if(e.vy >= 0){
    let best=null;
    for(const p of plats){
      if(e.dropT>0) break;
      if(e.x+ENT_W/2 > p.x && e.x-ENT_W/2 < p.x+p.w && prev <= p.y+0.5 && e.y >= p.y){ if(!best || p.y<best.y) best=p; }
    }
    if(best){ e.y=best.y; e.vy=0; e.grounded=true; }
  }
  if(e.y >= floorY){ e.y=floorY; e.vy=0; e.grounded=true; }
}
// standard platformer control from KEY state (human player)
function playerMove(e, floorY){
  const ax = (KEY.right?1:0) - (KEY.left?1:0);
  e.vx = ax*SPEED; if(ax) e.face = ax;
  if(pressed('up') && e.grounded){ e.vy = -JUMP_V; SFX.play('jump'); }
  if(pressed('down') && e.grounded && e.y < floorY-1){ e.dropT = 0.25; }
}
// bot helper: same physics, give intentions
function botMove(e, dir, jump, drop, floorY){
  e.vx = dir*SPEED*0.92; if(dir) e.face = Math.sign(dir);
  if(jump && e.grounded){ e.vy = -JUMP_V; }
  if(drop && e.grounded && e.y < floorY-1){ e.dropT = 0.25; }
}
function tickTimers(e, dt){ e.atkCd=Math.max(0,e.atkCd-dt); e.swingT=Math.max(0,e.swingT-dt); e.hurtT=Math.max(0,e.hurtT-dt); e.healCd=Math.max(0,e.healCd-dt); e.blockT=Math.max(0,(e.blockT||0)-dt); e.dodgeCd=Math.max(0,(e.dodgeCd||0)-dt); e.blinkCd=Math.max(0,(e.blinkCd||0)-dt); e.squatT=Math.max(0,(e.squatT||0)-dt); }
// 格檔護盾的視覺（說「格檔」時亮起來）
function drawBlockArc(sx, sy, t){
  const a = clamp(t/0.75, 0, 1), al = 0.25 + 0.6*a;
  ctx.save(); ctx.globalAlpha *= al; ctx.strokeStyle = '#7fe3ff'; ctx.lineCap = 'round';
  ctx.lineWidth = 14; ctx.globalAlpha *= 0.28;
  ctx.beginPath(); ctx.arc(sx, sy-40, 42, Math.PI*1.15, Math.PI*1.85); ctx.stroke();
  ctx.globalAlpha = al; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(sx, sy-40, 42, Math.PI*1.15, Math.PI*1.85); ctx.stroke();
  ctx.restore();
}

// ---------- character drawing ----------
// sx, sy = screen position of the feet. opts: {sc, alpha, label:true, hpBar:true, rot}
function drawChar(e, sx, sy, opts={}){
  const sc = (opts.sc||1)*CHAR_SC, face=e.face||1, air=!e.grounded, moving=Math.abs(e.vx)>1&&!air;
  const sw = moving ? Math.sin(performance.now()/1000*16 + e.id)*9 : 0;
  ctx.save(); ctx.globalAlpha *= (opts.alpha===undefined?1:opts.alpha); ctx.translate(sx,sy); ctx.scale(sc,sc);
  if(e.squatT>0){ const k = clamp(e.squatT/0.32, 0, 1); ctx.scale(1+0.22*k, 1-0.3*k); }   // 往下躲的蹲低
  if(opts.rot){ ctx.translate(0,-30); ctx.rotate(opts.rot); ctx.translate(0,30); }
  if(!air && !opts.rot){ ctx.fillStyle='rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(0,1,20,5,0,0,7); ctx.fill(); }
  ctx.lineCap='round'; ctx.strokeStyle='#2a2f3d'; ctx.lineWidth=7; ctx.beginPath();
  if(air){ ctx.moveTo(-5,-20); ctx.lineTo(-10,-8); ctx.moveTo(5,-20); ctx.lineTo(9,-6); }
  else { ctx.moveTo(-5,-20); ctx.lineTo(-5+sw,-3); ctx.moveTo(5,-20); ctx.lineTo(5-sw,-3); }
  ctx.stroke();
  ctx.fillStyle='#7a5230'; rr(face>0?-22:10,-47,12,23,4); ctx.fill(); ctx.strokeStyle='#1a1d26'; ctx.lineWidth=2; ctx.stroke();
  rr(-13,-49,26,31,8); ctx.fillStyle=e.color; ctx.fill(); ctx.strokeStyle='#1a1d26'; ctx.lineWidth=2.5; ctx.stroke();
  ctx.strokeStyle=e.color; ctx.lineWidth=7; ctx.beginPath(); ctx.moveTo(face*5,-42);
  if(air) ctx.lineTo(face*14,-60); else ctx.lineTo(face*9-sw*0.7,-25); ctx.stroke();
  ctx.fillStyle='#ffd9b3'; ctx.beginPath(); ctx.arc(0,-63,14,0,7); ctx.fill(); ctx.strokeStyle='#1a1d26'; ctx.lineWidth=2.5; ctx.stroke();
  ctx.fillStyle=e.color; ctx.beginPath(); ctx.arc(0,-65,14.5,Math.PI,0); ctx.fill(); ctx.fillRect(face>0?2:-24,-67,22,5);
  ctx.fillStyle='#1a1d26'; ctx.beginPath(); ctx.arc(face*6,-60,2.5,0,7); ctx.fill();
  // held weapon (emoji) — swings while e.swingT>0
  if(opts.weapon!==false && e.alive){
    const w = curWeapon(e);
    if(w !== FIST || e.swingT>0){
      const swing = e.swingT>0 ? lerp(1.1,-2.0, e.swingT/0.22) : -0.5;
      ctx.save(); ctx.translate(face*12,-40); ctx.rotate(face*swing); drawEmoji(w.emoji, face*24, -6, 34, 0); ctx.restore();
    }
  }
  if(e.hurtT>0){ const g=ctx.createRadialGradient(0,-45,5,0,-45,55); g.addColorStop(0,`rgba(255,255,255,${e.hurtT/0.2*0.9})`); g.addColorStop(1,'rgba(255,255,255,0)'); ctx.fillStyle=g; ctx.beginPath(); ctx.arc(0,-45,55,0,7); ctx.fill(); }
  ctx.restore();
  if(opts.label!==false){
    const isMe = e===S.me, hb = !!opts.hpBar;
    const ly = sy - 112*sc - (hb?12:4); const lw = txtW(e.name,14,900)+16;
    ctx.save(); ctx.globalAlpha *= (opts.alpha===undefined?1:opts.alpha);
    if(isMe && e.alive){   // bobbing marker so you always find yourself
      const by = ly - 26 + Math.sin(performance.now()/1000*5)*3;
      ctx.fillStyle=C.yel; ctx.strokeStyle='#141824'; ctx.lineWidth=2;
      ctx.beginPath(); ctx.moveTo(sx-8,by); ctx.lineTo(sx+8,by); ctx.lineTo(sx,by+9); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    rr(sx-lw/2, ly-17, lw, 22, 11); ctx.fillStyle = isMe ? C.yel : 'rgba(10,14,24,.86)'; ctx.fill();
    ctx.strokeStyle = isMe ? '#141824' : e.color; ctx.lineWidth = 1.5; ctx.stroke();
    txt(e.name, sx, ly-1, 14, isMe ? '#141824' : '#fff', 900, 'center');
    if(hb){ const bw=50, by=ly+9;
      rr(sx-bw/2-1.5, by-1.5, bw+3, 10, 4); ctx.fillStyle='rgba(10,14,24,.85)'; ctx.fill();
      rr(sx-bw/2, by, bw*clamp(e.hp/100,0,1), e.armor>0?4.5:7, 2.5); ctx.fillStyle = e.hp>50?C.grn:e.hp>25?C.yel:C.red; ctx.fill();
      if(e.armor>0){ rr(sx-bw/2, by+5, bw*clamp(e.armor/100,0,1), 2.5, 1.2); ctx.fillStyle=C.armor; ctx.fill(); } }
    ctx.restore();
  }
}

// ---------- effects (floating text, bursts), per space ----------
function addFloat(space,x,y,text,color='#fff',size=18){ S.fx.push({ type:'float', space, x, y, text, color, size, t:0, life:0.9 }); }
function addBurst(space,x,y,color='#ffe680',n=10){ S.fx.push({ type:'burst', space, x, y, color, n, t:0, life:0.5 }); }
function updateFx(dt){ for(const f of S.fx) f.t+=dt; S.fx = S.fx.filter(f=>f.t<f.life); }
// camX: world→screen offset (screen x = world x - camX)
function drawFx(space, camX=0, camY=0){
  for(const f of S.fx){ if(f.space!==space) continue; const u=f.t/f.life, x=f.x-camX, y=f.y-camY;
    if(f.type==='float'){ ctx.save(); ctx.globalAlpha=1-clamp((u-0.6)/0.4,0,1); ctx.font=`900 ${f.size}px ${FONT}`; ctx.textAlign='center'; ctx.lineWidth=4; ctx.strokeStyle='rgba(10,14,24,.85)'; ctx.strokeText(f.text,x,y-u*40); ctx.fillStyle=f.color; ctx.fillText(f.text,x,y-u*40); ctx.restore(); }
    else { for(let j=0;j<f.n;j++){ const an=j/f.n*Math.PI*2, d=8+46*eo(u); ctx.fillStyle=f.color; ctx.globalAlpha=1-u; ctx.beginPath(); ctx.arc(x+Math.cos(an)*d,y+Math.sin(an)*d,4,0,7); ctx.fill(); } ctx.globalAlpha=1; }
  }
}

// ---------- feed / toast / announcer ----------
function addFeed(text, color='#c3cde4'){ S.feed.unshift({ text:String(text), color, t:S.time }); if(S.feed.length>30) S.feed.pop(); }
function toast(text, color=C.yel){ S.toasts.push({ text:String(text), color, t:0 }); if(S.toasts.length>3) S.toasts.shift(); }
function announce(text){ try{ if(typeof window.speakLine==='function') window.speakLine(String(text)); }catch(e){} }   // speakLine is provided by content.js (TTS)

// ---------- global state ----------
const S = {
  phase:'lobby', phaseT:0, time:0,
  ents:[], me:null, themes:[], pages:[], seed:1,
  lootTime:75, lootLeft:75, settings:{ tts:false, name:'玩家', players:6, theme:'' },
  fx:[], feed:[], toasts:[], battle:null, result:null,
};
const PHASES = {};    // name -> { enter?(), update(dt), draw() }  (registered by other files)
function setPhase(name){ S.phase=name; S.phaseT=0; const p=PHASES[name]; if(p&&p.enter) p.enter(); }

// Start a match. themes: array of 50 theme objects (see content.js). Called by ui.js.
function startMatch({ themes, seed, players, lootTime, name }){
  S.themes = themes; S.seed = seed>>>0; S.lootTime = lootTime; S.lootLeft = lootTime;
  S.fx=[]; S.feed=[]; S.toasts=[]; S.battle=null; S.result=null;
  const r = rng(S.seed ^ 0x9e3779b9);
  const names = shuffle(r, BOT_NAMES.slice());
  S.ents = [];
  for(let i=0;i<players;i++){
    const e = makeEnt(i, i===0 ? (name||'玩家') : names[i-1], COLORS[i%COLORS.length], i!==0);
    S.ents.push(e);
  }
  S.me = S.ents[0];
  buildPages(themes, S.seed);           // loot.js — fills S.pages and places entities on pages
  setPhase(PHASES.warmup ? 'warmup' : 'loot');   // prep.js — 備戰熱身完才進搜刮
}
// Called by battle.js when the match is over. info = { winner: ent|null }
function endMatch(info){
  const me=S.me;
  S.result = { winner: info.winner||null, rank: me.place || 1, kills: me.kills, dmg: Math.round(me.dmgDealt), pages: me.stats.pages.size, items: me.stats.items, players: S.ents.length };
  setPhase('result');
  if(typeof showResult==='function') showResult(S.result);   // ui.js
}

// ---------- HUD ----------
function drawChrome(phaseLabel, phaseColor, centerText, timerText, timerWarn){
  ctx.fillStyle='#e9edf5'; ctx.fillRect(0,0,PW,TOP);
  ['#ff5f57','#febc2e','#28c840'].forEach((c,j)=>{ ctx.fillStyle=c; ctx.beginPath(); ctx.arc(18+j*18,22,6,0,7); ctx.fill(); });
  rr(80,9,124,26,13); ctx.fillStyle=phaseColor; ctx.fill(); txt(phaseLabel,142,27,14,'#141824',900,'center');
  rr(214,9,PW-214-150,26,13); ctx.fillStyle='#fff'; ctx.fill(); if(centerText) txt(centerText,230,27,14,'#3a4258',500);   // 備戰/搜刮階段這格是關鍵詞指令列（prep.js）
  rr(PW-140,6,130,32,8); ctx.fillStyle = timerWarn && Math.floor(S.time*4)%2 ? '#5a1420' : '#141a2a'; ctx.fill();
  txt(timerText, PW-75, 29, 20, timerWarn?C.red:'#fff', 900, 'center');
}
// Sidebar: HP/armor, weapons, heals, then a minimap box (drawn by phase via drawMini(x,y,w,h)), then feed + controls.
function drawSidebar(drawMini){
  const x0=PW, w=W-PW; const me=S.me;
  ctx.fillStyle=C.panel; ctx.fillRect(x0,0,w,H);
  let y=14;
  txt(me.name, x0+16, y+16, 17, C.yel, 900); txt(me.alive?'存活中':'已淘汰', x0+w-16, y+16, 13, me.alive?C.grn:C.red, 700, 'right'); y+=28;
  // HP
  rr(x0+16,y,w-32,16,8); ctx.fillStyle='#232c45'; ctx.fill(); rr(x0+16,y,(w-32)*clamp(me.hp/100,0,1),16,8); ctx.fillStyle=me.hp>50?C.grn:me.hp>25?C.yel:C.red; ctx.fill();
  txt(`HP ${Math.max(0,Math.ceil(me.hp))}`, x0+24, y+13, 12, '#0b0f1a', 900); y+=20;
  rr(x0+16,y,w-32,10,5); ctx.fillStyle='#232c45'; ctx.fill(); if(me.armor>0){ rr(x0+16,y,(w-32)*clamp(me.armor/100,0,1),10,5); ctx.fillStyle=C.armor; ctx.fill(); }
  txt(`護甲 ${Math.ceil(me.armor)}`, x0+w-16, y+9, 11, '#cfe3ff', 700, 'right'); y+=20;
  // weapons
  const KCOL={melee:'#ff8a3d',throw:'#3ad0ff',ranged:'#a77bff'}, KNAME={melee:'近戰',throw:'投擲',ranged:'遠程'};
  for(let i=0;i<3;i++){ const wpn=me.weapons[i]; const sel = i===me.cur && wpn;
    rr(x0+16,y,w-32,40,9);
    if(wpn){ ctx.fillStyle=sel?'#2b3350':'#1a2034'; ctx.fill(); if(sel){ ctx.strokeStyle=C.yel; ctx.lineWidth=2; ctx.stroke(); } }
    else { ctx.save(); ctx.setLineDash([4,4]); ctx.strokeStyle='#2a3352'; ctx.lineWidth=1.5; ctx.stroke(); ctx.restore(); }
    txt(String(i+1), x0+27, y+25, 12, sel?C.yel:C.mut, 900, 'center');
    if(wpn){ rr(x0+38,y+6,28,28,7); ctx.fillStyle='rgba(255,255,255,.06)'; ctx.fill(); drawEmoji(wpn.emoji, x0+52, y+20, 22);
      txt(wpn.name, x0+74, y+18, 14, '#fff', 800);
      const kc=KCOL[wpn.kind]||C.mut; rr(x0+74,y+24,30,13,6); ctx.fillStyle=kc; ctx.fill(); txt(KNAME[wpn.kind]||'', x0+89, y+34, 9.5, '#0b0f1a', 900, 'center');
      txt(`傷害 ${wpn.dmg}${wpn.ammo===Infinity?'':' · 剩 '+wpn.ammo}`, x0+110, y+34, 11, C.mut, 700); }
    else txt('空欄位', x0+48, y+25, 12, '#3c4a6c', 700);
    y+=44; }
  // heals
  rr(x0+16,y,w-32,30,8); ctx.fillStyle='#1a2034'; ctx.fill();
  txt('補血 [H]', x0+26, y+20, 12, C.mut, 800);
  me.heals.slice(0,6).forEach((h,i)=>drawEmoji(h.emoji, x0+100+i*22, y+15, 18));
  if(!me.heals.length) txt('無', x0+100, y+20, 12, '#46557a', 600);
  y+=40;
  // minimap
  rr(x0+16,y,w-32,120,10); ctx.fillStyle='#10162a'; ctx.fill();
  if(drawMini) drawMini(x0+22,y+6,w-44,108);
  y+=130;
  // feed
  const dock = dockOpen(), feedEnd = dock ? DOCK_Y-6 : H-70;
  txt('動態', x0+16, y+14, 14, '#fff', 800); y+=22;
  ctx.save(); ctx.beginPath(); ctx.rect(x0+10,y-4,w-20,feedEnd-y+4); ctx.clip();
  for(const f of S.feed.slice(0,9)){ const lines=wrapText(f.text, w-40, 12); for(const ln of lines){ txt(ln, x0+18, y+12, 12, f.color, 600); y+=16; } y+=6; if(y>feedEnd) break; }
  ctx.restore();
  if(dock){ drawDock(); return; }
  // controls
  const cy=H-66; ctx.fillStyle='#0f1424'; ctx.fillRect(x0,cy,w,66);
  if(S.phase==='battle'){
    txt('A/D 移動  W/空白 跳  S 下穿', x0+16, cy+20, 11, C.mut, 600);
    txt('J/點擊 攻擊  E 撿起/開箱  Q/1-3 換武器', x0+16, cy+38, 11, C.mut, 600);
    txt('說：揮 丟 格檔 躲避 吃   H 補血', x0+16, cy+56, 11, C.yel, 700);
  } else {
    txt('A/D 移動   Enter 打字   🎤 語音常開', x0+16, cy+20, 11, C.mut, 600);
    txt('說：拿取 跳 蹲 傳送 躲避', x0+16, cy+38, 11, C.yel, 700);
    txt('吃 揮 丟 格檔 · Q 換武器 H 補血', x0+16, cy+56, 11, C.mut, 600);
  }
}
// Keyword dock: bottom of the sidebar. prep.js positions its DOM command bar (input + mic + chips) inside it.
const DOCK_Y = 540;
const dockOpen = () => !!(window.PREP && window.PREP.active);
function drawDock(){
  const x0=PW, w=W-PW;
  ctx.fillStyle=C.panel; ctx.fillRect(x0,DOCK_Y-4,w,H-DOCK_Y+4);
  rr(x0+8,DOCK_Y,w-16,H-DOCK_Y-8,12); ctx.fillStyle='#0d1222'; ctx.fill(); ctx.strokeStyle='#26304d'; ctx.lineWidth=1.5; ctx.stroke();
  txt('關鍵詞', x0+20, DOCK_Y+21, 13, '#fff', 900);
  const on = !!(window.PREP && window.PREP.voice);
  if(on){ const p=0.5+0.5*Math.sin(S.time*6); ctx.fillStyle=`rgba(61,220,132,${0.35+0.65*p})`; ctx.beginPath(); ctx.arc(x0+w-74,DOCK_Y+16,4,0,7); ctx.fill(); }
  txt(on?'聆聽中':'語音關閉', x0+w-20, DOCK_Y+21, 11, on?C.grn:C.mut, 800, 'right');
  const tip = S.phase==='battle' ? 'A/D 移動 · W 跳 · J 攻擊 · E 開箱' : 'A/D 移動 · Enter 打字 · 點按鈕也可以';
  txt(tip, x0+w/2, H-17, 10.5, '#6f7d9e', 700, 'center');
}
function wrapText(s, maxW, size){ ctx.font=`600 ${size}px ${FONT}`; const out=[]; let line='';
  for(const ch of s){ if(ctx.measureText(line+ch).width>maxW){ out.push(line); line=ch; } else line+=ch; } if(line) out.push(line); return out; }
function drawToasts(dt){
  S.toasts.forEach(t=>t.t+=dt); S.toasts = S.toasts.filter(t=>t.t<2.2);
  S.toasts.forEach((t,i)=>{ const a=eo(t.t/0.2)*(1-clamp((t.t-1.8)/0.4,0,1)); const w=txtW(t.text,20,900)+40; const y=TOP+16+i*46;
    ctx.save(); ctx.globalAlpha=a; rr(PW/2-w/2,y,w,38,19); ctx.fillStyle='rgba(12,16,28,.92)'; ctx.fill(); ctx.strokeStyle=t.color; ctx.lineWidth=2; ctx.stroke();
    txt(t.text, PW/2, y+26, 20, t.color, 900, 'center'); ctx.restore(); });
}

// ---------- time-up transition (owned by core) ----------
PHASES.timeup = {
  enter(){ SFX.play('alarm'); announce('時間到！所有玩家傳送到城區決鬥。'); addFeed('⏰ 時間到！傳送至城區', C.red); if(window.PREP) PREP.close(); },
  update(dt){ if(S.phaseT > 2.6){ startBattle(); } },   // battle.js
  draw(){
    ctx.fillStyle='#14060a'; ctx.fillRect(0,0,W,H);
    const t=S.phaseT, s=lerp(1.8,1,eback(t/0.5));
    ctx.save(); ctx.translate(W/2,300); ctx.scale(s,s); ctx.shadowColor=C.red; ctx.shadowBlur=40; txt('時間到！',0,0,120,'#fff',900,'center'); ctx.restore();
    txt('所有玩家傳送至城區決鬥', W/2, 400, 32, '#ffd0d5', 700, 'center');
    const n = 3-Math.floor(t/0.8); if(n>0) txt(String(n), W/2, 560, 110, '#fff', 900, 'center');
    if(t>2.1){ ctx.fillStyle=`rgba(255,255,255,${clamp((t-2.1)/0.5,0,1)})`; ctx.fillRect(0,0,W,H); }
  }
};

// ---------- main loop ----------
let _last = performance.now(), _acc = 0;
const STEP = 1/120;
function frame(now){
  let dt = Math.min(0.05, (now-_last)/1000); _last = now;
  if(window.__WR_SPEED) dt *= window.__WR_SPEED;   // test hook
  if(window.__WR_PAUSED) dt = 0;                   // pause menu (ui.js)
  _acc += dt;
  let first = true;
  while(_acc >= STEP){
    S.time += STEP; S.phaseT += STEP;
    const ph = PHASES[S.phase];             // re-read: a step may switch phase
    if(ph && ph.update) ph.update(STEP);
    updateFx(STEP);
    if(first){ endFrameInput(); first=false; }   // edge-presses are seen by exactly one update step
    _acc -= STEP;
  }
  ctx.save(); ctx.clearRect(0,0,W,H);
  const ph = PHASES[S.phase];
  if(ph && ph.draw) ph.draw(dt); else { ctx.fillStyle=C.bg; ctx.fillRect(0,0,W,H); }
  ctx.restore();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
