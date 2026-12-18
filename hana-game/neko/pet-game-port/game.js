/* game.js — ゲーム本体(config.js を先に読み込むこと) */

const KEY = "petgame_v2";

let S = { hunger:70, thirst:70, bladder:15, energy:85, fun:70,
  food:100, water:100, tDirt:0, bDirt:0, love:70, poops:[], dir:1,
  x:50, y:48, tx:50, ty:48, goal:"wander", act:"idle", actT:3, block:{}, last:Date.now() };
try { const j = JSON.parse(localStorage.getItem(KEY)); if (j) S = Object.assign(S, j); } catch(e){}

const $ = id => document.getElementById(id);
$("room").style.backgroundImage = `url(${ROOM})`;
S.inside = S.act === "sleep" ? "bed" : (S.act === "toilet" ? "toilet" : null); S.exiting = false;
S.path = []; S.sc = 1; if (S.act === "jump" || S.act === "lounge") S.act = "idle"; if (S.goal === "perch" || S.goal === "sill"){ S.goal = "wander"; S.act = "idle"; S.actT = 2; }
S.y = Math.min(80, Math.max(52, S.y)); S.ty = Math.min(80, Math.max(52, S.ty));
$("tower").src = TOWER;
const cl = (v, lo=0) => Math.max(lo, Math.min(100, v));
let msg = "", msgT = 0, fxOn = true, blinkOn = false;
const FID = { hop:1.5, tilt:1.7, shake:.8, stretch:4.2, look:2.5, wig:1.1, loaf:9, groom:7 };
function fidget(n){ S.fid = n; S.fidT = FID[n]; }
/* ---- 出窓: 背景画像(cover・下そろえ)の座標 ⇔ 部屋の%座標 ---- */
const BG_W = 1672, BG_H = 941;
function bgMap(){ const r = $("room"), cw = r.clientWidth, ch = r.clientHeight, sc = Math.max(cw/BG_W, ch/BG_H);
  return { cw, ch, sc, xo: (cw - BG_W*sc)/2, yo: ch - BG_H*sc }; }
const SILL = () => {   // 出窓のふち(猫の足がのる面)
  const m = bgMap(); return [(520*m.sc + m.xo)/m.cw*100, (432*m.sc + m.yo)/m.ch*100 - $("pet").offsetHeight/2/m.ch*100];
};
function lounge(){   // 床から出窓へジャンプ
  if (S.act === "sleep" || S.act === "jump" || S.y < 50) return;
  const [sx, sy] = SILL(); S.path = [[sx, sy, 1, 1, null, 16]]; S.goal = "sill";
  seg([sx - 2, 63, 1, 0]); say("♪", 2);
}
function leaveSill(){   // 床へ飛び降りる
  const [sx] = SILL(); S.goal = "wander"; seg([sx - 3, 63, 1, 1, "fall"]);
}
/* ---- キャットタワー: 床 → 下の台 → 中の台 → てっぺん で あそぶ → おりてくる ---- */
const TWP = (nx, ny, sc, j) => {
  const r = $("tower").getBoundingClientRect(), rr = $("room").getBoundingClientRect();
  return [(r.left + nx*r.width - rr.left)/rr.width*100, (r.top + ny*r.height - rr.top)/rr.height*100 - $("pet").offsetHeight/2/rr.height*100*sc, sc, j];
};
const TAKEOFF = () => {   // 踏み切る場所: タワーの足もとではなく、少し手前(左・下)の床
  const r = $("tower").getBoundingClientRect(), rr = $("room").getBoundingClientRect();
  return [(r.left - rr.left)/rr.width*100 - 11, (r.bottom - rr.top)/rr.height*100 + 5 - $("pet").offsetHeight/2/rr.height*100, 1, 0];
};
const TW_UP = () => { const a = [TAKEOFF(), TWP(0.292, 0.594, 1, 1), TWP(0.711, 0.365, 1, 1), TWP(0.604, 0.076, 1, 1)]; a[1][5] = 16; return a; };
// 次の目的地へ: j=1 ならジャンプ(空中は放物線)、0 なら歩く
function seg(n){
  S.petT = 0;
  if (n[3]){
    const dist = Math.hypot(n[0] - S.x, n[1] - S.y);
    S.jumpDur = n[6] || Math.min(.24, .15 + dist*.001); S.jumpH = n[5] || Math.max(10, dist*.25);
    S.jumpFall = null; if (n[7]) S.inside = n[7];
    if (n[4] === "fall"){   // 斜め上に飛び出して、ボールのように重力で落ちる
      const g = 2400, vy = -Math.sqrt(2*g*5), D = Math.max(0, n[1] - S.y);
      const T = (-vy + Math.sqrt(vy*vy + 2*g*D))/g; S.jumpFall = { g, vy, T }; S.jumpDur = T;
    }
    S.leapJump = n[8] === "leap"; S.leapRot = n[9] || 0;
    S.jumpUp = n[1] < S.y - 5;   // 目的地がかなり高い=上へのジャンプ
    S.jumpFrom = [S.x, S.y]; S.dir = n[0] < S.x ? -1 : 1;
    S.x = S.tx = n[0]; S.y = S.ty = n[1]; S.act = "jump"; S.actT = S.jumpDur + (IMG.crouch ? .3 : .16); S.jumpAnim = true;
  } else { S.tx = n[0]; S.ty = n[1]; S.act = "walk"; }
}
function climb(){
  if (S.act === "sleep") return;
  S.path = TW_UP(); const n = S.path.shift();
  S.goal = "perch"; seg(n); say("♪", 2);
}
function descend(){
  const w = TAKEOFF(); w[3] = 1; w[4] = "fall"; S.path = [w];   // てっぺんから床へ一気に落ちる
  const n = S.path.shift(); S.goal = "wander"; seg(n);
}
let stepFlag = false;   // 歩きの足の交互表示用
const isNight = () => { const h = new Date().getHours(); return h >= 21 || h < 6; };   // 夜: 21時〜6時
function say(t, s=4){ msg = t; msgT = s; }

