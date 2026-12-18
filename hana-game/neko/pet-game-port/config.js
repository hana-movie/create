/* =====================================================================
   config.js — 画像の割り当て・サイズ補正・道具の位置(ここだけ触れば画像が差し替わります)
   * 画像のパスを書き換えると、その場面の絵が入れ替わります(空欄 "" は「使わない」)
   * 座標の%は、部屋(#room)の幅・高さに対する割合です
   ===================================================================== */
/* ===== 画像差し替え用 =====
   ファイルパスを入れると仮画像(絵文字・図形)の代わりに表示されます。空欄なら仮画像。
   ペット : normal happy eat sleep sad walk / walk2=歩くときの反対の足が出ている絵(入れると2枚を交互に表示)
   sleep=寝ている絵(寝床の中に出ます。縦長・横長どちらでもOK。大きさは下の IMGK に sleep:1.2 のように足して調整) / stretch=のび / crouch=踏み切り前のしゃがみ / jump=空中(のぼり) / fall=空中(おり) / land=着地 / lounge=窓辺でくつろぐ / toy=猫じゃらし (空欄なら横向きの walk 画像を使用)
   ものたち: food food_empty water water_empty toilet toilet_dirty bed bed_dirty */
const ROOM = "assets/room.webp";
const TOWER = "assets/cat_tower.webp";   // キャットタワー   // 部屋の背景(差し替えはここ)
const FRONT = "assets/cat_front.webp";
const SIDE = "assets/cat_walk.webp";   // 歩く・走る(横向き)
const FRONTC = "assets/cat_front_closed.webp";   // 目を閉じた正面(まばたき・ねんね用)
const SIDEC = "assets/cat_walk_closed.webp";   // 歩く(目を閉じた版・まばたき用)   // 目を閉じた横向き(まばたき用)
const EATI = "assets/cat_eat.webp";   // 食べる・飲む(正面・頭を下げる)
const SLEEPI = "assets/cat_sleep_curled.webp";   // 丸まって寝る
const LOAFI = "assets/cat_loaf.webp";   // 香箱座り(窓辺でくつろぐ)
const REACHI = "assets/cat_leap.webp";   // 手を伸ばして跳ぶ(登るジャンプ・跳びつき)
const FOODLOW = "assets/food_low.webp";   // ごはん ほぼ空(❗が出る時)
const WATERLOW = "assets/water_low.webp";   // 水 ほぼ空(❗が出る時)
const BEDLOW = "assets/bed_low.webp";   // 寝床 くしゃくしゃ(❗が出る時)
const GROOMI = "assets/cat_groom.webp";   // 毛づくろい
const STRETCH = "assets/cat_stretch.webp";   // のび・あくび
const CROUCH = "assets/cat_crouch.webp";   // ジャンプ前(しゃがみ)・着地
const JUMPI = "assets/cat_jump.webp";   // ジャンプ中
const IMGK = { walk:0.92, walk_blink:0.92, walk2:0.92, eat:0.855, sleep:0.45, stretch:0.909, crouch:0.95, jump:0.943, leap:0.85, groom:0.9, hop:0.943, fall:0.943, lounge:0.72 };   // 画像ごとの表示サイズ補正(猫の大きさをそろえる)
const BOWL_FOOD = "assets/food_full.webp";
const BOWL_WATER = "assets/water_full.webp";
const BOWL_EMPTY = "assets/bowl_empty.webp";   // 空のお皿(ごはん・水 共通)
const TOILET = "assets/toilet.webp";
const BED = "assets/bed.webp";
// 手前の壁(猫が中に入って見える): 画像の%座標で、手前の縁より下を前面に重ねる
const FRONT_CLIP = { toilet: "polygon(-1.8% 24.4%,11.8% 25.1%,16.0% 38.6%,25.3% 47.6%,37.0% 52.4%,49.4% 53.6%,62.6% 52.4%,75.0% 47.6%,83.5% 38.6%,88.0% 25.1%,102.1% 24.4%,102.1% 104.5%,-1.8% 104.5%)", bed: "polygon(-1.5% 36.6%,14.9% 44.0%,24.6% 54.4%,34.4% 61.8%,49.3% 64.0%,64.2% 61.8%,73.9% 55.9%,84.4% 44.0%,101.6% 36.6%,101.6% 103.4%,-1.5% 103.4%)" };
const IMG = { normal:FRONT, happy:FRONT, eat:EATI, sleep:SLEEPI, sad:FRONT, walk:SIDE, walk2:"", jump:JUMPI, fall:JUMPI, hop:JUMPI, leap:REACHI, groom:GROOMI, crouch:CROUCH, stretch:STRETCH, land:"", lounge:LOAFI, toy:"",
  normal_blink:FRONTC, sad_blink:FRONTC, happy_blink:FRONTC, walk_blink:SIDEC,
  food:BOWL_FOOD, food_low:FOODLOW, food_empty:BOWL_EMPTY, water:BOWL_WATER, water_low:WATERLOW, water_empty:BOWL_EMPTY, bed_low:BEDLOW,
  toilet:TOILET, bed:BED, /* toilet_dirty:"", bed_dirty:"" は空欄なら通常画像+💩を表示 */ toilet_dirty:"", bed_dirty:"" };

// 画像の縦横比(読み込み前でも幅がつぶれないように) と 先読み
const IMGR = { eat:0.8791, sleep:1.5499, normal:.6875, happy:.6875, sad:.6875, normal_blink:.6875, sad_blink:.6875, happy_blink:.6875,
  walk:1.3797, walk_blink:1.3797, walk2:1.3797, stretch:1.3744, crouch:1.4341, jump:1.6507, leap:1.3436, groom:1.1688, hop:1.6507, fall:1.6507, lounge:1.3408 };
Object.values(IMG).forEach(u => { if (u){ const im = new Image(); im.src = u; } });

/* ---- 道具の位置 ---- */
const OBJ  = { food:[10,87], water:[24,87], toilet:[54,86], bed:[88,87] };   // 道具の位置(%)
const DEST = { food:[10,69], water:[24,69], toilet:[60,71], bed:[88,72] };   // ペットが立つ位置(%)
const EMO  = { food:"🍲", water:"🥛", toilet:"🚽", bed:"🛏️" };
