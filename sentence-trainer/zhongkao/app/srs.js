/* app/srs.js —— 20261224 批二②：间隔重复（只碰自己一个键 sq_srs_v1）
   主程序（main.js）一行不改逻辑，只在这三处喊一声：
     · 第一关翻到一张词卡 → touch(w)   只记「今天见过」，不改间隔
     · 第二关认词选义       → mark(w, ok)
     · 第三关句子里认       → mark(w, ok)
   答对：第一次答对就拉到 3 天，之后 3 → 7 → 15 → 30 天往上走；答错：立刻回到 1 天。
   到期还没练、且已经超出一个周期 → 间隔减半（最低 1 天），下次练到再回升。
   order(list)：把到期词按到期日从早到晚提到最前，其余顺序一律不动。 */
(function () {
  var K = "sq_srs_v1";
  var STEPS = [3, 7, 15, 30];
  var lastFix = 0;

  function pad(n) { return n < 10 ? "0" + n : "" + n; }
  function today() {
    var d = new Date();
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  }
  function dayNo(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ""));
    if (!m) return 0;
    return Math.floor(Date.UTC(+m[1], +m[2] - 1, +m[3]) / 86400000);
  }
  function load() {
    try {
      var o = JSON.parse(localStorage.getItem(K) || "null");
      if (!o || typeof o !== "object" || !o.w || typeof o.w !== "object") o = { v: 1, w: {} };
      return o;
    } catch (e) { return { v: 1, w: {} }; }
  }
  function save(o) { try { localStorage.setItem(K, JSON.stringify(o)); } catch (e) {} }
  function key(w) { return String(w || "").trim().toLowerCase(); }

  function recNew() { return { d: "", n: 0, iv: 1, miss: 0 }; }
  function ivOf(r) { var v = r && r.iv | 0; return v > 0 ? v : 1; }
  /* 到期日（天序号）：上次练的那天 + 间隔 */
  function dueNo(r) { return r && r.d ? dayNo(r.d) + ivOf(r) : 0; }
  function isDue(r, now) { return !!r && !!r.d && now >= dueNo(r); }

  /* 惰性规整：超期一个周期以上没练，间隔减半（节流一分钟，别每帧都算） */
  function fixOverdue(db) {
    var t = Date.now();
    if (t - lastFix < 60000) return;
    lastFix = t;
    var now = dayNo(today()), ch = 0, w;
    for (w in db.w) {
      var r = db.w[w];
      if (!isDue(r, now)) continue;
      var over = now - dueNo(r), iv = ivOf(r);
      if (over > iv && iv > 1) { r.iv = Math.max(1, iv >> 1); ch++; }
    }
    if (ch) save(db);
  }

  function touch(w) {
    var k = key(w);
    if (!k) return;
    var db = load(), r = db.w[k], t = today();
    if (!r) { r = recNew(); db.w[k] = r; }
    r.d = t;
    if (!(r.iv | 0)) r.iv = 1;
    save(db);
  }

  function mark(w, ok) {
    var k = key(w);
    if (!k) return;
    var db = load(), r = db.w[k] || recNew();
    db.w[k] = r;
    if (ok) {
      r.n = (r.n | 0) + 1;
      r.iv = STEPS[Math.min(r.n, STEPS.length) - 1];
      r.miss = 0;
    } else {
      r.n = 0;
      r.miss = (r.miss | 0) + 1;
      r.iv = 1;
    }
    r.d = today();
    save(db);
  }

  /* 到期词优先：list 里到期的按到期日升序排在前面，其余保持原顺序 */
  function order(list) {
    if (!list || !list.length) return list || [];
    var db = load();
    fixOverdue(db);
    var now = dayNo(today()), due = [], rest = [];
    for (var i = 0; i < list.length; i++) {
      var r = db.w[key(list[i])];
      if (isDue(r, now)) due.push({ w: list[i], t: dueNo(r), i: i });
      else rest.push(list[i]);
    }
    if (!due.length) return list;
    due.sort(function (a, b) { return a.t - b.t || a.i - b.i; });
    return due.map(function (x) { return x.w; }).concat(rest);
  }

  function dueList() {
    var db = load();
    fixOverdue(db);
    var now = dayNo(today()), out = [];
    for (var w in db.w) {
      var r = db.w[w];
      if (isDue(r, now)) out.push({ w: w, due: dueNo(r), iv: ivOf(r), n: r.n | 0, miss: r.miss | 0 });
    }
    out.sort(function (a, b) { return a.due - b.due || (a.w < b.w ? -1 : 1); });
    return out;
  }

  function dueCount() { return dueList().length; }

  function state(w) { return load().w[key(w)] || null; }

  window.__SRS = {
    touch: touch,
    mark: mark,
    order: order,
    dueList: dueList,
    dueCount: dueCount,
    state: state,
    _key: K
  };
})();
