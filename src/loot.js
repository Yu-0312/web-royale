/* =====================================================================
   WEB ROYALE — loot.js  (agent B)
   Page building (50 fake websites) + loot phase.
   Exports: buildPages(themes, seed), PHASES.loot = { enter, update(dt), draw(dt) }
   Everything else is private inside the IIFE.
   ===================================================================== */
'use strict';
(function(){
  const L_FLOOR = 660, L_TIERS = [260, 390, 520], L_TH = [112, 112, 64];
  const L_REACH_X = 72, L_REACH_Y = 92;          // pickup reach ellipse (≈80px from body centre)
  const L_DOOR_W = 62, L_DOOR_H = 72;
  const L_KIND = { melee:'近戰', throw:'投擲', ranged:'遠程', armor:'護甲', heal:'補血' };
  const L_KCOL = { melee:'#ff8a3d', throw:'#ff5fa2', ranged:'#3ad0ff', armor:'#5aa9ff', heal:'#3ddc84' };
  const L_TPL = {
    shop:    { kind:'grid',    chrome:0, dark:false, nav:['首頁','全部商品','優惠','會員','購物車'], btn:'立即逛逛',
               titles:['新品上架','人氣排行','會員專屬','限時折扣','本店推薦','門市資訊','運費說明','售後服務','滿千免運','禮盒專區'] },
    news:    { kind:'rows',    chrome:1, dark:false, nav:['首頁','即時','專題','生活','評論'], btn:'閱讀全文',
               titles:['獨家報導','編輯精選','即時快訊','深度專題','讀者投書','今日焦點','生活小撇步','記者直擊','網友熱議'] },
    forum:   { kind:'threads', chrome:2, dark:true,  nav:['看板','熱門','精華區','私訊','登入'], btn:'發表新文',
               titles:['[閒聊] 有人也這樣嗎','[問題] 新手求救','[心得] 分享一下','[公告] 版規更新','[情報] 最新消息','[討論] 大家怎麼看','[推薦] 私心清單','[請益] 求解答'] },
    landing: { kind:'big',     chrome:3, dark:false, nav:['功能','方案','案例','部落格','免費試用'], btn:'免費開始',
               titles:['立即註冊','免費試用','限時優惠','下載 App','訂閱電子報','合作提案','24 小時客服','安心保證'] },
    blog:    { kind:'article', chrome:1, dark:false, nav:['文章','分類','標籤','關於','訂閱'], btn:'訂閱電子報',
               titles:['這個月我學到的事','如何把日子過好','一封讀者來信','深夜的筆記','旅行中的五個瞬間','慢慢來比較快','我在城市裡散步','關於專注'] },
    video:   { kind:'tiles',   chrome:0, dark:true,  nav:['首頁','發燒','訂閱','播放清單','稍後觀看'], btn:'立即播放',
               titles:['新片上架','熱門排行','直播中','精選合輯','幕後花絮','訂閱破萬','本週推薦','短影音專區'] },
    wiki:    { kind:'article', chrome:2, dark:false, nav:['條目','討論','歷史','工具','登入'], btn:'編輯本頁',
               titles:['條目說明','參考文獻','相關條目','編輯歷史','討論頁','分類索引','外部連結','版本差異'] },
    app:     { kind:'tiles',   chrome:3, dark:false, nav:['首頁','應用程式','遊戲','排行榜','我的'], btn:'安裝',
               titles:['編輯推薦','本週新上架','熱門免費','評分最高','開發者精選','更新日誌','同類推薦','使用者評論'] },
    auction: { kind:'list',    chrome:4, dark:false, nav:['首頁','分類','拍賣','我的出價','結帳'], btn:'立即出價',
               titles:['結標倒數','一元起標','限量釋出','同賣家商品','問與答','運費說明','面交地點','評價紀錄'] },
    recipe:  { kind:'article', chrome:4, dark:false, nav:['食譜','分類','節慶','專欄','關於'], btn:'開始做菜',
               titles:['材料清單','步驟說明','小技巧','變化吃法','心得分享','份量調整','保存方式','搭配推薦'] },
    music:   { kind:'list',    chrome:2, dark:true,  nav:['推薦','電台','歌單','我的音樂','登入'], btn:'播放全部',
               titles:['本週新歌','編輯歌單','熱門電台','重播次數最高','深夜播放','通勤精選','獨立音樂','年度回顧'] },
    campus:  { kind:'rows',    chrome:1, dark:false, nav:['首頁','公告','課程','社團','行事曆'], btn:'查看詳情',
               titles:['最新公告','選課資訊','社團招生','校園活動','獎學金','圖書館公告','體育賽事','校友專區'] },
  };
  const L_TPL_KEYS = Object.keys(L_TPL);
  const L_ADS = ['限時 5 折！','買一送一','今天免運','全館 8 折','點我抽獎','新會員好禮','只到今晚','快閃特賣'];
  const L_META = ['3 小時前','剛剛','昨天','5 分鐘前','2 天前','1 小時前'];

  let L_br = Math.random;                 // bot rng (seeded in buildPages)
  let L_view = { from:-1, t:9, dir:1 };   // human page-switch transition
  let L_near = null;                      // nearest interactable for the human {type,item|portal}
  let L_lastSec = 999, L_atkWarnT = -99, L_hintT = -9;

  // ---------- small helpers ----------
  const L_hsl = (h,s,l,a) => a===undefined ? `hsl(${((h%360)+360)%360},${s}%,${l}%)` : `hsla(${((h%360)+360)%360},${s}%,${l}%,${a})`;
  function L_fit(s, maxW, size, weight=700){
    s = String(s); if(txtW(s,size,weight) <= maxW) return s;
    while(s.length > 1 && txtW(s+'…',size,weight) > maxW) s = s.slice(0,-1);
    return s+'…';
  }
  function L_split(r, n, x0, x1, gap){
    const ws=[]; for(let i=0;i<n;i++) ws.push(0.75 + r()*0.5);
    const sum = ws.reduce((a,b)=>a+b,0), avail = x1-x0-gap*(n-1);
    let x = x0; return ws.map(w => { const bw = Math.round(avail*w/sum); const o = { x, w:bw }; x += bw+gap; return o; });
  }
  // boxes above a lower row: each lower box spawns one with probability prob
  function L_above(r, lower, prob, minN){
    let out = [];
    for(let tries=0; tries<6 && out.length<minN; tries++){
      out = [];
      for(const L of lower){
        if(r() > prob) continue;
        const w = clamp(Math.round(L.w*(0.75+r()*0.35)), 150, 560);
        let x = Math.round(L.x + (L.w-w)/2 + (r()-0.5)*40); x = clamp(x, 16, 1024-w);
        const prev = out[out.length-1];
        if(prev && x < prev.x+prev.w+12) x = prev.x+prev.w+12;
        if(x+w > 1024) continue;
        out.push({ x, w });
      }
    }
    return out;
  }
  // 版面種類（12 個站台模板各自指定一種，讓每頁長得不太一樣）
  function L_layout(r, tpl){
    const rows = [[],[],[]];   // tier 0=260, 1=390, 2=520
    const kind = (L_TPL[tpl] && L_TPL[tpl].kind) || 'grid';
    const S_ = (t, arr, style) => arr.forEach(b => rows[t].push({ x:b.x, w:b.w, style }));
    if(kind === 'grid'){                       // 商品格
      const r2 = L_split(r, r()<0.5?3:4, 16, 1024, 12), r1 = L_split(r, r()<0.5?4:5, 16, 1024, 14);
      S_(2, r2, 'promo'); S_(1, r1, 'card'); S_(0, L_above(r, r1, 0.6, 2), 'card');
    } else if(kind === 'rows'){                // 新聞／公告列
      S_(2, L_split(r, 2, 16, 1024, 14), 'row'); const r1 = L_split(r, 3, 16, 1024, 14); S_(1, r1, 'row');
      const aw = 540 + Math.floor(r()*100), left = r()<0.5;
      rows[0].push({ x: left?16:1024-aw, w:aw, style:'article' });
      if(r()<0.75){ const w=260+Math.floor(r()*80); rows[0].push({ x: left?1024-w-10:26, w, style:'ad' }); }
    } else if(kind === 'threads'){             // 論壇討論串
      S_(2, L_split(r, r()<0.5?1:2, 16, 1024, 14), 'thread');
      const r1 = L_split(r, 2, 16, 1024, 16); S_(1, r1, 'thread');
      S_(0, L_split(r, 2, 40+Math.floor(r()*40), 990-Math.floor(r()*40), 24), 'thread');
    } else if(kind === 'big'){                 // 行銷大版
      S_(2, L_split(r, 2, 16, 1024, 14), 'ad');
      S_(1, L_split(r, 3, 40, 1000, 30), 'feature');
      const cw = 400 + Math.floor(r()*80); rows[0].push({ x: 300+Math.floor(r()*160)-40, w:cw, style:'cta' });
      if(r()<0.6) rows[0].push({ x: 16, w: 210, style:'ad' });
      rows[0].sort((a,b)=>a.x-b.x);
      if(rows[0].length===2 && rows[0][0].x+rows[0][0].w+12 > rows[0][1].x) rows[0][1].x = rows[0][0].x+rows[0][0].w+12;
    } else if(kind === 'tiles'){               // 影音／應用程式磚
      S_(2, L_split(r, r()<0.5?2:3, 16, 1024, 16), 'card');
      const r1 = L_split(r, 3, 16, 1024, 16); S_(1, r1, 'card');
      S_(0, L_above(r, r1, 0.7, 2), 'card');
    } else if(kind === 'article'){             // 文章／百科
      S_(2, L_split(r, 2, 16, 1024, 14), 'promo');
      const aw = 560 + Math.floor(r()*140), x0 = 24 + Math.floor(r()*24);
      rows[1].push({ x:x0, w:aw, style:'article' });
      if(r()<0.85){ const x2 = x0 + aw + 16, w2 = 1024 - x2 - 16; if(w2 > 170) rows[1].push({ x:x2, w:w2, style:'card' }); }
      S_(0, L_split(r, 2, 16, 1024, 14), 'card');
    } else {                                   // list：拍賣／歌單（整排清單）
      S_(2, L_split(r, 2, 16, 1024, 12), 'promo');
      S_(1, L_split(r, 3, 16, 1024, 12), 'promo');
      S_(0, L_split(r, r()<0.5?2:3, 16, 1024, 12), 'promo');
    }
    return rows;
  }
  // 站台順序：洗牌成一疊，連續兩頁絕不重複同一個模板
  function L_tplSeq(r, n){
    const out = [], keys = L_TPL_KEYS.slice();
    let pool = [];
    for(let i=0;i<n;i++){
      if(!pool.length){
        pool = shuffle(r, keys.slice());
        if(out.length && pool[0] === out[out.length-1] && pool.length > 1) pool.push(pool.shift());
      }
      out.push(pool.shift());
    }
    return out;
  }
  // climbX: where to jump from the tier below to land on this box (must overlap a lower box with margin)
  function L_link(rowsB){
    for(const b of rowsB[2]){ b.climbX = b.x + b.w/2; b.under = null; }
    for(const t of [1,0]){
      rowsB[t] = rowsB[t].filter(b => {
        let best = null, bd = 1e9;
        for(const L of rowsB[t+1]){
          const a = Math.max(b.x, L.x)+18, z = Math.min(b.x+b.w, L.x+L.w)-18;
          if(z < a) continue;
          const cx = clamp(b.x+b.w/2, a, z), d = Math.abs(cx - (b.x+b.w/2));
          if(d < bd){ bd = d; best = { cx, L }; }
        }
        if(!best) return false;
        b.climbX = best.cx; b.under = best.L; return true;
      });
    }
  }
  function L_slot(b){
    if(b.h < 80 || b.style==='promo') return { x:b.x+34, y:b.y+b.h/2, size:34 };
    if(b.style==='card' || b.style==='feature') return { x:b.x+b.w/2, y:b.y+40, size:48 };
    if(b.style==='article') return { x:b.x+85, y:b.y+54, size:56 };
    if(b.style==='ad' || b.style==='cta') return { x:b.x+52, y:b.y+b.h/2, size:48 };
    return { x:b.x+50, y:b.y+50, size:46 };   // row / thread thumbnail
  }

  // ---------- buildPages ----------
  function buildPages(themes, seed){
    const r = rng((seed>>>0) ^ 0x10a7b00b);
    L_br = rng((seed>>>0) ^ 0x5eed1007);
    const n = themes.length;
    const pages = [];
    const tplSeq = L_tplSeq(r, n);
    for(let i=0;i<n;i++){
      const th = themes[i], tpl = tplSeq[i], T = L_TPL[tpl];
      const rows = L_layout(r, tpl); L_link(rows);
      const titles = shuffle(r, T.titles.slice()); let ti = 0;
      const boxes = [];
      rows.forEach((row,t) => row.forEach(b => {
        const box = { x:b.x, y:L_TIERS[t], w:b.w, h:L_TH[t], tier:t, style:b.style, climbX:b.climbX, under:null, _u:b.under,
          title: titles[ti++ % titles.length], meta: pick(r, L_META) + ' · ' + (tpl==='forum' ? `推 ${2+Math.floor(r()*98)}` : `${10+Math.floor(r()*990)} 人看過`),
          ad: pick(r, L_ADS), price: 0, item:-1, lines: 1+Math.floor(r()*2), stock: r()<0.5 ? '缺貨中' : '即將上架' };
        b._box = box; boxes.push(box);
      }));
      for(const box of boxes){ box.under = box._u ? boxes.indexOf(box._u._box) : -1; delete box._u; }
      rows.forEach(row => row.forEach(b => delete b._box));
      // items: 2–4 of the theme's 4, in distinct boxes, upper tiers preferred
      const defs = shuffle(r, th.items.slice()).slice(0, 2 + Math.floor(r()*3));
      const cand = shuffle(r, boxes.slice()).sort((a,b) => (a.tier===2) - (b.tier===2));
      const items = [];
      defs.forEach((def, k) => {
        const box = cand[k]; if(!box) return;
        const s = L_slot(box), bi = boxes.indexOf(box);
        box.item = items.length; box.price = 80 + def.power*90 + Math.floor(r()*9)*10;
        items.push({ id: i*10+k, def, page:i, box:bi, x:s.x, y:s.y, size:s.size, taken:false, takenBy:'' });
      });
      // 跳躍點（提示用，不是觸發條件）：每張可爬的卡片，在它下方的表面上放一個
      const pads = [];
      for(const box of boxes){
        const sy = box.under >= 0 ? boxes[box.under].y : L_FLOOR;
        const sx = Math.round(box.climbX);
        if(pads.some(q => Math.abs(q.x - sx) < 44 && Math.abs(q.y - sy) < 2)) continue;
        pads.push({ x:sx, y:sy });
      }
      pages.push({ index:i, name:th.name, slug:th.slug, hue:th.hue|0, headline:th.headline, tagline:th.tagline, tpl, dark:T.dark,
        chrome:T.chrome, kind:T.kind, nav:T.nav, btn:T.btn, heroEmoji: th.items[0] ? th.items[0].emoji : '', boxes, items, portals:[], pads,
        plats: boxes.map(b => ({ x:b.x, y:b.y, w:b.w })) });
    }
    // portals: ring i → i+1 guarantees a strongly-connected graph, plus 1–2 random extra links
    for(let i=0;i<n;i++){
      const targets = [ (i+1)%n ];
      const extra = 1 + (r()<0.5 ? 1 : 0);
      for(let k=0;k<extra*4 && targets.length<1+extra;k++){
        const t = Math.floor(r()*n); if(t!==i && !targets.includes(t)) targets.push(t);
      }
      shuffle(r, targets);
      const m = targets.length, slotW = (1040-80)/m;
      pages[i].portals = targets.map((to,k) => ({ x: Math.round(40 + slotW*(k+0.5) + (r()-0.5)*(slotW-120)), y: L_FLOOR, to, label: '→ '+pages[to].name }));
    }
    S.pages = pages;
    // place every entity on its own random page, dropped in from the top
    const order = shuffle(r, pages.map(p => p.index));
    S.ents.forEach((e, k) => {
      const pi = order[k % n];
      e.page = pi; e.space = 'page:'+pi; e.stats.pages.add(pi);
      e.x = 120 + r()*800; e.y = TOP + 20; e.vx = 0; e.vy = 0; e.grounded = false;
      e.ai = { goal:null, think: 0.6 + r()*0.8, pageT:0, best:1e9, stuckT:0, skip:new Set(), picks:0 };
    });
    L_view = { from:-1, t:9, dir:1 }; L_near = null; L_lastSec = 999; L_atkWarnT = -99;
  }

  // ---------- shared mechanics ----------
  const L_inReach = (e, it) => { const dx=(it.x-e.x)/L_REACH_X, dy=(it.y-(e.y-ENT_H/2))/L_REACH_Y; return dx*dx+dy*dy <= 1; };
  const L_atDoor = (e, po) => e.grounded && Math.abs(e.y-L_FLOOR) < 2 && Math.abs(e.x-po.x) < L_DOOR_W/2+6;
  function L_take(e, it, quiet){
    if(it.taken) return '';
    const p = S.pages[e.page];
    it.taken = true; it.takenBy = e.name;
    const res = giveItem(e, it.def);
    addBurst(e.space, it.x, it.y, L_KCOL[it.def.kind] || '#ffe680', 12);
    addFloat(e.space, it.x, it.y-30, `${it.def.emoji} ${it.def.name}`, e===S.me ? C.yel : '#fff', 16);
    if(e===S.me){
      if(!quiet){ SFX.play('pickup'); toast(`+ ${it.def.emoji} ${it.def.name}  ${res}`, C.yel); }
      addFeed(`${e.name} 在 ${p.name} 拿走了 ${it.def.emoji}${it.def.name}`, C.yel);
    } else addFeed(`${e.name} 在 ${p.name} 拿走了 ${it.def.emoji}${it.def.name}`, e.color);
    return res;
  }
  function L_enter(e, po){
    const from = e.page, to = po.to, tp = S.pages[to];
    addBurst(e.space, e.x, e.y-24, '#7ab8ff', 14);
    const back = tp.portals.find(q => q.to === from);
    e.page = to; e.space = 'page:'+to; e.stats.pages.add(to);
    e.x = back ? back.x + (L_br()<0.5?-1:1)*20 : 80 + L_br()*880; e.y = L_FLOOR; e.vx = 0; e.vy = 0; e.dropT = 0;
    addBurst(e.space, e.x, e.y-24, '#7ab8ff', 14);
    if(e===S.me){
      SFX.play('portal');
      L_view = { from, t:0, dir: (to > from ? 1 : -1) };
    } else {
      e.ai.goal = null; e.ai.think = 0.9 + L_br()*1.1; /* "reading" the new page */ e.ai.pageT = 0; e.ai.best = 1e9; e.ai.stuckT = 0; e.ai.picks = 0;
    }
  }

  // ---------- 關鍵詞指令：任何地方喊出來都會觸發 ----------
  function L_walk(e){ const ax = (KEY.right?1:0) - (KEY.left?1:0); e.vx = ax*SPEED; if(ax) e.face = ax; }
  function L_nearItem(e){
    const p = S.pages[e.page]; if(!p) return null;
    let best = null, bd = 1e9;
    for(const it of p.items){
      if(it.taken || !L_inReach(e, it)) continue;
      const d = Math.hypot(it.x-e.x, it.y-(e.y-ENT_H/2));
      if(d < bd){ bd = d; best = it; }
    }
    return best;
  }
  function L_doorAt(e){
    const p = S.pages[e.page]; if(!p) return null;
    for(const po of p.portals) if(L_atDoor(e, po)) return po;
    return null;
  }
  function L_padAt(e){
    const p = S.pages[e.page]; if(!p || !e.grounded) return null;
    for(const pd of p.pads) if(Math.abs(e.y-pd.y) < 3 && Math.abs(e.x-pd.x) < 46) return pd;
    return null;
  }
  function L_hintKey(me){
    if(!me || !me.alive || !S.pages[me.page]) return '';
    if(L_nearItem(me)) return 'take';
    if(!me.grounded && me.jumps > 0 && me.jumps < 2) return 'jump';
    if(L_padAt(me)) return 'jump';
    if(L_doorAt(me)) return 'teleport';
    if(me.grounded && me.y < L_FLOOR-4) return 'crouch';
    return '';
  }
  function L_keyHints(){
    if(S.time - L_hintT < 6) return;
    let s = '';
    if(KEY.up) s = '往上：要站到黃色「跳躍點」說「跳」';
    else if(KEY.down) s = '往下：說「蹲」就會穿下去';
    else if(KEY.use) s = '拿東西要說「拿取」、換頁要說「傳送」';
    if(!s) return;
    L_hintT = S.time; toast(s, C.org);
  }
  function L_cmd(key){
    const me = S.me;
    if(window.__WR_PAUSED) return { ok:false, msg:'遊戲暫停中，先按 Esc 繼續' };
    if(S.phase !== 'loot') return { ok:false, msg:'現在不能使用' };
    if(!me || !me.alive) return { ok:false, msg:'你已經出局了' };
    if(key === 'take'){
      let it = L_nearItem(me);
      if(!it){
        const p = S.pages[me.page];
        let bd = 1e9;
        for(const o of (p ? p.items : [])){
          if(o.taken) continue;
          const d = Math.abs(o.x - me.x) + Math.abs(o.y - me.y) * 0.5;
          if(d < bd){ bd = d; it = o; }
        }
      }
      if(!it) return { ok:false, msg:'這一頁沒東西了，說「傳送」去下一頁' };
      const res = L_take(me, it, true);
      L_near = null;
      try{ SFX.play('pickup'); }catch(e){}
      return { ok:true, msg:`拿取 ${it.def.emoji} ${it.def.name} · ${res}` };
    }
    if(key === 'jump'){
      if(me.grounded){
        me.vy = -JUMP_V; me.grounded = false; me.jumps = 1;
        try{ SFX.play('jump'); }catch(e){}
        return { ok:true, msg:'起跳！空中再喊一次「跳」＝ 二段跳' };
      }
      if((me.jumps || 0) < 2){
        me.vy = -JUMP_V*0.9; me.jumps = 2;
        addBurst(me.space, me.x, me.y-30, C.cyan, 10);
        try{ SFX.play('jump'); }catch(e){}
        return { ok:true, msg:'二段跳！' };
      }
      return { ok:false, msg:'已經在空中了，落地再喊「跳」' };
    }
    if(key === 'crouch'){
      if(me.grounded && me.y < L_FLOOR-4){
        me.dropT = 0.34; me.vy = 60; me.grounded = false;
        try{ SFX.play('jump'); }catch(e){}
        return { ok:true, msg:'往下穿過平台！' };
      }
      me.squatT = 0.32;
      try{ SFX.play('jump'); }catch(e){}
      return { ok:true, msg:'蹲低！在平台、卡片上說「蹲」會往下穿' };
    }
    if(key === 'teleport'){
      const p = S.pages[me.page];
      if(!p || !p.portals.length) return { ok:false, msg:'這一頁沒有傳送門' };
      let po = L_doorAt(me), bd = 1e9;
      if(!po) for(const o of p.portals){ const d = Math.abs(o.x - me.x); if(d < bd){ bd = d; po = o; } }
      const nm = S.pages[po.to].name;
      L_enter(me, po); L_near = null;
      return { ok:true, msg:`傳送到 ${nm}` };
    }
    // 吃／揮／丟／格檔：任何時候都能喊，效果看身上有什麼
    if(key === 'eat' || key === 'swing' || key === 'throw' || key === 'block' || key === 'dodge') return window.ACT_do(key, me);
    return { ok:false, msg:'未知的關鍵詞' };
  }

  // 現在能做的事（給指令列顯示用，最多 6 個）
  function L_chips(me){
    if(!me || !me.alive) return [];
    const out = [];
    const push = k => { if(k && out.indexOf(k) < 0) out.push(k); };
    push(L_hintKey(me));
    if(L_nearItem(me)) push('take');
    if(L_padAt(me) || !me.grounded) push('jump');
    if(me.grounded && me.y < L_FLOOR - 4) push('crouch');
    if(L_doorAt(me)) push('teleport');
    push('dodge');
    for(const k of window.ACT_chips(me)) push(k);
    return out.slice(0, 6);
  }

  // ---------- bot AI ----------
  function L_botGoalItem(e, p){
    let best = null, bd = 1e9;
    for(const it of p.items){
      if(it.taken || e.ai.skip.has(it.id)) continue;
      const d = Math.abs(it.x-e.x) + Math.abs(p.boxes[it.box].y - e.y)*1.6;
      if(d < bd){ bd = d; best = it; }
    }
    return best;
  }
  function L_botGoalPortal(e, p){
    const score = po => { const tp = S.pages[po.to]; let s = L_br()*2;
      if(tp.items.some(it=>!it.taken)) s += 3; if(!e.stats.pages.has(po.to)) s += 2;
      if(S.ents.some(o => o!==e && o.page===po.to)) s += 1; return s; };
    let best = null, bs = -1; for(const po of p.portals){ const s = score(po); if(s > bs){ bs = s; best = po; } }
    return best;
  }
  function L_newGoal(e, p, forcePortal){
    const ai = e.ai; ai.best = 1e9; ai.stuckT = 0; ai.goalT = 0;
    const it = forcePortal ? null : L_botGoalItem(e, p);
    ai.goal = it ? { type:'item', item:it } : { type:'portal', portal:L_botGoalPortal(e, p) };
  }
  // navigate on one-way tiers toward (tx, target box or floor).
  // returns [dir, jump, drop, waypointX, waypointY] (waypoint is used for stuck detection)
  function L_nav(e, p, tx, box){
    const ty = box ? box.y : L_FLOOR, dx = tx - e.x;
    if(Math.abs(e.y - ty) < 3) return [Math.abs(dx) > 6 ? Math.sign(dx) : 0, false, false, tx, ty];
    if(e.y > ty){            // target above: climb the chain of boxes beneath it, one tier at a time
      let N = box;
      while(N.under >= 0 && p.boxes[N.under].y < e.y - 3) N = p.boxes[N.under];
      const cdx = N.climbX - e.x;
      if(Math.abs(cdx) > 10) return [Math.sign(cdx), false, false, N.climbX, N.y];
      return [0, e.grounded, false, N.climbX, N.y];
    }
    // target below: walk toward it (falling off edges) and drop through when above it
    if(Math.abs(dx) < 30) return [Math.abs(dx) > 6 ? Math.sign(dx) : 0, false, true, tx, ty];
    return [Math.sign(dx), false, false, tx, ty];
  }
  function L_botUpdate(e, dt){
    const ai = e.ai, p = S.pages[e.page];
    ai.pageT += dt;
    if(ai.think > 0){ ai.think -= dt; botMove(e, 0, false, false, L_FLOOR); return; }
    if(ai.goal && (ai.goal.type==='item' ? (ai.goal.item.taken || ai.goal.item.page !== e.page) : !p.portals.includes(ai.goal.portal))) ai.goal = null;
    if(!ai.goal) L_newGoal(e, p, ai.picks >= 2 || (ai.picks >= 1 && L_br() < 0.7) || (e.stats.items >= 5 && L_br() < 0.6));
    if(ai.pageT > 12 && ai.goal.type !== 'portal') L_newGoal(e, p, true);
    const g = ai.goal;
    let tx, box;
    if(g.type==='item'){ tx = g.item.x; box = p.boxes[g.item.box]; tx = clamp(tx, box.x+16, box.x+box.w-16); }
    else { tx = g.portal.x; box = null; }
    const [dir, jump, drop, wx, wy] = L_nav(e, p, tx, box);
    const wk = Math.round(wx)+','+wy;
    if(wk !== ai.wk){ ai.wk = wk; ai.best = 1e9; ai.stuckT = 0; }
    ai.goalT += dt;
    botMove(e, dir, jump, drop, L_FLOOR);
    // act
    if(g.type==='item' && L_inReach(e, g.item) && e.grounded){
      L_take(e, g.item); ai.picks++; ai.goal = null; ai.goalT = 0; ai.think = 0.5 + L_br()*0.7; return;
    }
    if(g.type==='portal' && L_atDoor(e, g.portal) && Math.abs(e.x-g.portal.x) < 14){ L_enter(e, g.portal); return; }
    // stuck detection
    const d = Math.abs(wx - e.x) + Math.abs(wy - e.y);
    if(d < ai.best - 6){ ai.best = d; ai.stuckT = 0; }
    else if((ai.stuckT += dt) > 2.5 || ai.goalT > 10){
      if(g.type==='item'){ ai.skip.add(g.item.id); L_newGoal(e, p, L_br()<0.5); }
      else { ai.goal = { type:'portal', portal: pick(L_br, p.portals) }; ai.best = 1e9; ai.stuckT = 0; ai.goalT = 0; }
    }
  }

  // ---------- phase ----------
  PHASES.loot = {
    enter(){
      announce('搜刮開始！直接喊關鍵詞：拿取、跳、蹲、傳送；拿到東西還能說吃、揮、丟、格檔。');
      addFeed('🔎 搜刮開始！看到東西喊「拿取」就會拿到', C.org);
      L_lastSec = 999; L_atkWarnT = -99; L_hintT = -9;
      VOICE_PREP.open(L_cmd);
    },
    update(dt){
      S.lootLeft -= dt;
      const sec = Math.ceil(S.lootLeft);
      if(sec !== L_lastSec){
        if(sec === 10 && L_lastSec > 10){ announce('剩下十秒！'); toast('剩下十秒！', C.red); addFeed('⏳ 剩下十秒！', C.red); }
        if(sec <= 10 && sec > 0) SFX.play('tick');
        L_lastSec = sec;
      }
      if(S.lootLeft <= 0){ setPhase('timeup'); return; }
      if(L_view.t < 9) L_view.t += dt;
      // human
      const me = S.me;
      if(me && me.alive){
        L_walk(me);                        // 左右用鍵盤，上下與互動要說關鍵詞
        if(me.grounded) me.jumps = 0;
        handleInventoryInput(me);
        L_keyHints();
        if(pressed('attack') && S.time - L_atkWarnT > 5){ L_atkWarnT = S.time; toast('搜刮階段不能攻擊，先找武器！', C.org); }
      }
      for(const e of S.ents){
        if(!e.alive) continue;
        tickTimers(e, dt);
        if(e.bot) L_botUpdate(e, dt);
        const p = S.pages[e.page];
        stepPhysics(e, p.plats, L_FLOOR, 0, PW, dt);
      }
      // nearest interactable for the human
      L_near = null;
      if(me && me.alive){
        const p = S.pages[me.page]; let bd = 1e9;
        for(const it of p.items){ if(it.taken || !L_inReach(me, it)) continue;
          const d = Math.hypot(it.x-me.x, it.y-(me.y-ENT_H/2)); if(d < bd){ bd = d; L_near = { type:'item', item:it }; } }
        if(!L_near) for(const po of p.portals){ if(L_atDoor(me, po)){ L_near = { type:'portal', portal:po }; break; } }
      }
      PREP.setHint(L_hintKey(me));
      PREP.setChips(L_chips(me));
    },
    draw(dt){
      dt = dt || 1/60;
      const me = S.me, cur = S.pages[me.page];
      ctx.fillStyle = C.bg; ctx.fillRect(0, 0, PW, H);
      const k = L_view.t < 0.35 ? eio(L_view.t/0.35) : 1;
      if(k < 1 && L_view.from >= 0){
        L_drawScene(S.pages[L_view.from], -L_view.dir*PW*k, false);
        L_drawScene(cur, L_view.dir*PW*(1-k), true);
        ctx.fillStyle = `rgba(255,255,255,${0.35*Math.sin(k*Math.PI)})`; ctx.fillRect(0, TOP, PW, H-TOP);
      } else L_drawScene(cur, 0, true);
      const nn = String(cur.index+1).padStart(2,'0');
      drawChrome('搜刮階段', C.org, `royale://page-${nn}/${cur.slug}`, fmtTime(S.lootLeft), S.lootLeft <= 10);
      if(S.lootLeft <= 10){   // red pulse on the edges
        const a = 0.25 + 0.2*Math.sin(S.time*8);
        ctx.strokeStyle = `rgba(255,77,94,${a})`; ctx.lineWidth = 8; ctx.strokeRect(4, TOP+4, PW-8, H-TOP-8);
      }
      drawToasts(dt);
      drawSidebar(L_drawMini);
    },
  };

  // ---------- drawing: page ----------
  function L_drawScene(p, ox, live){
    ctx.save(); ctx.beginPath(); ctx.rect(0, TOP, PW, H-TOP); ctx.clip(); ctx.translate(ox, 0);
    L_drawPage(p);
    const sp = 'page:'+p.index;
    for(const e of S.ents) if(e.alive && e.page===p.index && e!==S.me) drawChar(e, e.x, e.y, { hpBar:false });
    if(S.me.alive && S.me.page===p.index){
      drawChar(S.me, S.me.x, S.me.y, { hpBar:false });
      if(S.me.blockT > 0) drawBlockArc(S.me.x, S.me.y, S.me.blockT);
    }
    drawFx(sp, 0, 0);
    if(live && S.me.alive && S.me.page === p.index && L_view.t >= 0.35) L_drawPrompt(p);
    ctx.restore();
  }
  // ---------- 站台外框：導覽列 5 種排法 ----------
  function L_drawNav(p, ch){
    const h = p.hue, dk = p.dark;
    ctx.fillStyle = dk ? L_hsl(h,25,17) : L_hsl(h,55,32); ctx.fillRect(0, TOP, PW, 44);
    const logoX = (ch === 3) ? 34 : 34;
    ctx.fillStyle = L_hsl(h+30,85,62); ctx.beginPath(); ctx.arc(logoX, TOP+22, 14, 0, 7); ctx.fill();
    txt(p.name.slice(0,1), logoX, TOP+28, 15, '#141824', 900, 'center');
    txt(p.name, logoX+22, TOP+29, 19, '#fff', 900);
    const put = (items, x0, size, gap) => {
      let nx = x0;
      items.forEach((s,j) => { txt(s, nx, TOP+28, size, j===0 ? '#fff' : 'rgba(255,255,255,.72)', j===0?800:600); nx += txtW(s,size,600) + gap; });
      return nx;
    };
    if(ch === 2){                                  // 靠右
      const tot = p.nav.reduce((a,s)=>a+txtW(s,14,600),0) + 22*(p.nav.length-1);
      put(p.nav, PW - 168 - tot, 14, 22);
    } else if(ch === 3){                           // 置中
      const tot = p.nav.reduce((a,s)=>a+txtW(s,13,600),0) + 18*(p.nav.length-1);
      put(p.nav, Math.max(PW/2 - tot/2 + 60, logoX + 40 + txtW(p.name,19,900)), 13, 18);
    } else put(p.nav, 600, 14, 22);                // 靠左（預設）
    if(ch === 4){                                  // 搜尋做成有框膠囊
      rr(PW-158, TOP+10, 142, 24, 12); ctx.fillStyle = 'rgba(255,255,255,.10)'; ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1; ctx.stroke();
      txt('🔍 搜尋', PW-148, TOP+27, 12, 'rgba(255,255,255,.62)', 600);
    } else {
      rr(PW-150, TOP+10, 134, 24, 12); ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.fill();
      txt('搜尋…', PW-136, TOP+27, 12, 'rgba(255,255,255,.6)', 600);
    }
  }
  // ---------- 主視覺 5 種 ----------
  function L_drawMasthead(p, ch){
    const h = p.hue, dk = p.dark, hy = TOP+44, hh = 152;
    const grad = () => {
      const g = ctx.createLinearGradient(0, hy, PW, hy+hh);
      if(dk){ g.addColorStop(0, L_hsl(h,40,22)); g.addColorStop(1, L_hsl(h+40,45,16)); }
      else { g.addColorStop(0, L_hsl(h,72,56)); g.addColorStop(1, L_hsl(h+35,70,44)); }
      return g;
    };
    if(ch === 2){                                   // 白底麵包屑 + 特大標題
      ctx.fillStyle = dk ? L_hsl(h,20,14) : '#fff'; ctx.fillRect(0, hy, PW, hh);
      txt('首頁  ›  ' + p.nav[1] + '  ›  ' + p.name, 40, hy+30, 12, dk ? 'rgba(255,255,255,.55)' : '#8a93a8', 600);
      txt(L_fit(p.headline, 700, 34, 900), 40, hy+82, 34, dk ? '#fff' : '#1d2333', 900);
      txt(L_fit(p.tagline, 700, 16, 600), 42, hy+110, 16, dk ? 'rgba(255,255,255,.72)' : '#5a6478', 600);
      const bw = txtW(p.btn,14,800)+34;
      rr(42, hy+122, bw, 28, 14); ctx.fillStyle = L_hsl(h,70,dk?55:56); ctx.fill();
      txt(p.btn, 42+bw/2, hy+141, 14, '#fff', 800, 'center');
      if(p.heroEmoji) drawEmoji(p.heroEmoji, 880, hy+hh/2+10, 96, -0.1, 0.14);
      ctx.fillStyle = dk ? 'rgba(255,255,255,.12)' : L_hsl(h,40,88); ctx.fillRect(0, hy+hh-1, PW, 1);
      return;
    }
    if(ch === 4){                                   // 內縮圓角面板
      ctx.fillStyle = dk ? L_hsl(h,22,11) : L_hsl(h,35,95); ctx.fillRect(0, hy, PW, hh);
      rr(16, hy+12, PW-32, hh-24, 16);
      const g2 = ctx.createLinearGradient(16, hy, PW-16, hy+hh);
      if(dk){ g2.addColorStop(0, L_hsl(h,38,20)); g2.addColorStop(1, L_hsl(h+30,42,14)); }
      else { g2.addColorStop(0, L_hsl(h,70,54)); g2.addColorStop(1, L_hsl(h+30,68,42)); }
      ctx.fillStyle = g2; ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.14)'; ctx.lineWidth = 1.5; ctx.stroke();
      rr(PW-320, hy+26, 268, hh-52, 12); ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.fill();
      if(p.heroEmoji) drawEmoji(p.heroEmoji, PW-186, hy+hh/2+6, 86, -0.08, 0.15);
      txt(L_fit(p.headline, 560, 30, 900), 44, hy+66, 30, '#fff', 900);
      txt(L_fit(p.tagline, 560, 15, 600), 46, hy+92, 15, 'rgba(255,255,255,.86)', 600);
      const bw = txtW(p.btn,13,800)+30;
      rr(46, hy+104, bw, 27, 13); ctx.fillStyle = '#fff'; ctx.fill();
      txt(p.btn, 46+bw/2, hy+122, 13, L_hsl(h,60,38), 800, 'center');
      return;
    }
    if(ch === 3){                                   // 置中：巨大淡 emoji 當底
      ctx.fillStyle = grad(); ctx.fillRect(0, hy, PW, hh);
      if(p.heroEmoji) drawEmoji(p.heroEmoji, PW/2, hy+hh/2+8, 190, 0, 0.10);
      ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(0, hy, PW, hh);
      txt(L_fit(p.headline, 760, 38, 900), PW/2, hy+62, 38, '#fff', 900, 'center');
      txt(L_fit(p.tagline, 700, 16, 600), PW/2, hy+90, 16, 'rgba(255,255,255,.9)', 600, 'center');
      const bw = txtW(p.btn,14,800)+38;
      rr(PW/2-bw/2, hy+106, bw, 30, 15); ctx.fillStyle = dk ? L_hsl(h,75,62) : '#fff'; ctx.fill();
      txt(p.btn, PW/2, hy+126, 14, dk ? '#111' : L_hsl(h,60,35), 800, 'center');
      return;
    }
    if(ch === 1){                                   // 斜切色塊 + 右側圖卡
      ctx.fillStyle = grad(); ctx.fillRect(0, hy, PW, hh);
      ctx.fillStyle = 'rgba(255,255,255,.10)';
      ctx.beginPath(); ctx.moveTo(PW*0.52, hy); ctx.lineTo(PW, hy); ctx.lineTo(PW, hy+hh); ctx.lineTo(PW*0.40, hy+hh); ctx.closePath(); ctx.fill();
      rr(PW-300, hy+18, 250, hh-36, 12); ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.fill();
      if(p.heroEmoji) drawEmoji(p.heroEmoji, PW-175, hy+hh/2+4, 104, -0.1, 0.15);
      txt(L_fit(p.headline, 620, 34, 900), 40, hy+60, 34, '#fff', 900);
      txt(L_fit(p.tagline, 620, 16, 600), 42, hy+88, 16, 'rgba(255,255,255,.88)', 600);
      const bw = txtW(p.btn,14,800)+32;
      rr(42, hy+104, bw, 30, 15); ctx.fillStyle = dk ? L_hsl(h,70,60) : '#fff'; ctx.fill();
      txt(p.btn, 42+bw/2, hy+124, 14, dk ? '#111' : L_hsl(h,60,35), 800, 'center');
      return;
    }
    // chrome 0：滿版漸層 + 右側大 emoji（原始樣式）
    ctx.fillStyle = grad(); ctx.fillRect(0, hy, PW, hh);
    if(p.heroEmoji) drawEmoji(p.heroEmoji, 860, hy+hh/2+4, 150, -0.15, 0.16);
    ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.beginPath(); ctx.arc(760, hy+hh+30, 120, 0, 7); ctx.fill();
    txt(L_fit(p.headline, 640, 36, 900), 40, hy+62, 36, '#fff', 900);
    txt(L_fit(p.tagline, 640, 17, 600), 42, hy+92, 17, 'rgba(255,255,255,.88)', 600);
    const bw0 = txtW(p.btn,14,800)+32; rr(42, hy+108, bw0, 30, 15); ctx.fillStyle = dk ? L_hsl(h,70,60) : '#fff'; ctx.fill();
    txt(p.btn, 42+bw0/2, hy+128, 14, dk ? '#111' : L_hsl(h,60,35), 800, 'center');
  }
  function L_drawPage(p){
    const h = p.hue, dk = p.dark, t = S.time, ch = p.chrome|0;
    // background（依 chrome 換底紋，讓不同站台一眼看出不一樣）
    ctx.fillStyle = dk ? L_hsl(h,22,11) : L_hsl(h,35,95); ctx.fillRect(0, TOP, PW, H-TOP);
    ctx.save();
    if(ch === 2){                                   // 百科／論壇：點陣底
      ctx.fillStyle = dk ? 'rgba(255,255,255,.045)' : L_hsl(h,40,88);
      for(let x=24;x<PW;x+=34) for(let y=TOP+70;y<680;y+=34) ctx.fillRect(x,y,2,2);
    } else if(ch === 4){                            // 拍賣／食譜：斜紋底
      ctx.strokeStyle = dk ? 'rgba(255,255,255,.04)' : L_hsl(h,45,90); ctx.lineWidth = 10;
      for(let x=-H;x<PW+H;x+=44){ ctx.beginPath(); ctx.moveTo(x,TOP+44); ctx.lineTo(x+180,680); ctx.stroke(); }
    } else if(ch === 1){                            // 部落格／新聞：大色塊
      ctx.fillStyle = dk ? 'rgba(255,255,255,.03)' : L_hsl(h,55,91); ctx.fillRect(0, 300, PW, 380);
    }
    ctx.restore();
    L_drawNav(p, ch);
    L_drawMasthead(p, ch);
    const left = p.items.filter(it => !it.taken).length;
    const lbl = left ? `本頁可拿 ${left} 件` : '本頁已被搜刮一空';
    const lw = txtW(lbl,13,800)+24; rr(PW-lw-16, TOP+166, lw, 26, 13);
    ctx.fillStyle = left ? 'rgba(255,210,63,.95)' : 'rgba(0,0,0,.4)'; ctx.fill();
    txt(lbl, PW-16-lw/2, TOP+184, 13, left ? '#141824' : '#ddd', 800, 'center');
    // boxes
    for(const b of p.boxes) L_drawBox(p, b);
    for(const pd of p.pads) L_drawPad(pd, p, t);
    for(const it of p.items) L_drawItem(p, it, t);
    // doors
    for(const po of p.portals) L_drawDoor(p, po, t);
    // footer
    ctx.fillStyle = dk ? '#07090f' : '#151a28'; ctx.fillRect(0, L_FLOOR, PW, H-L_FLOOR);
    ctx.fillStyle = L_hsl(h,60,50); ctx.fillRect(0, L_FLOOR, PW, 3);
    for(const po of p.portals){
      const s = po.label, w = txtW(s,13,800);
      txt(s, po.x, L_FLOOR+24, 13, '#6fc3ff', 800, 'center');
      ctx.fillStyle = '#6fc3ff'; ctx.fillRect(po.x-w/2, L_FLOOR+28, w, 1.5);
    }
    txt(`© 2026 ${p.name} · royale://${p.slug} · 隱私權政策 · 聯絡我們`, PW/2, L_FLOOR+50, 11, 'rgba(255,255,255,.38)', 500, 'center');
  }
  function L_bars(x, y, w, n, col){
    ctx.fillStyle = col;
    for(let i=0;i<n;i++){ rr(x, y+i*12, w*(i===n-1?0.6:1), 6, 3); ctx.fill(); }
  }
  function L_drawBox(p, b){
    const h = p.hue, dk = p.dark, it = b.item >= 0 ? p.items[b.item] : null;
    const name = it ? it.def.name : b.title;
    const shadow = () => { rr(b.x+2, b.y+4, b.w, b.h, 10); ctx.fillStyle = 'rgba(0,0,0,.10)'; ctx.fill(); };
    const ink = dk ? '#e8ecf5' : '#1d2333', sub = dk ? 'rgba(255,255,255,.45)' : '#8a93a8', bar = dk ? 'rgba(255,255,255,.12)' : 'rgba(20,30,60,.09)';
    shadow();
    if(b.style === 'ad' || b.style === 'cta'){
      const g = ctx.createLinearGradient(b.x, b.y, b.x+b.w, b.y+b.h);
      g.addColorStop(0, L_hsl(h+50,85,58)); g.addColorStop(1, L_hsl(h+10,80,48));
      rr(b.x, b.y, b.w, b.h, 10); ctx.fillStyle = g; ctx.fill();
      const tx = it ? b.x+96 : b.x+18, big = b.h < 80 ? 18 : 24;
      if(b.style === 'cta'){
        txt(L_fit(it ? name : b.title, b.x+b.w-tx-130, big, 900), tx, b.y+b.h/2+(b.h<80?6:-6), big, '#fff', 900);
        if(b.h >= 80) txt(L_fit(p.tagline, b.x+b.w-tx-130, 12, 600), tx, b.y+b.h/2+18, 12, 'rgba(255,255,255,.85)', 600);
        rr(b.x+b.w-118, b.y+b.h/2-16, 102, 32, 16); ctx.fillStyle = '#fff'; ctx.fill();
        txt(p.btn, b.x+b.w-67, b.y+b.h/2+5, 13, L_hsl(h,70,40), 900, 'center');
      } else {
        txt(L_fit(it ? name : b.ad, b.x+b.w-tx-12, big, 900), tx, b.y+b.h/2+(b.h<80?6:-4), big, '#fff', 900);
        if(b.h >= 80) txt(L_fit(it ? `${b.ad} 只要 NT$${b.price}` : `${p.name} × 合作夥伴`, b.x+b.w-tx-12, 12, 700), tx, b.y+b.h/2+20, 12, 'rgba(255,255,255,.85)', 700);
        rr(b.x+b.w-40, b.y+6, 34, 16, 4); ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fill(); txt('廣告', b.x+b.w-23, b.y+18, 10, '#fff', 800, 'center');
      }
      return;
    }
    rr(b.x, b.y, b.w, b.h, 10); ctx.fillStyle = dk ? L_hsl(h,18,19) : '#fff'; ctx.fill();
    ctx.strokeStyle = dk ? L_hsl(h,25,28) : L_hsl(h,30,86); ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = L_hsl(h,65,dk?55:52); ctx.fillRect(b.x, b.y+10, 4, b.h-20);   // top edge accent = platform
    if(b.style === 'promo' || b.h < 80){
      const tx = it ? b.x+64 : b.x+52;
      if(!it){ rr(b.x+14, b.y+b.h/2-14, 28, 28, 6); ctx.fillStyle = L_hsl(h,55,dk?30:90); ctx.fill(); }
      txt(L_fit(name, b.w-(tx-b.x)-16, 15, 800), tx, b.y+28, 15, ink, 800);
      txt(L_fit(it ? `${L_KIND[it.def.kind]} · NT$${b.price}` : b.meta, b.w-(tx-b.x)-16, 11, 600), tx, b.y+47, 11, sub, 600);
      return;
    }
    if(b.style === 'card' || b.style === 'feature'){
      rr(b.x+8, b.y+8, b.w-16, 64, 8); ctx.fillStyle = L_hsl(h,55,dk?26:92); ctx.fill();
      if(!it){
        ctx.save(); rr(b.x+8, b.y+8, b.w-16, 64, 8); ctx.clip(); ctx.strokeStyle = L_hsl(h,40,dk?32:85); ctx.lineWidth = 6;
        for(let sx=b.x-60; sx<b.x+b.w; sx+=22){ ctx.beginPath(); ctx.moveTo(sx, b.y+80); ctx.lineTo(sx+60, b.y); ctx.stroke(); }
        ctx.restore(); txt(b.stock, b.x+b.w/2, b.y+45, 13, L_hsl(h,30,dk?70:55), 800, 'center');
      }
      txt(L_fit(name, b.w-24, 14, 800), b.x+b.w/2, b.y+90, 14, ink, 800, 'center');
      if(b.style === 'card') txt(it ? `NT$ ${b.price}` : '敬請期待', b.x+b.w/2, b.y+106, 12, L_hsl(h,70,dk?65:42), 800, 'center');
      else txt(L_fit(b.meta, b.w-24, 11, 600), b.x+b.w/2, b.y+106, 11, sub, 600, 'center');
      return;
    }
    // row / thread / article
    const tw = b.style === 'article' ? 150 : 80;
    if(b.style === 'thread' && !it){ ctx.fillStyle = L_hsl(h+(b.x%90),60,55); ctx.beginPath(); ctx.arc(b.x+50, b.y+46, 28, 0, 7); ctx.fill(); txt('@', b.x+50, b.y+54, 22, '#fff', 900, 'center'); }
    else { rr(b.x+10, b.y+10, tw, b.h-20 - (it && b.style!=='article' ? 12 : 0), 8); ctx.fillStyle = L_hsl(h,50,dk?28:90); ctx.fill(); }
    const tx = b.x + tw + 24, aw = b.w - tw - 40;
    let title = it ? (b.style==='thread' ? `[${L_KIND[it.def.kind]}] ${name} 免費送` : b.style==='article' ? `${p.name}獨家：${name}開箱` : `${name}｜${b.title}`) : b.title;
    if(b.style === 'article'){ rr(tx, b.y+12, 38, 18, 4); ctx.fillStyle = C.red; ctx.fill(); txt('頭條', tx+19, b.y+26, 11, '#fff', 800, 'center'); }
    const ty = b.style === 'article' ? b.y+52 : b.y+32;
    txt(L_fit(title, aw, b.style==='article'?18:15, 800), tx, ty, b.style==='article'?18:15, ink, 800);
    L_bars(tx, ty+12, Math.min(aw, 320), b.style==='article' ? 2 : 1 + b.lines, bar);
    txt(L_fit(b.meta, aw, 11, 600), tx, b.y+b.h-12, 11, sub, 600);
  }
  function L_drawItem(p, it, t){
    const s = it.size;
    if(it.taken){
      ctx.save(); ctx.setLineDash([5,4]); ctx.strokeStyle = p.dark ? 'rgba(255,255,255,.4)' : 'rgba(40,50,80,.4)'; ctx.lineWidth = 2;
      rr(it.x-s*0.7, it.y-s*0.6, s*1.4, s*1.2, 8); ctx.stroke(); ctx.restore();
      txt('已被拿走', it.x, it.y+4, Math.max(10, Math.round(s*0.26)), p.dark ? 'rgba(255,255,255,.55)' : '#8a93a8', 800, 'center');
      return;
    }
    const pulse = 0.5 + 0.5*Math.sin(t*4 + it.id);
    const g = ctx.createRadialGradient(it.x, it.y, 2, it.x, it.y, s*0.95);
    g.addColorStop(0, `rgba(255,224,90,${0.35+0.3*pulse})`); g.addColorStop(1, 'rgba(255,224,90,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(it.x, it.y, s*0.95, 0, 7); ctx.fill();
    drawEmoji(it.def.emoji, it.x, it.y + Math.sin(t*3 + it.id)*2, s);
    // sparkle
    const sa = t*2 + it.id; ctx.fillStyle = `rgba(255,255,255,${0.5+0.5*pulse})`;
    ctx.beginPath(); ctx.arc(it.x + Math.cos(sa)*s*0.55, it.y + Math.sin(sa)*s*0.45, 2.2, 0, 7); ctx.fill();
    const b = p.boxes[it.box];
    // kind chip（橫條式排版不放，免得壓到標題；橫條本身已經有「近戰 · NT$」字樣）
    if(!(b.style === 'promo' || b.h < 80)){
      const kc = L_KCOL[it.def.kind] || '#fff', kl = L_KIND[it.def.kind] || '';
      rr(it.x+s*0.25, it.y-s*0.62, 30, 15, 7); ctx.fillStyle = kc; ctx.fill();
      txt(kl, it.x+s*0.25+15, it.y-s*0.62+11.5, 10, '#141824', 900, 'center');
    }
    // name label (row / article / ad styles don't print the name next to the slot)
    if(!(b.style==='card' || b.style==='feature' || b.style==='promo' || b.h < 80 || b.style==='ad' || b.style==='cta')){
      const nm = it.def.name, w = txtW(nm, 11, 800)+12;
      rr(it.x-w/2, it.y+s*0.5+2, w, 16, 8); ctx.fillStyle = 'rgba(20,24,36,.82)'; ctx.fill();
      txt(nm, it.x, it.y+s*0.5+14, 11, '#ffe680', 800, 'center');
    }
  }
  function L_drawDoor(p, po, t){
    const tp = S.pages[po.to], x = po.x - L_DOOR_W/2, y = L_FLOOR - L_DOOR_H, th = tp.hue;
    rr(x-5, y-5, L_DOOR_W+10, L_DOOR_H+5, [14,14,0,0]); ctx.fillStyle = L_hsl(th,55,p.dark?40:35); ctx.fill();
    const g = ctx.createLinearGradient(0, y, 0, L_FLOOR);
    g.addColorStop(0, L_hsl(th,80,62)); g.addColorStop(1, L_hsl(th+40,80,30));
    rr(x, y, L_DOOR_W, L_DOOR_H, [10,10,0,0]); ctx.fillStyle = g; ctx.fill();
    ctx.save(); rr(x, y, L_DOOR_W, L_DOOR_H, [10,10,0,0]); ctx.clip();
    for(let k=0;k<3;k++){ const ph = ((t*0.8 + k/3) % 1); ctx.strokeStyle = `rgba(255,255,255,${0.5*(1-ph)})`; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(po.x, y+L_DOOR_H*0.5, 4+ph*30, 6+ph*40, 0, 0, 7); ctx.stroke(); }
    ctx.restore();
    txt('↗', po.x, y+L_DOOR_H*0.5+8, 22, '#fff', 900, 'center');
    if(S.me.stats.pages.has(po.to)){ rr(po.x-18, y-20, 36, 14, 7); ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fill(); txt('去過', po.x, y-9, 10, '#fff', 700, 'center'); }
  }
  // 關鍵詞提示泡泡（沒有按鍵提示了：要說出來 / 打出來）
  function L_bubble(text, x, y, col){
    col = col || C.yel;
    const w = Math.round(txtW(text, 15, 900)) + 34;
    x = clamp(x, w/2+6, PW-w/2-6);
    const bob = Math.sin(S.time*6)*2;
    rr(x-w/2, y-30+bob, w, 28, 14); ctx.fillStyle = 'rgba(12,16,28,.92)'; ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = 'rgba(12,16,28,.92)'; ctx.beginPath(); ctx.moveTo(x-6, y-2+bob); ctx.lineTo(x+6, y-2+bob); ctx.lineTo(x, y+6+bob); ctx.fill();
    txt(text, x, y-10+bob, 15, '#fff', 900, 'center');
  }
  function L_drawPrompt(p){
    const me = S.me;
    if(L_near && L_near.type === 'item'){
      const it = L_near.item, s = `說：拿取 ${it.def.emoji} ${it.def.name}`;
      // item right under/beside the player's body → put the bubble above the player's head instead of covering them
      if(Math.abs(it.x - me.x) < 70 && it.y > me.y - 110 && it.y < me.y + 90) L_bubble(s, me.x, Math.min(me.y, it.y) - 126, C.yel);
      else L_bubble(s, it.x, it.y - it.size*0.65 - 6, C.yel);
      return;
    }
    if(L_near && L_near.type === 'portal'){
      const po = L_near.portal; L_bubble(`說：傳送 → ${S.pages[po.to].name}`, po.x, L_FLOOR - L_DOOR_H - 14, C.grn); return;
    }
    if(!me.grounded && me.jumps > 0 && me.jumps < 2){ L_bubble('空中可再喊：跳', me.x, me.y - 128, C.cyan); return; }
    if(L_padAt(me)){ L_bubble('說：跳', me.x, me.y - 128, C.yel); return; }
    if(me.grounded && me.y < L_FLOOR - 4){ L_bubble('說：蹲', me.x, me.y - 128, C.cyan); return; }
  }
  function L_drawPad(pd, p, t){
    const me = S.me;
    const near = me && me.alive && me.page === p.index && Math.abs(me.x - pd.x) < 46 && Math.abs(me.y - pd.y) < 3;
    const pulse = 0.5 + 0.5*Math.sin(t*3 + pd.x*0.02);
    const g = ctx.createRadialGradient(pd.x, pd.y-4, 2, pd.x, pd.y-4, 34);
    g.addColorStop(0, `rgba(255,210,63,${0.20+0.22*pulse})`); g.addColorStop(1, 'rgba(255,210,63,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(pd.x, pd.y-4, 34, 15, 0, 0, 7); ctx.fill();
    ctx.fillStyle = near ? '#ffd23f' : 'rgba(255,210,63,.78)';
    ctx.beginPath(); ctx.ellipse(pd.x, pd.y-2, 19, 7, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(20,24,36,.5)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.strokeStyle = '#141824'; ctx.lineWidth = 2.2; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(pd.x-5, pd.y-1); ctx.lineTo(pd.x, pd.y-7); ctx.lineTo(pd.x+5, pd.y-1); ctx.stroke();
    if(near) txt('跳', pd.x, pd.y-16, 10, C.yel, 900, 'center');
  }
  // ---------- sidebar mini-map ----------
  function L_drawMini(x, y, w, h){
    const n = S.pages.length, cols = 10, rows = Math.ceil(n/cols), cw = w/cols, ch = h/rows, me = S.me;
    for(const p of S.pages){
      const cx = x + (p.index%cols)*cw, cy = y + Math.floor(p.index/cols)*ch;
      const vis = me.stats.pages.has(p.index), empty = !p.items.some(it => !it.taken);
      rr(cx+1.5, cy+1.5, cw-3, ch-3, 3);
      ctx.fillStyle = L_hsl(p.hue, empty ? 12 : 55, vis ? 58 : 26); ctx.fill();
      if(p.index === me.page){ ctx.strokeStyle = C.yel; ctx.lineWidth = 2; ctx.stroke(); }
    }
    // bots as dots (stacked inside the cell)
    const per = {};
    for(const e of S.ents){ if(!e.alive || e === me) continue; const k = per[e.page] = (per[e.page]||0)+1;
      const cx = x + (e.page%cols)*cw + 5 + ((k-1)%3)*5, cy = y + Math.floor(e.page/cols)*ch + ch - 6 - Math.floor((k-1)/3)*5;
      ctx.fillStyle = e.color; ctx.beginPath(); ctx.arc(cx, cy, 2.4, 0, 7); ctx.fill(); }
    const cx = x + (me.page%cols)*cw + cw/2, cy = y + Math.floor(me.page/cols)*ch + ch/2 - 2;
    ctx.fillStyle = C.yel; ctx.beginPath(); ctx.arc(cx, cy, 3, 0, 7); ctx.fill();
  }

  window.buildPages = buildPages;
})();
