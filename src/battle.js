/* =====================================================================
   WEB ROYALE — battle.js  (agent A)  城區決鬥
   Exports: startBattle(), PHASES.battle = { update(dt), draw(dt) }
   Everything else is private inside the IIFE.
   ===================================================================== */
'use strict';
(function(){
  // ---------- map constants ----------
  const WORLD = 2600, GROUND = 640;
  const ZONE_DELAY = 8, ZONE_DUR = 80, ZONE_L = 1000, ZONE_R = 1600;
  const FINAL_DELAY = 5, FINAL_DUR = 30, FINAL_L = 1250, FINAL_R = 1350;
  const CEIL = TOP + 64;   // highest feet position (bonk the sky above the top roofs)
  const ZONE_DPS = 6, ZONE_DPS2 = 12, FREEZE = 1.0;
  const ZONE_COL = '#b06bff';
  const BOT_CD_MUL = 1.7, BOT_CD_ADD = 0.22;   // bots attack a bit slower than the human

  // buildings: floors (one-way) at tiers 520/400/280/160 down from `top`
  const BLD = [
    { name:'拉麵店',   x:80,   w:260, top:400, wall:'#7c3a33', trim:'#ff8a5c', sign:'#ffcf6b', emoji:'🍜' },
    { name:'城區公寓', x:430,  w:290, top:160, wall:'#3d4a72', trim:'#8fa8ff', sign:'#cfdcff', emoji:'🏢' },
    { name:'咖啡廳',   x:820,  w:240, top:400, wall:'#6b4a3a', trim:'#ffb37a', sign:'#ffe1b8', emoji:'☕' },
    { name:'鐘樓',     x:1180, w:200, top:160, wall:'#574c6c', trim:'#e6c27a', sign:'#ffe9a8', emoji:'🕰️', clock:true },
    { name:'書店',     x:1480, w:260, top:280, wall:'#2f5e5a', trim:'#7fe0c4', sign:'#d6fff1', emoji:'📚' },
    { name:'便利商店', x:1840, w:280, top:400, wall:'#35588a', trim:'#5fd0ff', sign:'#e8fbff', emoji:'🏪' },
    { name:'老公寓',   x:2220, w:300, top:280, wall:'#6a3f5e', trim:'#ff9ad5', sign:'#ffd6ee', emoji:'🏠' },
  ];
  const TIERS = [520, 400, 280, 160];
  const EXTRA = [
    { x:1376, y:280, w:108, kind:'bridge' },     // sky bridge 鐘樓 → 書店
    { x:1905, y:280, w:150, kind:'board' },      // billboard on 便利商店 roof
    { x:150,  y:280, w:96,  kind:'tank' },       // water tank on 拉麵店 roof
  ];
  const FALLBACK_DEFS = [
    { name:'法式長棍', emoji:'🥖', kind:'melee', power:3 }, { name:'可頌', emoji:'🥐', kind:'throw', power:3 },
    { name:'雨傘', emoji:'☂️', kind:'melee', power:2 }, { name:'水槍', emoji:'🔫', kind:'ranged', power:3 },
    { name:'熱拿鐵', emoji:'☕', kind:'heal', power:3 }, { name:'厚片吐司', emoji:'🍞', kind:'armor', power:3 },
  ];

  let B = null;          // === S.battle
  let CACHE = null;      // static background canvases
  // camera: zoomed-in view that follows the focus both ways (characters read bigger)
  const ZOOM = 1.2, VW = PW / ZOOM, VH = (H - TOP) / ZOOM;
  const camTargetY = f => clamp(f.y - VH * 0.68, TOP, H - VH);

  // ---------- helpers ----------
  const aliveEnts = () => S.ents.filter(e => e.alive && e.space === 'battle');
  const onScreen = x => B && x > B.camX - 80 && x < B.camX + VW + 80;
  const wScore = w => w ? (w.dmg / w.cd) * (w.kind === 'melee' ? 1 : 1.15) : 0;
  function platAbove(x, y){
    for(const p of B.plats) if(x > p.x + 4 && x < p.x + p.w - 4 && p.y < y - 20 && p.y >= y - 135) return p;
    return null;
  }
  function allDefs(){
    const out = [];
    for(const t of (S.themes || [])) for(const it of (t && t.items) || []) if(it && it.kind) out.push(it);
    return out.length ? out : FALLBACK_DEFS;
  }
  function removeWeapon(e, w){
    const i = e.weapons.indexOf(w); if(i < 0) return;
    e.weapons.splice(i, 1);
    if(e.cur >= e.weapons.length) e.cur = Math.max(0, e.weapons.length - 1);
    if(e === S.me && !e.bot) toast(`${w.emoji}${w.name} 用完了`, C.mut);
  }

  // =====================================================================
  //  START
  // =====================================================================
  function startBattle(){
    const r = rng((S.seed ^ 0xBA771E) >>> 0);
    const plats = [];
    for(const b of BLD) for(const t of TIERS) if(t >= b.top) plats.push({ x:b.x, y:t, w:b.w });
    for(const p of EXTRA) plats.push({ x:p.x, y:p.y, w:p.w });
    B = S.battle = { t:0, plats, crates:[], projs:[], camX:0, shake:0, zl:0, zr:WORLD, zoneStage:0,
      spec:null, endT:-1, ended:false, winner:null, r };
    CACHE = null;   // rebuilt lazily in draw (needs VIEW_SCALE)

    // spawn spots: ground every 80px + every floor/roof centre, spread out greedily
    const spots = [];
    for(let x = 120; x <= WORLD - 120; x += 80) spots.push({ x, y:GROUND });
    for(const p of plats) spots.push({ x:p.x + p.w / 2, y:p.y });
    shuffle(r, spots);
    const ents = S.ents.filter(e => e.alive);
    const chosen = [];
    for(const minD of [300, 200, 120, 40, 0]){
      for(const s of spots){
        if(chosen.length >= ents.length) break;
        if(chosen.includes(s)) continue;
        if(chosen.every(c => Math.abs(c.x - s.x) >= minD)) chosen.push(s);
      }
    }
    shuffle(r, ents).forEach((e, i) => {
      const s = chosen[i] || { x:200 + i * 200, y:GROUND };
      Object.assign(e, { space:'battle', x:s.x, y:s.y, vx:0, vy:0, kbx:0, dropT:0, hp:100, atkCd:0, swingT:0, hurtT:0,
        healCd:0, place:0, deadT:0, face: s.x < WORLD / 2 ? 1 : -1 });
      if(e.cur >= e.weapons.length) e.cur = 0;
      e.ai = { think:r() * 0.3, dir:0, jump:false, drop:false, fire:false, react:0.35 + r() * 0.4, seeT:0, aware:240 + r() * 180, fleeT:0, engT:0, engMax:4 + r() * 4, wx:s.x, wanderT:0, backT:0,
        target:null, lastX:s.x, stuck:0, zoneAcc:0, crate:null };
    });
    // supply crates (one weapon + maybe a heal/armor) on roofs & street
    const defs = allDefs(), wdefs = defs.filter(d => d.kind === 'melee' || d.kind === 'throw' || d.kind === 'ranged');
    const hdefs = defs.filter(d => d.kind === 'heal'), adefs = defs.filter(d => d.kind === 'armor');
    const cspots = [{ x:575, y:160 }, { x:1280, y:160 }, { x:940, y:400 }, { x:1610, y:280 }, { x:1980, y:280 }, { x:2370, y:400 }, { x:770, y:GROUND }, { x:1430, y:GROUND }];
    shuffle(r, cspots).slice(0, 5).forEach(s => {
      const c = makeCrate(s.x, s.y - 2, true);
      if(wdefs.length){ const w = makeWeapon(pick(r, wdefs)); if(w) c.weapons.push(w); }
      if(hdefs.length && r() < 0.6){ const h = pick(r, hdefs); c.heals.push({ name:h.name, emoji:h.emoji, amount:healValue(h) }); }
      if(adefs.length && r() < 0.35) c.armor = armorValue(pick(r, adefs));
      B.crates.push(c);
    });
    B.camX = clamp((S.me ? S.me.x : WORLD / 2) - VW / 2, 0, WORLD - VW);
    B.camY = S.me ? camTargetY(S.me) : H - VH;
    addFeed('⚔️ 城區決鬥開始！', C.red);
    announce('城區決鬥開始！撐到最後就是贏家。');
    SFX.play('block');
    setPhase('battle');
    VOICE_BATTLE.open(B_keyword, { focus:false, chips:B_chips(S.me) });   // 決戰也能用講的：揮 / 丟 / 格檔 / 吃
  }
  function makeCrate(x, y, supply){
    return { x, y, vx:0, vy:0, kbx:0, dropT:0, grounded:false, weapons:[], heals:[], armor:0, supply:!!supply, t:0 };
  }
  const crateEmpty = c => !c.weapons.length && !c.heals.length && !c.armor;

  // =====================================================================
  //  COMBAT
  // =====================================================================
  function attack(e, aimTarget){
    if(e.atkCd > 0 || B.t < FREEZE || !e.alive) return false;
    const w = curWeapon(e), near = onScreen(e.x);
    e.atkCd = e.bot ? w.cd * BOT_CD_MUL + BOT_CD_ADD : w.cd;
    if(w.kind === 'melee'){
      e.swingT = 0.22; if(near) SFX.play('swing');
      for(const o of aliveEnts()){
        if(o === e) continue;
        const dx = (o.x - e.x) * e.face;
        if(dx >= -12 && dx <= w.range && Math.abs(o.y - e.y) <= 45){
          damage(o, w.dmg, e, w, e.face, 240 + w.power * 40);
          if(e.bot && Math.random() < 0.35) e.ai.backT = 0.35 + Math.random() * 0.5;   // reposition after a hit
        }
      }
      return true;
    }
    const p = { kind:w.kind, emoji:w.emoji, w, owner:e, dmg:w.dmg, x:e.x + e.face * 16, y:e.y - 34, rot:0, dist:0, t:0 };
    if(w.kind === 'throw'){
      p.vx = e.face * 620; p.vy = -380; p.spin = e.face * 14;
      if(aimTarget){   // bots solve for an arc that lands near the target (with a little error)
        const dx = Math.abs(aimTarget.x - p.x), dy = (aimTarget.y - 26) - p.y, tt = Math.max(0.12, dx / 620);
        p.vy = clamp((dy - 0.5 * 1100 * tt * tt) / tt, -760, 120) * (0.88 + Math.random() * 0.24);
      }
      if(near) SFX.play('throw');
    } else {
      p.vx = e.face * 950; p.vy = 0; p.spin = 0; p.range = w.range || 640;
      if(near) SFX.play('shoot');
    }
    B.projs.push(p);
    e.swingT = 0.12;
    w.ammo -= 1;
    if(w.ammo <= 0) removeWeapon(e, w);
    return true;
  }

  function damage(o, dmg, src, w, kdir, kb){
    if(!o.alive) return;
    dmg = Math.round(dmg);
    if(o.blockT > 0){            // 說「格檔」＝ 舉起武器擋，傷害只剩三成
      dmg = Math.max(1, Math.round(dmg * 0.3)); kb *= 0.35;
      addFloat('battle', o.x, o.y - 86, '格檔', C.cyan, 16);
    }
    const ab = Math.min(o.armor, dmg);
    o.armor -= ab; o.hp -= dmg - ab; o.hurtT = 0.2;
    if(src) src.dmgDealt += dmg;
    o.kbx = kdir * kb;
    if(o.grounded) o.vy = Math.min(o.vy, -170);
    const mine = o === S.me, byMe = src === S.me;
    addFloat('battle', o.x + (Math.random() - 0.5) * 14, o.y - 74, `-${dmg}`, ab >= dmg ? C.armor : mine ? C.red : byMe ? C.yel : '#fff', mine || byMe ? 22 : 17);
    addBurst('battle', o.x, o.y - 28, ab >= dmg ? C.armor : '#ffe680', 8);
    if(mine){ SFX.play('hurt'); B.shake = Math.max(B.shake, 7); }
    else if(onScreen(o.x)) SFX.play('hit');
    if(o.hp <= 0) kill(o, src, w);
  }

  function kill(v, killer, w){
    if(!v.alive) return;
    const before = aliveEnts().length;
    v.alive = false; v.hp = 0; v.place = before; v.deadT = 0; v.killer = killer || null; v.vx = 0;
    if(killer && killer !== v) killer.kills++;
    if(v.weapons.length || v.heals.length){
      const c = makeCrate(v.x, v.y - 4, false);
      c.weapons = v.weapons.slice(); c.heals = v.heals.slice();
      v.weapons = []; v.heals = []; v.cur = 0;
      B.crates.push(c);
    }
    addBurst('battle', v.x, v.y - 30, v.color, 16);
    const mine = v === S.me || killer === S.me;
    if(mine || onScreen(v.x)) SFX.play('ko');
    const line = killer ? `${killer.name} 用 ${w.emoji}${w.name} 淘汰了 ${v.name}` : `${v.name} 被毒圈吞噬了`;
    addFeed('💀 ' + line, mine ? C.yel : '#c3cde4');
    const left = before - 1;
    if(left > 1 && (mine || left <= 3)) announce(`${line}，剩下 ${left} 人`);
    if(killer === S.me) toast(`淘汰 ${v.name}！`, C.yel);
    if(left > 1 && left <= 3 && !mine) toast(`剩下 ${left} 人`, C.org);
    if(v === S.me){
      toast('你被淘汰了', C.red);
      B.spec = killer && killer.alive ? killer : null;
      if(typeof showDeathPanel === 'function'){
        try{ showDeathPanel({ rank:v.place, killer: killer ? killer.name : '毒圈', weapon: killer && w ? `${w.emoji}${w.name}` : '毒圈',
          killerEnt: killer || null, players: S.ents.length }); }catch(err){ console.error(err); }
      }
    }
    if(B.spec === v) B.spec = killer && killer.alive ? killer : null;
  }

  function openCrate(e, c){
    const human = e === S.me && !e.bot, got = [];
    const hadNone = !e.weapons.length;
    for(const w of c.weapons.slice()){
      if(e.weapons.length < 3){ e.weapons.push(w); c.weapons.splice(c.weapons.indexOf(w), 1); got.push(w.emoji + w.name); }
      else if(human){   // full: swap the held weapon with the first one in the crate
        const old = e.weapons[e.cur]; e.weapons[e.cur] = w; c.weapons[c.weapons.indexOf(w)] = old; got.push(w.emoji + w.name); break;
      } else {
        let wi = 0; e.weapons.forEach((x, i) => { if(wScore(x) < wScore(e.weapons[wi])) wi = i; });
        if(wScore(w) > wScore(e.weapons[wi]) * 1.1){ const old = e.weapons[wi]; e.weapons[wi] = w; c.weapons[c.weapons.indexOf(w)] = old; got.push(w.emoji + w.name); }
      }
    }
    if(hadNone && e.weapons.length) e.cur = 0;
    for(const h of c.heals){ e.heals.push(h); got.push(h.emoji + h.name); }
    c.heals = [];
    if(c.armor){ e.armor = Math.min(100, e.armor + c.armor); got.push(`護甲+${c.armor}`); c.armor = 0; }
    if(human){
      if(got.length){ SFX.play('pickup'); toast(`開箱：${got.join(' ')}`, C.grn); }
      else toast('背包已滿', C.mut);
    }
    if(got.length) e.stats.items += got.length;
    if(crateEmpty(c)) B.crates.splice(B.crates.indexOf(c), 1);
    return got.length > 0;
  }
  function nearCrate(e, rx = 46, ry = 50){
    let best = null, bd = 1e9;
    for(const c of B.crates){ const dx = Math.abs(c.x - e.x), dy = Math.abs(c.y - e.y); if(dx < rx && dy < ry && dx < bd){ bd = dx; best = c; } }
    return best;
  }

  // =====================================================================
  //  BOT AI
  // =====================================================================
  function chooseWeapon(e, adx, ady){
    if(!e.weapons.length) return;
    const idx = k => { let bi = -1; e.weapons.forEach((w, i) => { if(w.kind === k && (bi < 0 || w.dmg > e.weapons[bi].dmg)) bi = i; }); return bi; };
    const m = idx('melee'), rg = idx('ranged'), th = idx('throw');
    let c = -1;
    if(adx < 95 && ady < 50 && m >= 0) c = m;
    else if(rg >= 0 && ady < 60 && adx < 640) c = rg;
    else if(th >= 0 && adx > 120 && adx < 470 && ady < 160) c = th;
    else if(m >= 0) c = m;
    else if(rg >= 0) c = rg; else if(th >= 0) c = th;
    if(c >= 0) e.cur = c;
  }

  function botDecide(e, step){
    const ai = e.ai, foes = aliveEnts().filter(o => o !== e);
    ai.dir = 0; ai.fire = false;
    if(!foes.length) return;
    if(e.hp < 45 && e.heals.length && e.healCd <= 0) useHeal(e);
    // target: nearest (vertical distance counts more), sticky
    const cost = o => Math.abs(o.x - e.x) + Math.abs(o.y - e.y) * 1.6;
    let best = foes[0]; for(const o of foes) if(cost(o) < cost(best)) best = o;
    if(!(ai.target && ai.target.alive && cost(ai.target) < cost(best) * 1.35)) { if(ai.target !== best) ai.seeT = 0; ai.target = best; }
    const aware = ai.aware + Math.max(0, B.t - ZONE_DELAY) * 5 + (e.hurtT > 0 ? 220 : 0);
    if(cost(ai.target) > aware){
      // nobody close: wander inside the zone
      ai.wanderT -= step;
      if(ai.wanderT <= 0 || Math.abs(ai.wx - e.x) < 30){
        ai.wanderT = 2 + Math.random() * 3;
        ai.wx = Math.random() < 0.45 ? e.x : clamp(e.x + (Math.random() < 0.5 ? -1 : 1) * (100 + Math.random() * 260), B.zl + 80, B.zr - 80);
      }
      ai.target = null; ai.seeT = 0;
    }
    const t = ai.target;
    // crate run when short on gear
    const wantW = e.weapons.length < 2, wantH = !e.heals.length && e.hp < 60;
    ai.crate = null;
    if(wantW || wantH){
      let bc = null, bd = 1e9;
      for(const c of B.crates){
        if(c.x < B.zl + 40 || c.x > B.zr - 40) continue;
        if(!((wantW && c.weapons.length) || (wantH && c.heals.length))) continue;
        const d = Math.abs(c.x - e.x) + Math.abs(c.y - e.y) * 1.6;
        if(d < bd){ bd = d; bc = c; }
      }
      if(bc && (!t || bd < cost(t) * (e.weapons.length ? 1.0 : 1.8) || bd < 160)) ai.crate = bc;
    }
    let gx, gy, w = curWeapon(e);
    if(ai.crate){
      gx = ai.crate.x; gy = ai.crate.y;
      if(Math.abs(gx - e.x) < 22 && Math.abs(gy - e.y) < 40){ openCrate(e, ai.crate); ai.crate = null; }
      else ai.dir = Math.sign(gx - e.x);
    } else if(!t){
      gx = ai.wx; gy = e.y;
      if(Math.abs(gx - e.x) > 30) ai.dir = Math.sign(gx - e.x);
    } else {
      const dx = t.x - e.x, adx = Math.abs(dx), dy = t.y - e.y, ady = Math.abs(dy);
      chooseWeapon(e, adx, ady); w = curWeapon(e);
      gx = t.x; gy = t.y;
      const sameLevel = ady < 50;
      if(w.kind === 'melee'){
        if(adx > w.range * 0.7) ai.dir = Math.sign(dx);
        else if(adx < 14) ai.dir = -Math.sign(dx || 1);
      } else if(w.kind === 'ranged'){
        if(!sameLevel || adx > 470) ai.dir = Math.sign(dx);
        else if(adx < 170) ai.dir = -Math.sign(dx);
      } else {
        if(adx > 400 || ady > 140) ai.dir = Math.sign(dx);
        else if(adx < 180) ai.dir = -Math.sign(dx);
      }
      // can we hit from here?
      let inRange = false;
      if(w.kind === 'melee') inRange = adx <= w.range - 4 && ady <= 40;
      else if(w.kind === 'ranged') inRange = adx <= (w.range || 640) - 30 && ady < 26;
      else inRange = adx > 90 && adx < 460 && dy > -150 && dy < 90;
      if(ai.backT > 0){ ai.backT -= step; ai.dir = -Math.sign(dx || 1); }
      if(e.hp < 35 && !e.heals.length && ai.fleeT <= 0 && e.hurtT > 0 && Math.random() < 0.5) ai.fleeT = 1.2 + Math.random() * 1.4;
      // skirmish rhythm: early in the match bots break off after a few seconds of fighting
      if(inRange || ai.seeT > 0) ai.engT += step;
      if(ai.engT > ai.engMax && B.t < ZONE_DELAY + ZONE_DUR * 0.8 && ai.fleeT <= 0){ ai.engT = 0; ai.engMax = 3 + Math.random() * 4; ai.fleeT = 2.2 + Math.random() * 2; }
      if(ai.fleeT > 0){ ai.fleeT -= step; ai.dir = -Math.sign(dx || 1); if(e.grounded && Math.random() < 0.25) ai.jump = true; }
      if(inRange && ai.fleeT <= 0){ ai.seeT += step; if(ai.seeT >= ai.react){ ai.fire = true; } }
      else ai.seeT = Math.max(0, ai.seeT - step * 0.5);
    }
    // vertical navigation
    const dyg = gy - e.y;
    if(dyg < -60){
      if(platAbove(e.x, e.y)) ai.jump = true;
      else if(!ai.dir) ai.dir = Math.sign(gx - e.x) || 1;
    } else if(dyg > 60 && e.y < GROUND - 1 && e.grounded){
      if(Math.abs(gx - e.x) < 320 || Math.random() < 0.3) ai.drop = true;
    }
    // stay inside the zone (wins over everything)
    if(e.x < B.zl + 50) ai.dir = 1;
    else if(e.x > B.zr - 50) ai.dir = -1;
    else if((ai.dir < 0 && e.x < B.zl + 90) || (ai.dir > 0 && e.x > B.zr - 90)) ai.dir = 0;
    // stuck → jump
    if(ai.dir && Math.abs(e.x - ai.lastX) < 2){ if(++ai.stuck >= 3){ ai.jump = true; ai.stuck = 0; } } else ai.stuck = 0;
    ai.lastX = e.x;
  }

  function botUpdate(e, dt){
    const ai = e.ai;
    ai.think -= dt;
    if(ai.think <= 0){ const st = 0.14 + Math.random() * 0.12; botDecide(e, st); ai.think = st; }
    botMove(e, ai.dir, ai.jump, ai.drop, GROUND); ai.jump = false; ai.drop = false;
    const t = ai.target;
    if(t && t.alive && !ai.crate && Math.abs(t.x - e.x) < 700) e.face = Math.sign(t.x - e.x) || e.face;
    if(ai.fire && t && t.alive && e.atkCd <= 0){
      if(attack(e, t)){ ai.fire = false; ai.seeT = ai.react * 0.4; }
    }
  }

  // =====================================================================
  //  關鍵詞動作：揮 / 丟 / 格檔 / 吃（決戰階段也能用講的）
  // =====================================================================
  function B_chips(me){
    const out = [];
    if(me && me.alive){
      out.push('swing');
      if(me.weapons[me.cur]) out.push('throw');
      out.push('block');
      if(me.heals.length) out.push('eat');
      out.push('dodge');
    }
    return out;
  }
  function B_keyword(key){
    const me = S.me;
    if(!me || !me.alive) return { ok:false, msg:'已經倒下了' };
    if(!B || B.t < FREEZE) return { ok:false, msg:'準備中，等一下' };
    if(key === 'eat') return window.ACT.eat(me);
    if(key === 'dodge') return window.ACT.dodge(me);
    if(key === 'jump'){
      if(me.grounded){ me.vy = -JUMP_V; me.grounded = false; me.jumps = 1;
        try{ SFX.play('jump'); }catch(e){} return { ok:true, msg:'跳起來！' }; }
      if((me.jumps || 0) < 2){ me.vy = -JUMP_V * 0.9; me.jumps = 2;
        addBurst(me.space, me.x, me.y - 30, C.cyan, 10);
        try{ SFX.play('jump'); }catch(e){} return { ok:true, msg:'二段跳！' }; }
      return { ok:false, msg:'已經在空中了' };
    }
    if(key === 'crouch'){
      me.dropT = 0.3; me.squatT = 0.32; me.grounded = false; me.vy = Math.max(me.vy, 80);
      try{ SFX.play('jump'); }catch(e){}
      return { ok:true, msg:'蹲下！' };
    }
    if(key === 'teleport'){
      if((me.blinkCd || 0) > 0) return { ok:false, msg:'剛傳送完，喘一下' };
      me.blinkCd = 1.2;
      addBurst(me.space, me.x, me.y - 24, C.cyan, 12);
      me.x = clamp(me.x + me.face * 150, 40, PW - 40);
      addBurst(me.space, me.x, me.y - 24, C.cyan, 12);
      try{ SFX.play('portal'); }catch(e){}
      return { ok:true, msg:'傳送閃開！' };
    }
    if(key === 'swing'){
      const w = curWeapon(me);
      if(me.atkCd > 0) return { ok:false, msg:'還沒冷卻（' + w.name + '）' };
      if(!attack(me, null)) return { ok:false, msg:'現在不能出手' };
      return { ok:true, msg:'揮出 ' + w.emoji + w.name + '（傷害 ' + w.dmg + '）' };
    }
    if(key === 'throw'){
      const w = me.weapons[me.cur];
      if(!w) return { ok:false, msg:'手上沒有可以丟的東西（拳頭丟不出去）' };
      if(me.atkCd > 0) return { ok:false, msg:'還沒冷卻' };
      const p = { kind:'throw', emoji:w.emoji, w, owner:me, dmg:Math.round(w.dmg * 0.9),
                  x:me.x + me.face * 16, y:me.y - 34, rot:0, dist:0, t:0, vx:me.face * 620, vy:-380, spin:me.face * 14 };
      B.projs.push(p);
      me.swingT = 0.14; me.atkCd = 0.5;
      try{ SFX.play('throw'); }catch(e){}
      removeWeapon(me, w);
      return { ok:true, msg:'丟出 ' + w.emoji + w.name + '（傷害 ' + p.dmg + '）' };
    }
    if(key === 'block'){
      if(me.blockT > 0) return { ok:false, msg:'已經在格檔了' };
      me.blockT = 0.75;
      try{ SFX.play('block'); }catch(e){}
      return { ok:true, msg:'舉起 ' + curWeapon(me).emoji + ' 格檔：傷害剩三成' };
    }
    return { ok:false, msg:'這裡不能這樣做' };
  }

  // =====================================================================
  //  UPDATE
  // =====================================================================
  function update(dt){
    if(!B) return;
    B.t += dt;
    B.shake = Math.max(0, B.shake - dt * 30);
    // zone
    const u = clamp((B.t - ZONE_DELAY) / ZONE_DUR, 0, 1), u2 = clamp((B.t - ZONE_DELAY - ZONE_DUR - FINAL_DELAY) / FINAL_DUR, 0, 1);
    B.zl = u2 > 0 ? lerp(ZONE_L, FINAL_L, u2) : lerp(0, ZONE_L, u);
    B.zr = u2 > 0 ? lerp(ZONE_R, FINAL_R, u2) : lerp(WORLD, ZONE_R, u);
    if(B.zoneStage === 0 && B.t >= ZONE_DELAY){ B.zoneStage = 1; SFX.play('alarm'); toast('毒圈開始縮小！', ZONE_COL); addFeed('☣️ 毒圈開始縮小', ZONE_COL); announce('毒圈開始縮小！往中央移動。'); }
    if(B.zoneStage === 1 && B.t >= ZONE_DELAY + ZONE_DUR + FINAL_DELAY){ B.zoneStage = 2; SFX.play('alarm'); toast('最終收縮！', ZONE_COL); addFeed('☣️ 最終收縮：鐘樓', ZONE_COL); }
    const dps = B.zoneStage === 2 ? ZONE_DPS2 : ZONE_DPS;

    const me = S.me;
    for(const e of S.ents){
      if(e.space !== 'battle') continue;
      tickTimers(e, dt);
      if(e.alive){
        if(e === me && !e.bot){
          playerMove(e, GROUND);
          handleInventoryInput(e);
          PREP.setChips(B_chips(me));
          if(pressed('attack') || KEY.attack) attack(e, null);
          if(pressed('use')){ const c = nearCrate(e); if(c) openCrate(e, c); }
        } else botUpdate(e, dt);
        stepPhysics(e, B.plats, GROUND, 0, WORLD, dt);
        if(e.y < CEIL){ e.y = CEIL; if(e.vy < 0) e.vy = 0; }   // keep heads + labels below the chrome bar
        if(e.x < B.zl || e.x > B.zr){
          e.hp -= dps * dt; e.ai.zoneAcc += dps * dt;
          if(e.ai.zoneAcc >= 3){ addFloat('battle', e.x, e.y - 74, `-${Math.round(e.ai.zoneAcc)}`, ZONE_COL, 15); e.ai.zoneAcc = 0; if(e === me) e.hurtT = 0.12; }
          if(e.hp <= 0) kill(e, null, null);
        }
      } else {
        e.deadT = (e.deadT || 0) + dt; e.vx = 0;
        stepPhysics(e, B.plats, GROUND, 0, WORLD, dt);
      }
    }
    // projectiles
    for(const p of B.projs){
      p.t += dt; const px = p.x, py = p.y;
      p.x += p.vx * dt; p.dist += Math.abs(p.vx * dt); p.rot += p.spin * dt;
      if(p.kind === 'throw'){
        p.vy += 1100 * dt; p.y += p.vy * dt;
        if(p.y >= GROUND - 6) p.dead = true;
        else if(p.vy > 0) for(const pl of B.plats){ if(p.x > pl.x && p.x < pl.x + pl.w && py <= pl.y - 6 && p.y >= pl.y - 6){ p.dead = true; break; } }
        if(p.dead){ addBurst('battle', p.x, p.y, '#d9c7a0', 6); continue; }
      } else if(p.dist >= p.range) { p.dead = true; continue; }
      if(p.x < -50 || p.x > WORLD + 50 || p.t > 3){ p.dead = true; continue; }
      for(const o of aliveEnts()){
        if(o === p.owner) continue;
        const x0 = Math.min(px, p.x) - 14, x1 = Math.max(px, p.x) + 14;   // swept test (fast bullets)
        if(o.x > x0 && o.x < x1 && p.y > o.y - ENT_H - 10 && p.y < o.y + 4){
          damage(o, p.dmg, p.owner, p.w, Math.sign(p.vx) || 1, p.kind === 'throw' ? 260 : 150);
          p.dead = true; break;
        }
      }
    }
    B.projs = B.projs.filter(p => !p.dead);
    // crates fall
    for(const c of B.crates){ c.t += dt; if(!c.grounded || c.vy) stepPhysics(c, B.plats, GROUND, 0, WORLD, dt); }

    // spectating
    if(!me.alive){
      const al = aliveEnts();
      if(!B.spec || !B.spec.alive) B.spec = al.length ? al[Math.floor(Math.random() * al.length)] : B.winner;
      if(pressed('swap') && al.length > 1){ const i = al.indexOf(B.spec); B.spec = al[(i + 1) % al.length]; SFX.play('click'); }
    }
    // end of match
    const al = aliveEnts();
    if(B.endT < 0 && al.length <= 1){
      B.endT = B.t; B.winner = al[0] || null;
      if(B.winner){
        B.winner.place = 1;
        addFeed(`🏆 ${B.winner.name} 是最後倖存者！`, C.yel);
        announce(`${B.winner.name} 是最後倖存者！`);
      }
      SFX.play('win');
    }
    if(B.endT >= 0 && !B.ended && B.t - B.endT >= 2.2){
      B.ended = true;
      endMatch({ winner:B.winner });
      return;
    }
    // camera
    const focus = me.alive ? me : (B.winner || B.spec || me);
    const tx = clamp(focus.x - VW / 2, 0, WORLD - VW), k = Math.min(1, dt * (me.alive ? 10 : 4));
    B.camX += (tx - B.camX) * k;
    if(B.camY === undefined) B.camY = camTargetY(focus);
    B.camY += (camTargetY(focus) - B.camY) * Math.min(1, dt * 5);
  }

  // =====================================================================
  //  STATIC BACKGROUND CACHE
  // =====================================================================
  const FAR_F = 0.2, MID_F = 0.45, LAYER_Y = 220, LAYER_H = GROUND - LAYER_Y;
  function mkCanvas(w, h, k){ const c = document.createElement('canvas'); c.width = Math.ceil(w * k); c.height = Math.ceil(h * k); const g = c.getContext('2d'); g.scale(k, k); return [c, g]; }
  function buildCache(){
    const k = clamp((window.devicePixelRatio || 1) * VIEW_SCALE, 1, 1.5);
    const r = rng((S.seed ^ 0x51DE) >>> 0);
    // --- sky gradient (drawn live with a cached gradient) ---
    const sky = ctx.createLinearGradient(0, TOP, 0, GROUND);
    sky.addColorStop(0, '#1a1340'); sky.addColorStop(0.35, '#4a2a6b'); sky.addColorStop(0.62, '#b8457a'); sky.addColorStop(0.84, '#ff8f5a'); sky.addColorStop(1, '#ffc58a');
    const stars = []; for(let i = 0; i < 60; i++) stars.push([r() * PW, TOP + r() * 200, r() * 1.4 + 0.4, r() * 6]);
    // --- far + mid skyline layers ---
    const layer = (f, col, win, hMin, hMax) => {
      const lw = PW + (WORLD - PW) * f, [c, g] = mkCanvas(lw, LAYER_H, k);
      let x = -10;
      while(x < lw){
        const bw = 40 + r() * 90, bh = hMin + r() * (hMax - hMin), top = LAYER_H - bh;
        g.fillStyle = col; g.fillRect(x, top, bw, bh);
        if(r() < 0.3){ g.fillRect(x + bw / 2 - 2, top - 22, 3, 22); }
        if(win) for(let wy = top + 10; wy < LAYER_H - 10; wy += 16) for(let wx = x + 6; wx < x + bw - 8; wx += 12)
          if(r() < 0.22){ g.fillStyle = r() < 0.7 ? 'rgba(255,207,122,.55)' : 'rgba(150,200,255,.35)'; g.fillRect(wx, wy, 5, 7); g.fillStyle = col; }
        x += bw + r() * 14;
      }
      return c;
    };
    const far = layer(FAR_F, '#3b2b62', false, 140, 360);
    const mid = layer(MID_F, '#261c45', true, 90, 280);
    // --- world layer: buildings, props, street ---
    const [wc, g] = mkCanvas(WORLD, H - TOP, k);
    g.translate(0, -TOP);
    const font = (s, wt = 900) => `${wt} ${s}px ${FONT}`;
    const emo = (ch, x, y, s) => { g.font = `${s}px ${EMOJI_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#000'; g.fillText(ch, x, y); };
    const round = (x, y, w, h, rad) => { g.beginPath(); g.roundRect(x, y, w, h, rad); };
    // street lamps (behind buildings' gaps)
    const lamp = x => {
      const glow = g.createRadialGradient(x, 566, 2, x, 566, 70); glow.addColorStop(0, 'rgba(255,214,140,.55)'); glow.addColorStop(1, 'rgba(255,214,140,0)');
      g.fillStyle = glow; g.fillRect(x - 70, 496, 140, 144);
      g.fillStyle = '#1d1a2a'; g.fillRect(x - 2, 566, 4, GROUND - 566); g.fillRect(x - 8, 560, 16, 5);
      g.fillStyle = '#ffe2a6'; round(x - 6, 564, 12, 8, 3); g.fill();
    };
    for(let i = 0; i < BLD.length; i++){ const a = BLD[i], b = BLD[i + 1]; const gx = b ? (a.x + a.w + b.x) / 2 : a.x + a.w + 40; if(gx < WORLD - 10) lamp(gx); }
    lamp(40);
    for(const b of BLD){
      const cx = b.x + b.w / 2;
      // tower spire
      if(b.clock){
        g.fillStyle = '#3e3550'; g.beginPath(); g.moveTo(b.x + 26, b.top); g.lineTo(cx, b.top - 104); g.lineTo(b.x + b.w - 26, b.top); g.closePath(); g.fill();
        g.strokeStyle = b.trim; g.lineWidth = 2; g.stroke();
        g.fillStyle = '#1d1a2a'; g.fillRect(cx - 1, b.top - 126, 2, 24); g.fillStyle = C.red; g.beginPath(); g.moveTo(cx + 1, b.top - 126); g.lineTo(cx + 18, b.top - 120); g.lineTo(cx + 1, b.top - 114); g.fill();
      }
      // rooftop props
      if(b.name === '城區公寓'){ g.fillStyle = '#2a2f48'; g.fillRect(b.x + 30, b.top - 30, 4, 30); g.fillRect(b.x + 22, b.top - 30, 20, 3); g.fillRect(b.x + b.w - 70, b.top - 22, 40, 22); }
      // body
      const bg = g.createLinearGradient(0, b.top, 0, GROUND);
      bg.addColorStop(0, b.wall); bg.addColorStop(1, '#1b1628');
      g.fillStyle = bg; g.fillRect(b.x, b.top, b.w, GROUND - b.top);
      g.fillStyle = 'rgba(255,170,120,.12)'; g.fillRect(b.x, b.top, 6, GROUND - b.top);        // sunset rim light
      g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(b.x + b.w - 8, b.top, 8, GROUND - b.top);
      const levels = TIERS.filter(t => t >= b.top).sort((a2, b2) => a2 - b2);
      // upper floors: windows
      for(let i = 0; i < levels.length - 1; i++){
        const y0 = levels[i];
        if(b.clock && i === 0){   // clock face
          g.fillStyle = '#f6ecd0'; g.beginPath(); g.arc(cx, y0 + 62, 38, 0, 7); g.fill(); g.strokeStyle = b.trim; g.lineWidth = 5; g.stroke();
          g.fillStyle = '#3e3550'; for(let h2 = 0; h2 < 12; h2++){ const an = h2 / 12 * Math.PI * 2; g.fillRect(cx + Math.cos(an) * 30 - 2, y0 + 62 + Math.sin(an) * 30 - 2, 4, 4); }
          continue;
        }
        const n = Math.max(1, Math.floor((b.w - 24) / 54)), sp = (b.w - n * 30) / (n + 1);
        for(let j = 0; j < n; j++){
          const wx = b.x + sp + j * (30 + sp), wy = y0 + 30;
          g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(wx - 3, wy - 3, 36, 58);
          if(r() < 0.55){
            const wg = g.createLinearGradient(0, wy, 0, wy + 52); wg.addColorStop(0, '#ffe3a0'); wg.addColorStop(1, '#ffb45c');
            g.fillStyle = wg; g.fillRect(wx, wy, 30, 52);
            if(r() < 0.4){ g.fillStyle = 'rgba(80,40,60,.55)'; g.fillRect(wx + (r() < .5 ? 0 : 15), wy, 15, 52); }
          } else { g.fillStyle = '#1e2440'; g.fillRect(wx, wy, 30, 52); g.fillStyle = 'rgba(160,190,255,.18)'; g.fillRect(wx + 4, wy + 4, 6, 44); }
          g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(wx + 14, wy, 2, 52);
        }
      }
      // ground floor shopfront
      const sw = Math.min(b.w - 20, txtW(b.name, 18, 900) + 64);
      g.fillStyle = '#141824'; round(cx - sw / 2, 532, sw, 30, 6); g.fill(); g.strokeStyle = b.trim; g.lineWidth = 2; g.stroke();
      g.font = font(18); g.fillStyle = b.sign; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(b.name, cx + 12, 548);
      emo(b.emoji, cx - sw / 2 + 20, 548, 18);
      for(let x = b.x + 6, i = 0; x < b.x + b.w - 6; x += 18, i++){   // striped awning
        g.fillStyle = i % 2 ? '#f4efe6' : b.trim; g.fillRect(x, 568, Math.min(18, b.x + b.w - 6 - x), 14);
        g.beginPath(); g.arc(x + 9, 582, 9, 0, Math.PI); g.fill();
      }
      const shopW = b.w - 90;
      const sg = g.createLinearGradient(0, 594, 0, 636); sg.addColorStop(0, '#fff0c8'); sg.addColorStop(1, '#ffc27a');
      g.fillStyle = sg; g.fillRect(b.x + 14, 594, shopW, 42); g.strokeStyle = '#1b1628'; g.lineWidth = 3; g.strokeRect(b.x + 14, 594, shopW, 42);
      for(let x = b.x + 34; x < b.x + 14 + shopW - 10; x += 40) emo(b.emoji, x, 620, 16);
      g.fillStyle = '#241c2c'; g.fillRect(b.x + b.w - 62, 586, 38, GROUND - 586);
      g.fillStyle = 'rgba(255,220,160,.6)'; g.fillRect(b.x + b.w - 56, 594, 26, 18);
      g.fillStyle = b.trim; g.beginPath(); g.arc(b.x + b.w - 30, 616, 2.5, 0, 7); g.fill();
      // floor slabs + roof cornice (these are the walkable surfaces)
      for(const t of levels){
        const roof = t === b.top;
        g.fillStyle = roof ? '#2a2236' : '#251e31'; g.fillRect(b.x - (roof ? 8 : 6), t, b.w + (roof ? 16 : 12), roof ? 10 : 8);
        g.fillStyle = b.trim; g.fillRect(b.x - (roof ? 8 : 6), t, b.w + (roof ? 16 : 12), 2);
        if(!roof && b.name !== '鐘樓'){   // balcony railing on the floor edge
          g.strokeStyle = 'rgba(20,16,30,.55)'; g.lineWidth = 2; g.beginPath(); g.moveTo(b.x - 6, t - 16); g.lineTo(b.x + 30, t - 16); g.moveTo(b.x + b.w - 30, t - 16); g.lineTo(b.x + b.w + 6, t - 16);
          for(let x = b.x - 4; x < b.x + 30; x += 8){ g.moveTo(x, t - 16); g.lineTo(x, t); }
          for(let x = b.x + b.w - 28; x < b.x + b.w + 6; x += 8){ g.moveTo(x, t - 16); g.lineTo(x, t); }
          g.stroke();
        }
      }
    }
    // extra platforms
    for(const p of EXTRA){
      if(p.kind === 'bridge'){
        g.strokeStyle = '#8e86a8'; g.lineWidth = 2; g.beginPath();
        for(let x = p.x; x < p.x + p.w; x += 18){ g.moveTo(x, p.y + 8); g.lineTo(x + 9, p.y + 22); g.lineTo(x + 18, p.y + 8); }
        g.moveTo(p.x, p.y + 22); g.lineTo(p.x + p.w, p.y + 22); g.moveTo(p.x, p.y - 14); g.lineTo(p.x + p.w, p.y - 14); g.stroke();
        g.fillStyle = '#3a3350'; g.fillRect(p.x, p.y, p.w, 8); g.fillStyle = '#e6c27a'; g.fillRect(p.x, p.y, p.w, 2);
      } else if(p.kind === 'board'){
        g.fillStyle = '#1d1a2a'; g.fillRect(p.x + 20, p.y, 6, 400 - p.y); g.fillRect(p.x + p.w - 26, p.y, 6, 400 - p.y);
        g.fillStyle = '#141824'; round(p.x, p.y + 6, p.w, 70, 6); g.fill(); g.strokeStyle = C.org; g.lineWidth = 3; g.stroke();
        g.font = font(20); g.fillStyle = C.yel; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('網頁大逃殺', p.x + p.w / 2, p.y + 32);
        g.font = font(11, 700); g.fillStyle = C.cyan; g.fillText('WEB ROYALE · 城區', p.x + p.w / 2, p.y + 56);
        g.fillStyle = '#2a2236'; g.fillRect(p.x - 4, p.y, p.w + 8, 6); g.fillStyle = C.org; g.fillRect(p.x - 4, p.y, p.w + 8, 2);
      } else if(p.kind === 'tank'){
        g.strokeStyle = '#1d1a2a'; g.lineWidth = 4; g.beginPath(); g.moveTo(p.x + 14, p.y + 60); g.lineTo(p.x + 8, 400); g.moveTo(p.x + p.w - 14, p.y + 60); g.lineTo(p.x + p.w - 8, 400);
        g.moveTo(p.x + 10, 380); g.lineTo(p.x + p.w - 10, 340); g.stroke();
        g.fillStyle = '#6a5a4a'; round(p.x + 4, p.y + 4, p.w - 8, 60, 8); g.fill();
        g.fillStyle = 'rgba(0,0,0,.25)'; for(let y = p.y + 16; y < p.y + 60; y += 12) g.fillRect(p.x + 4, y, p.w - 8, 2);
        g.fillStyle = '#4a3e34'; g.fillRect(p.x, p.y, p.w, 7); g.fillStyle = '#c8a27a'; g.fillRect(p.x, p.y, p.w, 2);
      }
    }
    // street
    g.fillStyle = '#5b5470'; g.fillRect(0, GROUND, WORLD, 14); g.fillStyle = '#8a82a3'; g.fillRect(0, GROUND, WORLD, 2);
    g.fillStyle = '#2a2638'; g.fillRect(0, GROUND + 14, WORLD, H - GROUND - 14);
    g.fillStyle = '#3a3550'; g.fillRect(0, GROUND + 14, WORLD, 3);
    g.fillStyle = '#e8c860'; for(let x = 10; x < WORLD; x += 70) g.fillRect(x, GROUND + 46, 36, 4);
    for(let x = 0; x < WORLD; x += 46){ g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x, GROUND + 2, 2, 12); }
    CACHE = { k, sky, stars, far, mid, world:wc };
  }

  // =====================================================================
  //  DRAW
  // =====================================================================
  function drawWorld(camX){
    const k = CACHE.k;
    ctx.fillStyle = CACHE.sky; ctx.fillRect(0, TOP, VW, H - TOP);
    ctx.fillStyle = '#fff';
    for(const s of CACHE.stars){ ctx.globalAlpha = 0.35 + 0.35 * Math.sin(S.time * 1.5 + s[3]); ctx.fillRect(s[0], s[1], s[2], s[2]); }
    ctx.globalAlpha = 1;
    const sunX = 640 - camX * 0.08, sg = ctx.createRadialGradient(sunX, 590, 10, sunX, 590, 190);
    sg.addColorStop(0, 'rgba(255,236,190,.95)'); sg.addColorStop(0.25, 'rgba(255,170,110,.5)'); sg.addColorStop(1, 'rgba(255,140,100,0)');
    ctx.fillStyle = sg; ctx.fillRect(sunX - 190, 400, 380, 240);
    const lay = (img, f) => { const sx = camX * f; ctx.drawImage(img, sx * k, 0, VW * k, LAYER_H * k, 0, LAYER_Y, VW, LAYER_H); };
    lay(CACHE.far, FAR_F); lay(CACHE.mid, MID_F);
    const sx = Math.max(0, camX);
    const sw = Math.min(VW, WORLD - sx);
    ctx.drawImage(CACHE.world, sx * k, 0, sw * k, (H - TOP) * k, 0, TOP, sw, H - TOP);
    // live details: clock hands, neon blink on billboard
    const tw = BLD.find(b => b.clock), cx = tw.x + tw.w / 2 - camX, cy = tw.top + 62;
    if(cx > -60 && cx < PW + 60){
      ctx.strokeStyle = '#2a2236'; ctx.lineCap = 'round';
      const a1 = B.t * 0.9 - Math.PI / 2, a2 = B.t * 0.075 - Math.PI / 2;
      ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a1) * 26, cy + Math.sin(a1) * 26); ctx.stroke();
      ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a2) * 17, cy + Math.sin(a2) * 17); ctx.stroke();
      ctx.fillStyle = C.red; ctx.beginPath(); ctx.arc(cx, cy, 4, 0, 7); ctx.fill();
    }
  }

  function drawZone(camX){
    const L = B.zl - camX, R = B.zr - camX, off = (S.time * 30) % 28;
    const side = (x0, x1, edge, dir) => {
      if(x1 <= x0) return;
      ctx.fillStyle = 'rgba(110,30,200,.30)'; ctx.fillRect(x0, TOP, x1 - x0, H - TOP);
      ctx.save(); ctx.beginPath(); ctx.rect(x0, TOP, x1 - x0, H - TOP); ctx.clip();
      ctx.strokeStyle = 'rgba(200,140,255,.16)'; ctx.lineWidth = 8; ctx.beginPath();
      for(let x = x0 - 700 + off; x < x1 + 40; x += 28){ ctx.moveTo(x, H); ctx.lineTo(x + 680, TOP); }
      ctx.stroke(); ctx.restore();
      const g = ctx.createLinearGradient(edge, 0, edge - dir * 40, 0); g.addColorStop(0, 'rgba(210,150,255,.75)'); g.addColorStop(1, 'rgba(210,150,255,0)');
      ctx.fillStyle = g; ctx.fillRect(Math.min(edge, edge - dir * 40), TOP, 40, H - TOP);
      ctx.fillStyle = '#e8c8ff'; ctx.fillRect(edge - 1.5, TOP, 3, H - TOP);
    };
    if(L > 0) side(0, Math.min(L, VW), L, -1);
    if(R < VW) side(Math.max(0, R), VW, R, 1);
  }

  function drawCrates(camX){
    const me = S.me, nc = me.alive && !me.bot ? nearCrate(me) : null;
    for(const c of B.crates){
      const sx = c.x - camX; if(sx < -40 || sx > VW + 40) continue;
      const y = c.y;
      ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(sx, y + 1, 18, 4, 0, 0, 7); ctx.fill();
      rr(sx - 16, y - 26, 32, 26, 4); ctx.fillStyle = c.supply ? '#3a6fb0' : '#a0703c'; ctx.fill(); ctx.strokeStyle = c.supply ? '#18304f' : '#4e3218'; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(sx - 14, y - 24); ctx.lineTo(sx + 14, y - 2); ctx.moveTo(sx + 14, y - 24); ctx.lineTo(sx - 14, y - 2); ctx.moveTo(sx - 16, y - 13); ctx.lineTo(sx + 16, y - 13); ctx.stroke();
      const show = c.weapons[0] || c.heals[0];
      if(show) drawEmoji(show.emoji, sx, y - 40 + Math.sin(S.time * 3 + c.x) * 3, 18, 0, 0.9);
      if(c === nc){
        const label = '[E] 開箱', w = txtW(label, 13, 800) + 16;
        const py = y - 122 + Math.sin(S.time * 5) * 2;
        rr(sx - w / 2, py, w, 22, 11); ctx.fillStyle = C.yel; ctx.fill();
        ctx.fillStyle = C.yel; ctx.beginPath(); ctx.moveTo(sx - 6, py + 21); ctx.lineTo(sx + 6, py + 21); ctx.lineTo(sx, py + 28); ctx.fill();
        txt(label, sx, py + 16, 13, '#141824', 800, 'center');
      }
    }
  }

  function drawProjs(camX){
    for(const p of B.projs){
      const sx = p.x - camX; if(sx < -40 || sx > VW + 40) continue;
      if(p.kind === 'ranged'){
        const d = Math.sign(p.vx), g = ctx.createLinearGradient(sx - d * 60, 0, sx, 0);
        g.addColorStop(0, 'rgba(255,230,140,0)'); g.addColorStop(1, 'rgba(255,230,140,.85)');
        ctx.strokeStyle = g; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(sx - d * 60, p.y); ctx.lineTo(sx, p.y); ctx.stroke();
        ctx.save(); ctx.translate(sx, p.y); ctx.scale(-d, 1); drawEmoji(p.emoji, 0, 0, 22); ctx.restore();
      } else drawEmoji(p.emoji, sx, p.y, 28, p.rot);
    }
  }

  function drawMini(x, y, w, h){
    const sc = w / WORLD, my = wy => y + 12 + (wy - TOP) / (H - TOP) * (h - 14);
    txt('城區地圖', x + 2, y + 10, 11, C.mut, 800);
    ctx.save(); ctx.beginPath(); ctx.rect(x, y + 12, w, h - 12); ctx.clip();
    for(const b of BLD){ ctx.fillStyle = '#2c3554'; ctx.fillRect(x + b.x * sc, my(b.top), b.w * sc, my(GROUND) - my(b.top)); }
    ctx.fillStyle = '#3a4466'; ctx.fillRect(x, my(GROUND), w, h);
    ctx.fillStyle = 'rgba(150,70,255,.45)';
    ctx.fillRect(x, y + 12, B.zl * sc, h); ctx.fillRect(x + B.zr * sc, y + 12, w - B.zr * sc, h);
    ctx.fillStyle = '#e8c8ff'; ctx.fillRect(x + B.zl * sc - 1, y + 12, 2, h); ctx.fillRect(x + B.zr * sc - 1, y + 12, 2, h);
    ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1; ctx.strokeRect(x + B.camX * sc + 0.5, y + 12.5, VW * sc - 1, h - 13);
    for(const c of B.crates){ ctx.fillStyle = c.supply ? '#5aa9ff' : '#d79a52'; ctx.fillRect(x + c.x * sc - 2, my(c.y) - 4, 4, 4); }
    for(const e of aliveEnts()){
      const ex = x + e.x * sc, ey = my(e.y) - 3;
      if(e === S.me){ ctx.fillStyle = C.yel; ctx.beginPath(); ctx.arc(ex, ey, 5, 0, 7); ctx.fill(); ctx.strokeStyle = '#141824'; ctx.lineWidth = 2; ctx.stroke(); }
      else { ctx.fillStyle = e.color; ctx.beginPath(); ctx.arc(ex, ey, 3, 0, 7); ctx.fill(); }
    }
    ctx.restore();
  }

  function draw(dt){
    if(!B) return;
    if(!CACHE) buildCache();
    dt = dt || 1 / 60;
    const me = S.me, alive = aliveEnts();
    const camX = B.camX + (B.shake ? (Math.random() - 0.5) * B.shake : 0);
    ctx.save(); ctx.beginPath(); ctx.rect(0, TOP, PW, H - TOP); ctx.clip();
    ctx.save(); ctx.translate(0, TOP); ctx.scale(ZOOM, ZOOM); ctx.translate(0, -(B.camY === undefined ? H - VH : B.camY));
    drawWorld(camX);
    drawCrates(camX);
    // entities: dead first, then alive, me on top
    const list = S.ents.filter(e => e.space === 'battle');
    list.sort((a, b) => (a.alive - b.alive) || ((a === me) - (b === me)));
    for(const e of list){
      const sx = e.x - camX; if(sx < -60 || sx > VW + 60) continue;
      if(e.alive){
        drawChar(e, sx, e.y, { hpBar:true });
        if(e.blockT > 0) drawBlockArc(sx, e.y, e.blockT);
      }
      else {
        const dt2 = e.deadT || 0, a = 1 - clamp((dt2 - 1.4) / 0.8, 0, 1); if(a <= 0) continue;
        drawChar(e, sx, e.y, { rot:(e.face || 1) * -Math.PI / 2 * eo(dt2 / 0.35), alpha:a, label:dt2 < 1.4, weapon:false });
      }
    }
    drawProjs(camX);
    drawZone(camX);
    drawFx('battle', camX);
    ctx.restore();   // back to screen space for overlays
    // outside-zone vignette for the human
    if(me.alive && (me.x < B.zl || me.x > B.zr)){
      ctx.fillStyle = `rgba(140,40,230,${0.18 + 0.1 * Math.sin(S.time * 8)})`; ctx.fillRect(0, TOP, PW, H - TOP);
      txt('⚠ 你在毒圈外！快回到安全區', PW / 2, H - 40, 20, '#f2dcff', 900, 'center');
    }
    // banners
    if(B.t < 2.6 && B.endT < 0){
      const s = lerp(1.6, 1, eback(B.t / 0.45)), a = 1 - clamp((B.t - 2.1) / 0.5, 0, 1);
      ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = 'rgba(10,6,20,.55)'; ctx.fillRect(0, 250, PW, 130);
      ctx.translate(PW / 2, 318); ctx.scale(s, s); ctx.shadowColor = C.red; ctx.shadowBlur = 30; txt('城區決鬥開始！', 0, 0, 60, '#fff', 900, 'center'); ctx.restore();
      ctx.save(); ctx.globalAlpha = a; txt('撐到最後就是贏家 · 毒圈 8 秒後開始縮小', PW / 2, 364, 18, '#ffd0d5', 700, 'center'); ctx.restore();
    }
    if(B.endT >= 0){
      const t = B.t - B.endT, s = lerp(1.8, 1, eback(t / 0.5));
      ctx.fillStyle = `rgba(10,6,20,${0.5 * clamp(t / 0.4, 0, 1)})`; ctx.fillRect(0, TOP, PW, H - TOP);
      ctx.save(); ctx.translate(PW / 2, 320); ctx.scale(s, s); ctx.shadowColor = C.yel; ctx.shadowBlur = 40; txt('最後倖存者！', 0, 0, 76, C.yel, 900, 'center'); ctx.restore();
      const wn = B.winner;
      txt(wn ? (wn === me ? `🏆 ${wn.name}（你）贏了！` : `🏆 ${wn.name}`) : '無人倖存', PW / 2, 380, 28, '#fff', 900, 'center');
    } else if(!me.alive){
      const sp = B.spec;
      if(sp){ const lbl = `觀戰中：${sp.name}　[Q] 切換`, w = txtW(lbl, 15, 800) + 30; rr(PW / 2 - w / 2, H - 52, w, 32, 16); ctx.fillStyle = 'rgba(12,16,28,.85)'; ctx.fill(); txt(lbl, PW / 2, H - 30, 15, '#fff', 800, 'center'); }
    }
    ctx.restore();
    // chrome
    let timer, warn = false;
    if(B.endT >= 0) timer = '結束';
    else if(B.t < ZONE_DELAY){ timer = '毒 ' + fmtTime(ZONE_DELAY - B.t); warn = ZONE_DELAY - B.t < 3; }
    else if(B.zoneStage === 1 && B.t < ZONE_DELAY + ZONE_DUR){ timer = fmtTime(ZONE_DELAY + ZONE_DUR - B.t); warn = ZONE_DELAY + ZONE_DUR - B.t < 10; }
    else if(B.zoneStage === 1){ timer = '收縮 ' + fmtTime(ZONE_DELAY + ZONE_DUR + FINAL_DELAY - B.t); warn = true; }
    else timer = '決戰';
    if(me.alive && (me.x < B.zl || me.x > B.zr)) warn = true;
    const zs = B.t < ZONE_DELAY ? '毒圈即將縮小' : B.zoneStage === 2 ? '最終收縮' : B.t < ZONE_DELAY + ZONE_DUR ? '毒圈縮小中' : '毒圈已停';
    drawChrome('決鬥階段', C.red, `城區 · 存活 ${alive.length} 人 · ${zs}${me.alive ? '' : ' · 觀戰中'}`, timer, warn);
    drawSidebar(drawMini);
    drawToasts(dt);
  }

  // ---------- exports ----------
  window.startBattle = startBattle;
  PHASES.battle = { update, draw };
})();