/* ---------- シミュレーション(1ステップ = dt秒) ---------- */
function step(dt){
  if (S.noSleep > 0) S.noSleep -= dt;
  if (S.leapCd > 0) S.leapCd -= dt;
  if (S.petT > 0){ S.petT -= dt; return; }   // なでなで中はじっとしている
  for (const k in S.block) S.block[k] = Math.max(0, S.block[k] - dt);
  const a = S.act;
  if (a === "sleep"){
    S.hunger -= .02*dt; S.thirst -= .02*dt; S.bladder += .008*dt;
    S.energy += (S.bDirt >= 80 ? .08 : .25)*dt;
    S.bDirt = cl(S.bDirt + .02*dt);
  } else {
    S.hunger -= .05*dt; S.thirst -= .06*dt; S.bladder += .03*dt;
    S.energy -= .03*dt; S.fun -= .04*dt; S.love -= .035*dt;
  }
  if (a === "walk"){
    const dx = S.tx - S.x, dy = S.ty - S.y, d = Math.hypot(dx, dy), m = (S.jmp ? 40 : 8)*dt;
    if (Math.abs(dx) > .5) S.dir = dx < 0 ? -1 : 1;
    if (d <= m){ S.x = S.tx; S.y = S.ty; arrive(); }
    else { S.x += dx/d*m; S.y += dy/d*m; }
  } else if (a === "jump"){ S.actT -= dt; if (S.actT <= 0) arrive();
  } else if (a === "chase"){   // 猫じゃらしを追いかける
    if (!S.toy){ S.act = "idle"; S.actT = 3; S.near = false; S.fun = cl(S.fun + 5); say("たのしかった！", 3); }
    else {
      const [tx, ty] = freeSpot(Math.max(10, Math.min(90, S.toy.x)), S.toy.y - 12);
      const dx = tx - S.x, dy = ty - S.y, d = Math.hypot(dx, dy);
      if (Math.abs(dx) > 1) S.dir = dx < 0 ? -1 : 1;
      S.fun = cl(S.fun + 2*dt); S.energy -= .05*dt; S.hunger -= .03*dt;
      if (d > 7){ S.near = false; const m = Math.min(d, 22*dt); S.x += dx/d*m; S.y += dy/d*m; }
      else {
        S.near = true; S.fun = cl(S.fun + 6*dt); S.love = cl(S.love + 3*dt);
        if (!(S.leapCd > 0)){   // 猫じゃらしに跳びつく(猫じゃらしの位置に向けて体の角度を変える)
          const rm = $("room"), Wp = rm.clientWidth, Hp = rm.clientHeight;
          const dxp = (S.toy.x - S.x)*Wp/100, dyp = (S.toy.y - (S.y - 4))*Hp/100;
          const ang = Math.atan2(dyp, Math.abs(dxp))*180/Math.PI;      // 真横=0° / 真上=-90° / 下=+
          const rot = Math.max(-50, Math.min(60, ang + 30));           // 絵の前足は約-30°の向きなので、その差だけ回す
          const hgt = Math.max(8, Math.min(26, (S.y - S.toy.y) + 6));  // 高い猫じゃらしほど高く跳ぶ
          S.leapCd = 1.4 + Math.random()*.8; S.near = false;
          seg([S.x + (S.toy.x > S.x ? 4 : -4), S.y, 1, 1, null, hgt, .42, null, "leap", rot]);
        }
      }
    }
  } else if (a === "lounge"){   // 窓辺でくつろぐ
    S.actT -= dt; S.fun = cl(S.fun + .05*dt); S.energy = cl(S.energy + .04*dt);
    if (S.actT <= 0 || S.hunger < 35 || S.thirst < 35 || S.bladder > 80 || S.love < 25) leaveSill();
  } else if (a === "eat"){
    if (S.food <= 0){ S.block.food = 20; say("ごはんがないよ…"); stepAway(); }
    else { const g = 6*dt; S.hunger += g; S.food -= 3.5*dt; S.bladder += .25*g;
      if (S.hunger >= 95){ say("おいしかった！"); stepAway(); } }
  } else if (a === "drink"){
    if (S.water <= 0){ S.block.water = 20; say("おみずがないよ…"); stepAway(); }
    else { const g = 7*dt; S.thirst += g; S.water -= 4*dt; S.bladder += .3*g;
      if (S.thirst >= 95){ say("ごくごく ぷはー"); stepAway(); } }
  } else if (a === "toilet"){
    S.actT -= dt;
    if (S.actT <= 0){ S.bladder = 0; S.tDirt = cl(S.tDirt + 35); say("すっきり！"); leaveObj(); }
  } else if (a === "sleep"){
    if (S.energy >= 95){ say("おはよう！"); leaveObj(true); }
  } else if (a === "play"){
    S.fun += 3*dt; S.actT -= dt;
    if (S.actT <= 0){ if (S.goal === "perch") return descend(); S.act = "idle"; S.actT = 4; }
  } else { // idle
    S.actT -= dt; if (S.actT <= 0){ if (S.fid === "loaf" || S.fid === "groom") S.actT = .5; else decide(); }   // 香箱座り中は動き出さない
  }
  S.hunger = cl(S.hunger, 3); S.thirst = cl(S.thirst, 3); S.energy = cl(S.energy, 3);
  S.fun = cl(S.fun, 3); S.love = cl(S.love, 3); S.bladder = cl(S.bladder);
  if (S.bladder >= 100 && a !== "sleep" && a !== "toilet"){ S.poops.push([S.x, S.y]); if (S.poops.length > 3) S.poops.shift(); S.bladder = 30; S.act = "idle"; S.actT = 3; say("あっ…"); }
  S.food = cl(S.food); S.water = cl(S.water);
}
/* ---- 置き物(お皿・トイレ・寝床・タワーの足もと)と重ならない床の位置 ---- */
function geom(){
  const rm = $("room"), rc = rm.getBoundingClientRect(), W = rm.clientWidth, H = rm.clientHeight, pet = $("pet");
  const rect = el => { const r = el.getBoundingClientRect(), L = rc.left + rm.clientLeft, T = rc.top + rm.clientTop;
    return { l: (r.left - L)/W*100, r: (r.right - L)/W*100, t: (r.top - T)/H*100, b: (r.bottom - T)/H*100 }; };
  const rects = ["food", "water", "toilet", "bed"].map(k => { const el = $("o_" + k).querySelector(".pic img") || $("o_" + k).querySelector(".pic");
    if (!el) return null; const q = rect(el); q.b += 3; return q; }).filter(Boolean);   // 起動直後(まだ描画前)は置き物なしとして扱う
  const tw = rect($("tower")); tw.t = tw.b - 6; rects.push(tw);
  return { rects, tower: rect($("tower")), ph: pet.offsetHeight/H*100, hw: pet.offsetHeight*.4/W*100, hwb: pet.offsetHeight*.38/W*100 };
}
function spotFree(G, x, y, w = 1){
  const feet = y + G.ph/2, hw = G.hw*w, T = G.tower;
  if (T && x + G.hwb*w > T.l && x - G.hwb*w < T.r && feet > T.t && feet - G.ph < T.b) return false;   // 猫の体がタワーに重なる場所は使わない
  return !G.rects.some(q => x + hw > q.l && x - hw < q.r && feet + 1.5 > q.t && feet - 2 < q.b); }
