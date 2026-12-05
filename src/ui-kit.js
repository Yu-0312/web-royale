/* =====================================================================
   WEB ROYALE — ui-kit.js
   DOM 小工具、偏好設定、共用樣式。每個畫面檔（lobby / overlay）都用這一份。
   Exports: window.UI = { root, el, add, btn, prefs, savePrefs, U_now, U_sleep }
   ===================================================================== */
'use strict';
(function(){
  const root = document.getElementById('ui');
  const U_now = () => performance.now();
  const U_sleep = ms => new Promise(r=>setTimeout(r, ms));

  // ---------- styles ----------
  const css = `
  .wr-lobby,.wr-ovl,.wr-death,.wr-skip{font-family:${FONT};color:#fff;box-sizing:border-box}
  .wr-lobby *,.wr-ovl *,.wr-death *{box-sizing:border-box}
  .wr-hide{display:none!important}
  .wr-lobby{position:absolute;inset:0;display:grid;grid-template-columns:1fr 500px;column-gap:56px;padding:44px 60px 34px 64px}
  .wr-hero{display:flex;flex-direction:column;min-width:0}
  .wr-line b{white-space:nowrap}
  .wr-badge{align-self:flex-start;font-size:13px;font-weight:900;letter-spacing:.14em;color:#ffd23f;border:2px solid rgba(255,210,63,.55);border-radius:999px;padding:5px 14px;background:rgba(255,210,63,.08)}
  .wr-title{margin:14px 0 0;font-size:112px;line-height:.92;font-weight:900;letter-spacing:-.02em;font-style:italic;
    background:linear-gradient(100deg,#ffe066 0%,#ffb347 45%,#ff7a2f 100%);-webkit-background-clip:text;background-clip:text;color:transparent;
    filter:drop-shadow(0 6px 0 #6b2a0c) drop-shadow(0 18px 30px rgba(255,120,40,.35))}
  .wr-sub{margin:10px 0 0;font-size:62px;font-weight:900;letter-spacing:.06em;line-height:1.05;text-shadow:0 4px 0 #1b2440}
  .wr-line{margin:14px 0 0;font-size:23px;font-weight:700;color:#c9d3ea}
  .wr-line b{color:#ffd23f}
  .wr-steps{display:flex;gap:10px;margin-top:26px}
  .wr-step{flex:1;display:flex;align-items:center;gap:10px;background:rgba(14,19,36,.82);border:1px solid rgba(255,255,255,.08);border-radius:14px;padding:12px 12px;font-size:15px;font-weight:800;line-height:1.3;color:#e6ecfa}
  .wr-step i{flex:none;font-style:normal;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;background:#ff8a3d;color:#141824;font-weight:900}
  .wr-step:nth-child(2) i{background:#ffd23f}.wr-step:nth-child(3) i{background:#ff4d5e;color:#fff}
  .wr-keys{margin-top:auto;background:rgba(12,17,32,.88);border:1px solid rgba(255,255,255,.08);border-radius:16px;padding:14px 18px 12px}
  .wr-keys h3{margin:0 0 8px;font-size:13px;letter-spacing:.12em;color:#8d9bb8;font-weight:900}
  .wr-keys ul{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:1fr 1fr;gap:7px 18px}
  .wr-keys li{font-size:15px;font-weight:700;color:#dfe6f5;display:flex;align-items:center;gap:6px;white-space:nowrap}
  kbd{font-family:inherit;font-size:12px;font-weight:900;min-width:24px;height:24px;padding:0 6px;display:inline-grid;place-items:center;border-radius:6px;background:#e9edf5;color:#141824;box-shadow:0 3px 0 #7d879e}
  .wr-mvp{margin-top:10px;font-size:13px;color:#8d9bb8;font-weight:600}
  .wr-win{align-self:center;background:rgba(15,21,38,.95);border:1px solid rgba(255,255,255,.1);border-radius:18px;overflow:hidden;box-shadow:0 30px 80px rgba(0,0,0,.55),0 0 0 6px rgba(255,138,61,.08)}
  .wr-bar{height:40px;background:#e9edf5;display:flex;align-items:center;gap:8px;padding:0 14px}
  .wr-bar span{width:12px;height:12px;border-radius:50%}
  .wr-url{flex:1;margin-left:8px;height:24px;border-radius:12px;background:#fff;color:#3a4258;font-size:13px;font-weight:600;display:flex;align-items:center;padding:0 12px}
  .wr-form{padding:16px 24px 18px;display:flex;flex-direction:column;gap:12px}
  .wr-row{display:flex;flex-direction:column;gap:6px}
  .wr-lab{font-size:13px;font-weight:900;letter-spacing:.06em;color:#8d9bb8;display:flex;justify-content:space-between;align-items:baseline}
  .wr-lab em{font-style:normal;color:#ffd23f;letter-spacing:0}
  .wr-in{height:46px;border-radius:11px;border:2px solid #27314d;background:#0a0f1e;color:#fff;font:700 18px ${FONT};padding:0 14px;outline:none;width:100%}
  .wr-in::placeholder{color:#56627f;font-weight:600}
  .wr-in:focus{border-color:#ffd23f}
  .wr-hint{font-size:12px;color:#8d9bb8;font-weight:600}
  .wr-step2{display:flex;align-items:center;gap:10px}
  .wr-sq{width:46px;height:46px;border-radius:11px;border:2px solid #27314d;background:#18203a;color:#fff;font:900 24px ${FONT};cursor:pointer;display:grid;place-items:center}
  .wr-sq:hover:not(:disabled){background:#222c4c}
  .wr-sq:disabled{opacity:.35;cursor:not-allowed}
  .wr-num{width:74px;text-align:center;font-size:30px;font-weight:900;color:#fff}
  .wr-num small{font-size:15px;color:#8d9bb8;margin-left:2px}
  .wr-bots{margin-left:auto;font-size:15px;font-weight:800;color:#c9d3ea}
  .wr-bots b{color:#ff8a3d}
  .wr-seg{display:flex;background:#0a0f1e;border:2px solid #27314d;border-radius:12px;padding:3px;gap:3px}
  .wr-seg button{flex:1;min-height:40px;border:0;border-radius:9px;background:transparent;color:#c9d3ea;font:800 16px ${FONT};cursor:pointer}
  .wr-seg button[aria-pressed="true"]{background:#ff8a3d;color:#141824}
  .wr-seg button:hover[aria-pressed="false"]{background:#18203a}
  .wr-tg{display:flex;gap:10px}
  .wr-sw{flex:1;min-height:44px;display:flex;align-items:center;gap:10px;padding:0 12px;border-radius:11px;background:#121a30;border:2px solid #222b45;cursor:pointer;font-size:15px;font-weight:800;color:#dfe6f5;user-select:none}
  .wr-sw input{appearance:none;-webkit-appearance:none;margin:0 0 0 auto;width:42px;height:24px;border-radius:12px;background:#3a4560;position:relative;cursor:pointer;flex:none;transition:background .15s}
  .wr-sw input::after{content:"";position:absolute;left:3px;top:3px;width:18px;height:18px;border-radius:50%;background:#fff;transition:left .15s}
  .wr-sw input:checked{background:#3ddc84}.wr-sw input:checked::after{left:21px}
  .wr-btns{display:flex;flex-direction:column;gap:9px;margin-top:2px}
  .wr-btn{min-height:52px;border-radius:13px;border:2px solid transparent;font:900 19px ${FONT};cursor:pointer;padding:0 18px;color:#141824;
    background:linear-gradient(95deg,#ffd23f,#ff8a3d);box-shadow:0 5px 0 #a9471a;transition:transform .08s}
  .wr-btn:active:not(:disabled){transform:translateY(3px);box-shadow:0 2px 0 #a9471a}
  .wr-btn.wr-alt{background:#141b31;color:#ffd23f;border-color:#ffd23f;box-shadow:0 5px 0 #6b5414}
  .wr-btn.wr-alt:active:not(:disabled){box-shadow:0 2px 0 #6b5414}
  .wr-btn.wr-ghost{background:#1b2340;color:#e6ecfa;border-color:#33406a;box-shadow:0 4px 0 #0b0f1c}
  .wr-btn:disabled{opacity:.42;cursor:not-allowed;filter:grayscale(.6)}
  .wr-ainote{font-size:12px;color:#8d9bb8;font-weight:600;text-align:center;min-height:16px}
  .wr-lobby :focus-visible,.wr-ovl :focus-visible,.wr-death :focus-visible,.wr-skip:focus-visible{outline:3px solid #3ad0ff;outline-offset:3px}
  .wr-lobby .wr-in:focus-visible{outline:none}
  .wr-ovl{position:absolute;inset:0;display:grid;place-items:center;background:radial-gradient(ellipse at center,rgba(8,11,22,.72),rgba(4,6,12,.92))}
  .wr-card{width:640px;background:rgba(17,23,41,.97);border:1px solid rgba(255,255,255,.1);border-radius:22px;padding:34px 40px 30px;text-align:center;box-shadow:0 30px 90px rgba(0,0,0,.6);animation:wr-pop .35s cubic-bezier(.2,1.4,.4,1)}
  @keyframes wr-pop{from{transform:scale(.85);opacity:0}to{transform:none;opacity:1}}
  .wr-big{font-size:68px;font-weight:900;line-height:1.05;margin:0;color:#fff}
  .wr-big.wr-gold{background:linear-gradient(100deg,#ffe066,#ff8a3d);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 5px 0 #6b2a0c)}
  .wr-big small{font-size:30px;color:#8d9bb8;font-weight:800;margin-left:8px}
  .wr-kick{font-size:14px;font-weight:900;letter-spacing:.2em;color:#ff8a3d;margin-bottom:8px}
  .wr-winner{margin:14px 0 0;font-size:20px;font-weight:800;color:#c9d3ea}
  .wr-winner b{font-weight:900}
  .wr-stats{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin:24px 0 26px}
  .wr-stat{background:#0d1324;border:1px solid #232c45;border-radius:14px;padding:14px 6px 12px}
  .wr-stat b{display:block;font-size:34px;font-weight:900;color:#ffd23f;line-height:1.1}
  .wr-stat span{font-size:13px;color:#8d9bb8;font-weight:800}
  .wr-acts{display:flex;gap:12px;justify-content:center}
  .wr-acts .wr-btn{min-width:180px}
  .wr-death{position:absolute;left:520px;top:92px;transform:translateX(-50%);width:470px;background:rgba(17,23,41,.95);border:1px solid rgba(255,77,94,.5);border-top:5px solid #ff4d5e;border-radius:16px;padding:16px 20px 16px;text-align:center;box-shadow:0 20px 60px rgba(0,0,0,.55);animation:wr-pop .3s ease-out}
  .wr-death p{margin:0}
  .wr-dt{font-size:20px;font-weight:800;color:#e6ecfa;line-height:1.4}
  .wr-dt b{color:#ff8a3d}
  .wr-dr{font-size:30px;font-weight:900;color:#ffd23f;margin:4px 0 12px!important}
  .wr-dr small{font-size:16px;color:#8d9bb8;margin-left:6px}
  .wr-death .wr-acts .wr-btn{min-width:0;flex:1;font-size:16px;min-height:46px}
  .wr-pause h2{margin:0 0 6px;font-size:54px;font-weight:900}
  .wr-pause p{margin:0 0 24px;color:#8d9bb8;font-weight:700}
  .wr-pause{background:rgba(5,7,14,.62)}
  .wr-pause .wr-card{width:460px}
  .wr-skip{position:absolute;right:44px;bottom:26px;min-height:44px;padding:0 18px;border-radius:12px;border:2px solid #33406a;background:#141b31;color:#e6ecfa;font:800 15px ${FONT};cursor:pointer}
  .wr-skip:hover{border-color:#ffd23f;color:#ffd23f}
  `;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  // ---------- tiny DOM helper ----------
  function el(tag, cls, text){ const e=document.createElement(tag); if(cls) e.className=cls; if(text!==undefined && text!==null) e.textContent=String(text); return e; }
  function add(parent, ...kids){ for(const k of kids) if(k) parent.appendChild(typeof k==='string' ? document.createTextNode(k) : k); return parent; }
  function btn(text, cls, onClick){ const b=el('button', cls, text); b.type='button'; b.addEventListener('click', e=>{ SFX.ensure(); SFX.play('click'); onClick(e); }); return b; }

  // ---------- prefs ----------
  const prefs = { name:'玩家', players:6, loot:75, sfx:true, tts:false, theme:'' };
  try{ const n = localStorage.getItem('wr-name'); if(n) prefs.name = n.slice(0,12);
       const o = JSON.parse(localStorage.getItem('wr-settings')||'null');
       if(o && typeof o==='object'){ if(o.players>=2 && o.players<=10) prefs.players=Math.round(o.players); if([45,75,120].includes(o.loot)) prefs.loot=o.loot;
         if(typeof o.sfx==='boolean') prefs.sfx=o.sfx; if(typeof o.tts==='boolean') prefs.tts=o.tts; } }catch(e){}
  function savePrefs(){ try{ localStorage.setItem('wr-name', prefs.name); localStorage.setItem('wr-settings', JSON.stringify({ players:prefs.players, loot:prefs.loot, sfx:prefs.sfx, tts:prefs.tts })); }catch(e){} }
  SFX.enabled = prefs.sfx;

  window.UI = { root, el, add, btn, prefs, savePrefs, U_now, U_sleep };
})();