function freeSpot(x, y){
  x = Math.max(8, Math.min(92, x)); y = Math.max(52, Math.min(80, y));
  const G = geom(); if (spotFree(G, x, y)) return [x, y];
  let best = null, bd = 1e9;
  for (let yy = 52; yy <= 80; yy += 2) for (let xx = 8; xx <= 92; xx += 2){
    if (!spotFree(G, xx, yy)) continue;
    const d = Math.hypot(xx - x, yy - y); if (d < bd){ bd = d; best = [xx, yy]; } }
  return best || [50, 60];
}
function stepAway(){ const p = freeSpot(S.x + (S.x < 50 ? 14 : -14), Math.min(S.y, 66)); S.goal = "wander"; S.tx = p[0]; S.ty = p[1]; S.act = "walk"; }
function destOf(g){   // お皿は皿のすぐ奥、トイレ・寝床は箱の中(足が箱の底あたり)
  const im = (g === "food" || g === "water" || g === "toilet" || g === "bed") && $("o_" + g).querySelector(".pic img");
  if (im){
    const rm = $("room"), rc = rm.getBoundingClientRect(), r = im.getBoundingClientRect(), ph = $("pet").offsetHeight, fy = g === "toilet" ? .93 : g === "bed" ? .8 : .3;
    return [((r.left + r.width/2) - rc.left - rm.clientLeft)/rm.clientWidth*100, ((r.top + r.height*fy - ph/2) - rc.top - rm.clientTop)/rm.clientHeight*100];
  }
  return DEST[g];
}
// トイレ・寝床: まず「横の床」まで歩き、そこから縁をこえて中へジャンプで入る(縁の上を歩かない)
function stageOf(g, side){   // 入り口: left=左の床 / right=右の床 / back=置き物のうしろ
  const im = $("o_" + g).querySelector(".pic img"); if (!im) return null;
  const rm = $("room"), rc = rm.getBoundingClientRect(), r = im.getBoundingClientRect(), ph = $("pet").offsetHeight, cw = ph*(IMGK.walk || 1)*(IMGR.walk || .8909);
  let sx = r.left + r.width/2, feet = r.top - rm.clientHeight*.02;   // back
  if (side === "right"){ sx = r.right + cw/2 + 12; feet = r.top + r.height*.93; }
  else if (side === "left"){ sx = r.left - cw/2 - 12; feet = r.top + r.height*.93; }
  return [(sx - rc.left - rm.clientLeft)/rm.clientWidth*100, ((feet - ph/2) - rc.top - rm.clientTop)/rm.clientHeight*100];
}
function chooseSide(g){   // 左・右・うしろの3か所から、猫に近くて空いている入り口を選ぶ
  const G = geom();
  const c = ["left", "right", "back"].map(sd => ({ sd, p: stageOf(g, sd) })).filter(o => o.p && o.p[0] > 8 && o.p[0] < 92);
  const ok = c.filter(o => spotFree(G, o.p[0], o.p[1], .5));
  if (!ok.length) return "back";
  ok.sort((a, b) => Math.hypot(a.p[0] - S.x, a.p[1] - S.y) - Math.hypot(b.p[0] - S.x, b.p[1] - S.y));
  return ok[0].sd;
}
function go(goal){
  S.goal = goal;
  if (goal === "toilet" || goal === "bed"){
    S.stageSide = chooseSide(goal);
    const st = stageOf(goal, S.stageSide), ins = destOf(goal);
    if (st && ins){   // 入り口へ → 縁をこえてジャンプ(左右から入るときは、置き物のうしろを通って入り口へ)
      const jump = [ins[0], ins[1], 1, 1, null, 9, .34, goal];
      if (S.stageSide === "back"){ S.path = [jump]; seg([st[0], st[1], 1, 0]); }
      else { S.path = [[st[0], st[1], 1, 0], jump]; seg([st[0], Math.min(S.y, 62), 1, 0]); }
      return; }
  }
  [S.tx, S.ty] = destOf(goal); S.act = "walk";
}
function leaveObj(stretch){   // 中から横の床へジャンプで出る
  const k = S.inside;
  if (!k){ S.act = "idle"; S.actT = 3; if (stretch) fidget("stretch"); return; }
  const st = stageOf(k, S.stageSide || "back"); S.goal = "wander"; S.exiting = true; S.stretchAfter = !!stretch;
  seg(st ? [st[0], st[1], 1, 1, null, 9, .34] : [S.x - 12, S.y, 1, 1, null, 9, .34]);
}
function arrive(){
  if (S.path && S.path.length){ seg(S.path.shift()); return; }   // タワーを登る途中
  if (S.exiting){ S.inside = null; S.exiting = false; S.relocate = !S.stretchAfter; if (S.stretchAfter){ S.stretchAfter = false; fidget("stretch"); } }
  if (S.act === "jump"){ S.landT = .8; S.landAt = performance.now(); setTimeout(render, 270); setTimeout(render, 910); }
  const m = { food:"eat", water:"drink", toilet:"toilet", bed:"sleep", perch:"play", sill:"lounge" }[S.goal];
  S.act = m || "idle"; if (S.relocate && !m){   // 箱から出たあとは、置き物に重ならない場所へ移ってから休む
    S.relocate = false; const q = freeSpot(S.x, S.y);
    if (Math.hypot(q[0] - S.x, q[1] - S.y) > 2){ S.goal = "wander"; S.tx = q[0]; S.ty = q[1]; S.act = "walk"; } }
  S.actT = m === "toilet" ? 4 : (m === "play" ? 10 : (m === "lounge" ? 35 : (m ? 3 : 4)));
  if (m === "sleep") S.bDirt = cl(S.bDirt + 5);
}
function decide(){
  const c = [];
  if (S.energy < (S.noSleep > 0 ? 15 : (isNight() ? 65 : 35))) c.push([100 - S.energy + 20, "bed"]);
  if (S.thirst < 55){
    if (S.water > 0 && !S.block.water) c.push([60 - S.thirst, "water"]);
    else if (!S.block.water){ S.block.water = 20; say("おみずがないよ…"); } }
  if (S.hunger < 55){
    if (S.food > 0 && !S.block.food) c.push([60 - S.hunger, "food"]);
    else if (!S.block.food){ S.block.food = 20; say("ごはんがないよ…"); } }
  if (S.bladder > 65){
    if (S.tDirt < 80 && !S.block.toilet) c.push([S.bladder - 45, "toilet"]);
    else if (!S.block.toilet){ S.block.toilet = 20; say("トイレがよごれてる…"); } }
  if (c.length){ c.sort((a, b) => b[0] - a[0]); return go(c[0][1]); }
  if (S.love < 35){ S.goal = "wander"; [S.tx, S.ty] = freeSpot(45 + Math.random()*10, 72); S.act = "walk"; return; }
  if (S.energy < 60 && !isNight() && Math.random() < .15) return lounge();
  if (S.fun < 85 && Math.random() < .12) return Math.random() < .5 ? climb() : lounge();
  if (S.fun < 60){ if (Math.random() < .7) return climb(); S.act = "play"; S.actT = 8; say("♪"); return; }
  S.goal = "wander"; [S.tx, S.ty] = freeSpot(12 + Math.random()*76, 56 + Math.random()*22);
  S.act = "walk"; S.actT = 3 + Math.random()*4;
}

/* ---------- 表示 ---------- */
function jumpKey(){
  if (S.leapJump && IMG.leap) return "leap";   // 猫じゃらしに跳びつく
  if (S.jumpFall && IMG.fall) return "fall";
  if (S.jumpUp && IMG.jump) return "jump";
  return IMG.hop ? "hop" : IMG.jump ? "jump" : IMG.walk ? "walk" : null;
}
function face(){
  if (S.act === "jump"){ const jk = jumpKey(); if (jk) return jk; }
  if (S.fid === "stretch" && S.act === "idle" && IMG.stretch && !(S.petT > 0)) return "stretch";
  if (S.fid === "loaf" && S.act === "idle" && IMG.lounge && !(S.petT > 0)) return "lounge";   // 香箱座り
  if (S.fid === "groom" && S.act === "idle" && IMG.groom && !(S.petT > 0)) return "groom";   // 毛づくろい
  const ld = performance.now() - (S.landAt || 0);   // 着地からの経過ms: 前足着地のしゃがみ → 横向きで立つ → ふだんの姿
  if (ld < 900 && (S.act === "idle" || S.act === "play" || S.act === "lounge")) return IMG.land ? "land" : (ld < 260 && IMG.crouch ? "crouch" : "walk");
  if (S.act === "lounge") return IMG.lounge ? "lounge" : "normal";
  if (S.petT > 0) return "happy";
  if (fxOn && S.act === "idle" && S.happyT > 0) return "happy";
  if (S.act === "sleep") return "sleep";
  if (S.act === "eat" || S.act === "drink") return "eat";
  if (S.act === "play") return "happy";
  if ((S.act === "walk" || S.act === "chase") && IMG.walk) return stepFlag && IMG.walk2 ? "walk2" : "walk";
  if (S.act === "jump" && IMG.walk) return "walk";
  if (Math.min(S.hunger, S.thirst, S.energy, S.fun) < 25 || S.bladder > 85 || S.love < 20 || S.poops.length) return "sad";
  return "normal";
}
function petSVG(s){
  const eyes = {
    normal:'<g class="ey"><circle cx="80" cy="95" r="9" fill="#4a3040"/><circle cx="120" cy="95" r="9" fill="#4a3040"/></g>',
    happy:'<path d="M70 98q10-14 20 0M110 98q10-14 20 0" stroke="#4a3040" stroke-width="6" fill="none" stroke-linecap="round"/>',
    sleep:'<path d="M70 96h20M110 96h20" stroke="#4a3040" stroke-width="6" stroke-linecap="round"/>',
    sad:'<g class="ey"><circle cx="80" cy="97" r="9" fill="#4a3040"/><circle cx="120" cy="97" r="9" fill="#4a3040"/></g><path d="M66 82l24 6M134 82l-24 6" stroke="#4a3040" stroke-width="4" stroke-linecap="round"/>'
  };
  const mouth = {
    normal:'<path d="M90 118q10 10 20 0" stroke="#4a3040" stroke-width="5" fill="none" stroke-linecap="round"/>',
    happy:'<path d="M85 115q15 22 30 0z" fill="#ff7a9c"/>',
    eat:'<ellipse cx="100" cy="124" rx="13" ry="11" fill="#ff7a9c"/>',
    sleep:'<circle cx="100" cy="120" r="4" fill="#4a3040"/>',
    sad:'<path d="M90 126q10-10 20 0" stroke="#4a3040" stroke-width="5" fill="none" stroke-linecap="round"/>'
  };
  return `<svg viewBox="0 0 200 200"><ellipse cx="100" cy="182" rx="60" ry="9" fill="rgba(0,0,0,.08)"/>
  <ellipse cx="58" cy="42" rx="20" ry="30" fill="#ffb6cf" transform="rotate(-18 58 42)"/>
  <ellipse cx="142" cy="42" rx="20" ry="30" fill="#ffb6cf" transform="rotate(18 142 42)"/>
  <ellipse cx="100" cy="110" rx="78" ry="70" fill="#ffc9dc"/>
  <ellipse cx="62" cy="120" rx="12" ry="8" fill="#ff9fbd" opacity=".7"/><ellipse cx="138" cy="120" rx="12" ry="8" fill="#ff9fbd" opacity=".7"/>
  ${eyes[s === "eat" ? "happy" : s]}${mouth[s]}</svg>`;
}

const keys = {};
function setHTML(el, k, html){ if (keys[el.id] !== k){ keys[el.id] = k; el.innerHTML = html; } }
const pic = (name, emo) => { const u = IMG[name] || IMG[name.replace(/_(dirty|empty|low)$/, "")]; return u ? `<img src="${u}" alt="">` : emo; };
const bar = v => `<div class="bar"><i class="${v < 25 ? "low" : ""}" style="width:${v}%"></i></div>`;

function render(){
  let f = face();
  if ((blinkOn || S.petT > 0 || (S.act === "lounge" && S.shut)) && IMG[f + "_blink"]) f += "_blink";
  setHTML($("in"), f, '<div class="bob" id="bob">' + (IMG[f] ? `<img class="s-${f}" style="--k:${IMGK[f] || 1};--r:${IMGR[f] || 1}" src="${IMG[f]}" alt="">` : petSVG(f)) + '</div>');
  $("bob").className = "bob " + (S.petT > 0 ? "purr" : (S.act === "walk" || (S.act === "chase" && !S.near)) ? "walk" : S.act === "chase" ? "play" : S.act === "jump" ? "idle" : S.act === "play" ? "play" : S.act === "sleep" ? "sleep"
    : (S.act === "eat" || S.act === "drink") ? "eat" : S.act === "toilet" ? "squat"
    : (S.hunger < 35 || S.thirst < 35 || S.love < 35) ? "sway" : "idle")
    + ((S.fid && !((S.fid === "stretch" && IMG.stretch) || (S.fid === "loaf" && IMG.lounge) || (S.fid === "groom" && IMG.groom)) && (S.fid === "wig" || S.act === "idle")) ? " f-" + S.fid : "");
  $("in").className = "in" + (S.dir < 0 ? " flip" : "");
  if (S.jumpAnim){
    S.jumpAnim = false; const [ox, oy] = S.jumpFrom, pe = $("pet"); pe.classList.add("jumping");
    const fr = [];   // 横は一定の速さ、縦は放物線(弧を描いて すばやく着地)
    const F = S.jumpFall;
    for (let i = 0; i <= 16; i++){ const u = i/16;
      const top = F ? oy + F.vy*F.T*u + .5*F.g*F.T*F.T*u*u : oy + (S.y - oy)*u - 4*(S.jumpH || 12)*u*(1 - u);
      fr.push({ left: (ox + (S.x - ox)*u) + "%", top: top + "%" }); }
    const dur = (S.jumpDur || .3)*1000, DL = IMG.crouch ? 180 : 110, REAL = !!IMG.jump;   // DL: 踏み切り前にしゃがむ時間(ms)
    const an = pe.animate(fr, { duration: dur, delay: DL, easing: "linear", fill: "backwards" });
    an.onfinish = () => pe.classList.remove("jumping");
    // 着地の瞬間にぴったり次の絵へ(描画の間隔を待たない)
    setTimeout(() => { if (S.act === "jump"){ S.actT = 0; arrive(); render(); } }, DL + dur + 20);
    const ch = $("bob").firstElementChild;
    if (ch && ch.animate){
      const w = ch.getBoundingClientRect().width, m = (S.jumpFall ? 1 : .7)*(REAL ? .45 : 1), tot = DL + dur, c = DL/tot;
      const fk = (d, sx, sy) => `rotate(${d}deg) translateY(${-(w/2)*Math.sin(Math.abs(d)*Math.PI/180)}px) scale(${sx},${sy})`;
      const at = u => c + (1 - c)*u;
      let pose;
      if (S.leapJump){   // 猫じゃらしの方向へ体をかたむけて跳ぶ → 着地で戻る
        const rot = S.leapRot || 0; ch.style.transformOrigin = "45% 70%";
        pose = ch.animate([{ transform: "none", offset: 0 }, { transform: `rotate(${rot*.3}deg)`, offset: c*.8 }, { transform: `rotate(${rot}deg)`, offset: at(.3) },
          { transform: `rotate(${rot}deg)`, offset: at(.7) }, { transform: `rotate(${rot*.35}deg)`, offset: 1 }], { duration: tot, easing: "ease-in-out", fill: "forwards" });
        pose.onfinish = () => { ch.animate([{ transform: `rotate(${rot*.35}deg)` }, { transform: "none" }], { duration: 160, easing: "ease-in" }); pose.cancel(); ch.style.transformOrigin = ""; };
      } else {
      pose = ch.animate([
        { transform: "none", offset: 0 },
        { transform: REAL ? "none" : "scale(1.1,.86)", offset: c*.7 },               // しゃがむ
        { transform: fk(-25*m, REAL ? 1 : .9, REAL ? 1 : 1.15), offset: at(.1) },          // 後ろ足で蹴って伸びる(鼻先が上、後ろ足が最後に離れる)
        { transform: fk(-8*m, REAL ? 1 : .95, REAL ? 1 : 1.08), offset: at(.45) },
        { transform: fk(12*m, 1, 1), offset: at(.8) },               // 鼻先が下がる
        { transform: fk(22*m, 1, 1), offset: 1 }                     // 前足から着地
      ], { duration: tot, easing: "linear", fill: "forwards" });
      pose.onfinish = () => { ch.animate([{ transform: fk(22*m, REAL ? 1 : 1.08, REAL ? 1 : .88) }, { transform: "none" }], { duration: 160, easing: "ease-in" }); pose.cancel(); };
      }
    }
    // 専用画像があれば差し替え: しゃがみ → 空中 → (着地は face() が land を表示)
    const setImg = k => { const c2 = $("bob") && $("bob").firstElementChild; if (c2 && c2.tagName === "IMG" && IMG[k]){ c2.src = IMG[k]; c2.style.setProperty("--k", IMGK[k] || 1); c2.style.setProperty("--r", IMGR[k] || 1); } };
    if (IMG.crouch){ setImg("crouch"); setTimeout(() => setImg(jumpKey() || "walk"), DL); }
  }
  $("pet").style.setProperty("--sc", S.sc || 1); $("pet").style.left = S.x + "%"; $("pet").style.top = S.y + "%";

  const defs = {
    food:  { lv:S.food,        off:S.food <= 0,  bad:false,          key:"food" + (S.food <= 0 ? "_empty" : S.food < 25 ? "_low" : "") },
    water: { lv:S.water,       off:S.water <= 0, bad:false,          key:"water" + (S.water <= 0 ? "_empty" : S.water < 25 ? "_low" : "") },
    toilet:{ lv:100 - S.tDirt, off:false,        bad:S.tDirt >= 80, key:"toilet" + (S.tDirt >= 80 ? "_dirty" : "") },
    bed:   { lv:100 - S.bDirt, off:false,        bad:S.bDirt >= 80, key:"bed" + (S.bDirt > 75 ? "_low" : "") }
  };
  for (const k in defs){
    const d = defs[k], el = $("o_" + k);
    el.style.left = OBJ[k][0] + "%"; el.style.top = OBJ[k][1] + "%";
    el.classList.toggle("off", d.off && !IMG[d.key]);   // 専用の空画像があるときは暗くしない
    setHTML(el, d.key + (d.lv < 25) + Math.round(d.lv/5),
      `<div class="pic">${pic(d.key, EMO[k])}${d.bad && !(k === "bed" && IMG.bed_low) ? '<span class="bd">💩</span>' : ""}${d.lv < 25 ? '<span class="wn">❗</span>' : ""}</div>${bar(d.lv)}`);
  }
  $("room").classList.toggle("night", isNight());
  const pk = S.poops.map(p => p.join()).join("|");
  if (keys.p !== pk){
    keys.p = pk;
    $("poops").innerHTML = S.poops.map((p, i) => `<div class="poop" data-i="${i}" style="left:${p[0]}%;top:${Math.min(92, p[1] + 14)}%">💩</div>`).join("");
    document.querySelectorAll(".poop").forEach(el => el.onclick = ev => {
      ev.stopPropagation(); S.poops.splice(+el.dataset.i, 1); S.love = cl(S.love + 3);
      say("きれいになったね"); fx("✨", S.x, S.y); save(); render(); });
  }

  let t = msg;
  if (!t){
    if (S.act === "sleep") t = "💤";
    else if (S.act === "lounge") t = "😌";
    else if (S.act === "eat" || S.act === "drink") t = "";
    else if (S.hunger < 35) t = "🍙?";
    else if (S.thirst < 35) t = "💧?";
    else if (S.bladder > 80) t = "🚽?";
    else if (S.energy < 30) t = "😪";
    else if (S.love < 35) t = "💗?";
  }
  $("bubble").textContent = t;
  $("dark").classList.toggle("on", S.act === "sleep");
  // 使っている最中は、手前の壁だけを猫の上に重ねる → 猫が中に入って見える
  [["toilet", S.inside === "toilet"], ["bed", S.inside === "bed"]].forEach(([k, on]) => {
    const fe = $("front_" + k), im = $("o_" + k).querySelector(".pic img");
    if (!on || !im){ fe.style.display = "none"; return; }
    const rm = $("room"), rc = rm.getBoundingClientRect(), r = im.getBoundingClientRect();
    if (fe.getAttribute("src") !== im.getAttribute("src")) fe.src = im.src;
    fe.style.cssText = `display:block;left:${r.left - rc.left - rm.clientLeft}px;top:${r.top - rc.top - rm.clientTop}px;width:${r.width}px;height:${r.height}px;clip-path:${FRONT_CLIP[k]}`;
  });
}

/* ---------- おせわ(タップ) ---------- */
function fx(e, x, y){
  const s = document.createElement("div"); s.className = "fl"; s.textContent = e;
  s.style.left = x + "%"; s.style.top = y + "%"; $("fx").appendChild(s); setTimeout(() => s.remove(), 1300);
}
const care = {
  food(){ if (S.food >= 99) return say("ごはんいっぱいだよ"); S.food = 100; S.block.food = 0; say("ごはんだよ！"); fx("🍚", ...OBJ.food); },
  water(){ if (S.water >= 99) return say("おみずいっぱいだよ"); S.water = 100; S.block.water = 0; say("おみずだよ！"); fx("💧", ...OBJ.water); },
  toilet(){ if (S.act === "toilet" || (S.act === "walk" && S.goal === "toilet")) return say("いまつかうよ"); if (S.tDirt < 1) return say("きれいだよ");
    S.tDirt = 0; S.block.toilet = 0; say("ぴかぴか！"); fx("✨", ...OBJ.toilet); },
  bed(){ if (S.act === "sleep") return say("ねんねちゅう…"); if (S.bDirt < 1) return say("きれいだよ");
    S.bDirt = 0; say("ふかふか！"); fx("✨", ...OBJ.bed); }
};
for (const k in care) $("o_" + k).onclick = () => { care[k](); save(); render(); };
// なでなで: ペットの上を指やマウスでなぞる(タッチのスワイプ/マウスはボタンを押さなくてもOK)
let pd = null, lastStroke = 0;
const roomEl = $("room");
// ねているこを おこす: ペットをタップ、またはゆびでこする
function wake(){
  if (S.act !== "sleep") return;
  S.noSleep = 120; S.love = cl(S.love + 5);
  say("ふわぁ…", 3); leaveObj(true); fx("✨", S.x, S.y - 10); save(); render();
}
$("pet").onclick = wake;
/* ---- 猫じゃらし: ゆびでつかんで動かすと、猫が追いかける ---- */
const toyRest = () => { const m = bgMap(); return [(1010*m.sc + m.xo)/m.cw*100, (190*m.sc + m.yo)/m.ch*100]; };   // 置き場所: 上の壁(窓とタワーのあいだ)。「柄」の位置
const TOY_SVG = '<svg viewBox="0 0 100 100"><path d="M90 98L40 38" stroke="#b9772f" stroke-width="7" stroke-linecap="round"/><path d="M40 38Q30 34 24 26" stroke="#8a5a2b" stroke-width="2.5" fill="none"/><g transform="translate(22 22)"><ellipse rx="8" ry="19" fill="#ff9ec0" transform="rotate(-60)"/><ellipse rx="8" ry="19" fill="#ffd36e" transform="rotate(-10)"/><ellipse rx="8" ry="19" fill="#9fd8ff" transform="rotate(40)"/><circle r="5" fill="#fff"/></g></svg>';
const toyEl = $("toy");
// 指でつかむ位置=柄(絵の中の%)、猫が追いかける位置=羽根の先(絵の中の%)。画像を差し替えたらここを合わせる
const TOY_GRIP = [80, 86], TOY_HEAD = [22, 22];
toyEl.style.setProperty("--gx", -TOY_GRIP[0] + "%"); toyEl.style.setProperty("--gy", -TOY_GRIP[1] + "%");
toyEl.style.setProperty("--ox", TOY_GRIP[0] + "%"); toyEl.style.setProperty("--oy", TOY_GRIP[1] + "%");
toyEl.innerHTML = IMG.toy ? `<img src="${IMG.toy}" alt="">` : TOY_SVG;
const placeToy = (x, y) => { toyEl.style.left = x + "%"; toyEl.style.top = y + "%"; };
placeToy(...toyRest()); toyEl.classList.add("rest");
let toyDrag = false;
addEventListener("resize", () => { if (!toyDrag) placeToy(...toyRest()); });
function moveToy(e){
  const rm = $("room"), r = rm.getBoundingClientRect();
  const x = Math.max(3, Math.min(97, (e.clientX - r.left - rm.clientLeft)/rm.clientWidth*100));
  const y = Math.max(8, Math.min(96, (e.clientY - r.top - rm.clientTop)/rm.clientHeight*100));
  placeToy(x, y);   // 指の位置に「柄」が来る
  const tr = toyEl.getBoundingClientRect();   // 猫が追いかける目標は羽根の先
  S.toy = { x: (tr.left + tr.width*TOY_HEAD[0]/100 - r.left - rm.clientLeft)/rm.clientWidth*100,
            y: (tr.top + tr.height*TOY_HEAD[1]/100 - r.top - rm.clientTop)/rm.clientHeight*100 };
}
toyEl.addEventListener("pointerdown", e => {
  e.preventDefault(); e.stopPropagation(); toyDrag = true;
  try { toyEl.setPointerCapture(e.pointerId); } catch(_) {}
  toyEl.classList.remove("rest"); toyEl.classList.add("drag"); moveToy(e);
});
toyEl.addEventListener("pointermove", e => { if (toyDrag) moveToy(e); });
["pointerup", "pointercancel"].forEach(t => toyEl.addEventListener(t, () => {
  if (!toyDrag) return; toyDrag = false; S.toy = null;
  toyEl.classList.remove("drag"); toyEl.classList.add("rest"); placeToy(...toyRest());
}));
$("tower").onclick = () => { if (S.act !== "sleep" && S.act !== "jump" && S.goal !== "perch" && S.y >= 50) climb(); };
roomEl.addEventListener("pointermove", e => {
  const b = $("bob"); if (!b || S.act === "jump" || S.toy) return;
  const r = b.getBoundingClientRect();
  const on = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
  if (!on){ pd = null; return; }
  if (!pd){ pd = { x: e.clientX, y: e.clientY, acc: 0 }; return; }
  pd.acc += Math.hypot(e.clientX - pd.x, e.clientY - pd.y); pd.x = e.clientX; pd.y = e.clientY;
  if (S.act === "sleep"){ if (e.buttons > 0 && pd.acc > 80) wake(); return; }
  if (pd.acc > 4){ S.petT = 1.5; S.happyT = 1.5; lastStroke = Date.now(); }
  if (pd.acc > 70){ pd.acc = 0; S.love = cl(S.love + 5); S.fun = cl(S.fun + 1.5);
    fx("💗", S.x + Math.random()*8 - 4, S.y - 12); say("♪", 2); }
  render();
});
["pointerup", "pointercancel", "pointerleave"].forEach(t => roomEl.addEventListener(t, () => { pd = null; }));

$("room").onclick = e => {   // ゆかをタップ → ペットがよばれて来る
  if (e.target.id !== "room" || S.act === "sleep" || Date.now() - lastStroke < 500) return;
  const r = $("room").getBoundingClientRect();
  { const m = bgMap(), ix = (e.clientX - r.left - $("room").clientLeft - m.xo)/m.sc, iy = (e.clientY - r.top - $("room").clientTop - m.yo)/m.sc;
    if (ix > 118 && ix < 910 && iy > 60 && iy < 455 && S.goal !== "sill"){ lounge(); render(); return; } }   // まどをタップ → 出窓へ
  S.tx = Math.max(10, Math.min(90, (e.clientX - r.left)/r.width*100));
  S.ty = Math.max(52, Math.min(80, (e.clientY - r.top)/r.height*100));
  [S.tx, S.ty] = freeSpot(S.tx, S.ty);
  S.path = []; S.sc = 1; S.jmp = false;
  S.love = cl(S.love + 4); say("♪", 2); S.goal = "wander";
  if (S.inside && S.act !== "jump"){ leaveObj(); return; }
  if (S.act === "jump") return;
  if (S.y < 50) seg([S.tx, S.ty, 1, 1, "fall"]);   // タワーの上からタップした床へ飛び降りる
  else S.act = "walk";
  fx("👆", S.tx, S.ty); render();
};

function save(){ try { S.last = Date.now(); localStorage.setItem(KEY, JSON.stringify(S)); } catch(e){} }

/* ---------- 起動:閉じていた時間ぶんも進める(最大8時間) ---------- */
const away = Math.min((Date.now() - S.last)/1000, 8*3600);
for (let t = 0; t < away; t += 5) step(5);
S.happyT = 0; S.fid = ""; S.fidT = 0; S.jumpAnim = false; S.petT = 0; S.landT = 0; S.landAt = 0; S.toy = null; S.near = false;
if (away > 60) say("おるすばんしてたよ", 6);

setInterval(() => {
  step(.5);
  if (S.happyT > 0) S.happyT -= .5;
  if (S.landT > 0) S.landT -= .5;
  if (S.act === "lounge"){ if (Math.random() < .12) S.shut = !S.shut; } else S.shut = false;
  if (S.fidT > 0){ if ((S.fidT -= .5) <= 0) S.fid = ""; }
  else if (S.act === "idle" && !(S.petT > 0) && Math.random() < .035)   // ときどきのびをする
    { const gs = ["stretch"]; if (IMG.lounge) gs.push("loaf"); if (IMG.groom) gs.push("groom"); fidget(gs[Math.floor(Math.random()*gs.length)]); }   // のび / 香箱座り / 毛づくろい
  if (S.act === "sleep" && Math.random() < .2) fx("💤", S.x + 4, S.y - 20);
  if (S.toy && S.act !== "sleep" && S.act !== "jump" && S.act !== "chase"){   // 猫じゃらしを見つけたら寄ってくる
    S.path = []; S.goal = "wander";
    if (S.inside) leaveObj();
    else if (S.y < 50) seg([Math.max(10, Math.min(90, S.toy.x)), 70, 1, 1, "fall"]);   // 高い所にいたら飛び降りる
    else { S.act = "chase"; S.sc = 1; }
  }
  if (msgT > 0 && (msgT -= .5) <= 0) msg = "";
  render();
  if (Math.random() < .05) save();
}, 500);
// 歩いている間、2枚の足の絵(walk と walk2)を0.2秒ごとに交互に出す
setInterval(() => {
  if (IMG.walk2 && (S.act === "walk" || (S.act === "chase" && !S.near))){ stepFlag = !stepFlag; render(); }
  else if (stepFlag){ stepFlag = false; render(); }
}, 200);
// まばたき(2.5〜6秒おき、ときどき2回続けて)
(function blinkLoop(){
  setTimeout(() => {
    blinkOn = true; render();
    setTimeout(() => {
      blinkOn = false; render();
      if (Math.random() < .2) setTimeout(() => { blinkOn = true; render(); setTimeout(() => { blinkOn = false; render(); }, 110); }, 170);
      blinkLoop();
    }, 130);
  }, 2500 + Math.random()*3500);
})();
document.addEventListener("visibilitychange", () => { if (document.hidden) save(); });
render();
