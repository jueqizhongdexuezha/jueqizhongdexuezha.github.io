/* 20261227 分身：中考版 / 高考版共用同一份（两版 app/sqcrew.js 逐字相同，改一处得两边一起改）。
   本体手绘松鼠的复制体，最多 3 只，从本体位置跳到错格上方；落地后每帧跟着格子走，不压字。
   对外只开两个口子：window.SQCREW.fly(idxs, tier) 与 window.SQCREW.clear()。
   本文件不依赖 main.js 里的 $ 与 RM：自己取 #sqCrew，自己算 prefers-reduced-motion。 */
(function () {
  "use strict";
  if (window.SQCREW) return;

  var SQ_SVG = '<svg viewBox="0 0 30 30" width="54" height="54"><ellipse cx="9" cy="7" rx="3.4" ry="4.2" fill="#c98a4b" stroke="#8a5a35" stroke-width="1"/><ellipse cx="21" cy="7" rx="3.4" ry="4.2" fill="#c98a4b" stroke="#8a5a35" stroke-width="1"/><ellipse cx="15" cy="16" rx="10.5" ry="9.8" fill="#d99b56" stroke="#8a5a35" stroke-width="1.1"/><ellipse cx="15" cy="18.5" rx="7" ry="6" fill="#f6d7b4"/><ellipse class="flyEye" cx="11.2" cy="14.6" rx="2.1" ry="2.4" fill="#33261b"/><ellipse class="flyEye" cx="18.8" cy="14.6" rx="2.1" ry="2.4" fill="#33261b"/><circle cx="11.9" cy="13.7" r=".7" fill="#fff"/><circle cx="19.5" cy="13.7" r=".7" fill="#fff"/><circle cx="9" cy="19.8" r="2.2" fill="#f2a9a0" opacity=".6"/><circle cx="21" cy="19.8" r="2.2" fill="#f2a9a0" opacity=".6"/><path d="M13.9 17.6 L16.1 17.6 L15 19 Z" fill="#6d4526"/></svg>';

  var RM = false;
  try { RM = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches); } catch (e) {}

  var sqCrewPool = [];
  var sqCrewTimers = [];
  var sqCrewT = 0;
  var sqCrewLive = [];
  var sqCrewRaf = 0;
  var sqCrewTick = 0;

  function sqCrewBox() { return document.getElementById("sqCrew"); }

  /* 判错那一下页面会自己滚一段、提示条也会把格子顶开，
     所以落点不能只在起飞时量一次；落地后每帧跟着格子走，谁也别压字 */
  function sqCrewTrack() {
    if (sqCrewRaf) return;
    var step = function (ts) {
      if (!sqCrewLive.length) { sqCrewRaf = 0; return; }
      if (ts - sqCrewTick > 32) {
        sqCrewTick = ts;
        var vw = window.innerWidth, vh = window.innerHeight, W = 54;
        for (var i = sqCrewLive.length - 1; i >= 0; i--) {
          var it = sqCrewLive[i];
          if (!it.el.classList.contains("on")) {
            if (it.started) sqCrewLive.splice(i, 1);
            continue;
          }
          if (!it.slot || !it.slot.isConnected) continue;
          var sr = it.slot.getBoundingClientRect();
          var tx = Math.max(4, Math.min(vw - W - 4, sr.left + sr.width / 2 - W / 2));
          var ty = sr.top - W - 6 - it.k * 30;
          if (ty < 4) ty = sr.bottom + 8 + it.k * 30;
          ty = Math.max(4, Math.min(vh - W - 4, ty));
          it.el.style.setProperty("--tx", tx + "px");
          it.el.style.setProperty("--ty", ty + "px");
        }
      }
      sqCrewRaf = requestAnimationFrame(step);
    };
    sqCrewRaf = requestAnimationFrame(step);
  }

  function sqCrewClear() {
    for (var i = 0; i < sqCrewTimers.length; i++) clearTimeout(sqCrewTimers[i]);
    sqCrewTimers = [];
    sqCrewLive.length = 0;
    if (sqCrewRaf) { cancelAnimationFrame(sqCrewRaf); sqCrewRaf = 0; }
    for (var j = 0; j < sqCrewPool.length; j++) {
      sqCrewPool[j].className = "sqFlyer";
      sqCrewPool[j].style.cssText = "";
    }
  }

  function sqCrewGet(i) {
    var crew = sqCrewBox();
    if (!crew) return null;
    if (!sqCrewPool[i]) {
      var el = document.createElement("div");
      el.className = "sqFlyer";
      el.innerHTML = '<span class="flBody">' + SQ_SVG + '</span><span class="flArrow"></span>';
      crew.appendChild(el);
      sqCrewPool[i] = el;
    }
    return sqCrewPool[i];
  }

  /* 按错格从左到右取前 3 个，各跳一只本体同款出去，落在错格正上方 */
  function sqCrewFly(idxs, tier) {
    if (!sqCrewBox() || RM || !idxs || !idxs.length) return;
    clearTimeout(sqCrewT);
    sqCrewClear();
    var box = document.getElementById("slots");
    if (!box) return;

    /* 判错后页面会自己往上滚一段；等它滚稳再量槽位，不然落点会偏、压到格子上 */
    var launch = function () {
      var anchor = document.querySelector(".sqBox");
      var ar = anchor ? anchor.getBoundingClientRect() : null;
      var vw = window.innerWidth, vh = window.innerHeight;
      var W = 54;
      var clampX = function (x) { return Math.max(4, Math.min(vw - W - 4, x)); };
      var clampY = function (y) { return Math.max(4, Math.min(vh - W - 4, y)); };
      var hx = ar ? clampX(ar.left + ar.width / 2 - W / 2) : vw / 2 - W / 2;
      var hy = ar ? clampY(ar.top + ar.height / 2 - W / 2) : 10;

      for (var k = 0; k < idxs.length && k < 3; k++) {
        var slot = box.children[idxs[k]];
        if (!slot) continue;
        var sr = slot.getBoundingClientRect();
        var tx = clampX(sr.left + sr.width / 2 - W / 2);
        /* 手机上一格才六十来像素宽，三只并排必挤；按序往上错开半个身位，谁都不会被挡 */
        var stepV = 30;
        var ty = sr.top - W - 6 - k * stepV;
        if (ty < 4) ty = sr.bottom + 8 + k * stepV;
        ty = clampY(ty);

        var el = sqCrewGet(k);
        if (!el) continue;
        sqCrewLive.push({ el: el, slot: slot, k: k });
        el.className = "sqFlyer";
        el.style.cssText = "";
        el.style.setProperty("--hx", hx + "px");
        el.style.setProperty("--hy", hy + "px");
        el.style.setProperty("--mx", ((hx + tx) / 2) + "px");
        el.style.setProperty("--my", ((hy + ty) / 2) + "px");
        el.style.setProperty("--tx", tx + "px");
        el.style.setProperty("--ty", ty + "px");
        el.style.transform = "translate(" + tx + "px," + ty + "px)";

        (function (node, order, life) {
          sqCrewTimers.push(setTimeout(function () {
            node.classList.add("on", "hop", "land");
            for (var q = 0; q < sqCrewLive.length; q++) if (sqCrewLive[q].el === node) sqCrewLive[q].started = true;
            if (tier >= 3 && order === 0) node.classList.add("poor");
            sqCrewTimers.push(setTimeout(function () { node.classList.add("bob"); }, 1080));
          }, 40 + order * 90));
          sqCrewTimers.push(setTimeout(function () {
            node.classList.remove("on");
          }, life));
        })(el, k, (tier >= 3 ? 2800 : 2400) + k * 90);
      }
      sqCrewTrack();
    };

    /* 判错那一下页面会自己滚一段，提示条也会插进来把格子往下顶；
       只盯滚动不够，直接盯第一格的真实位置，连续三帧不动才起飞 */
    var sign = function () {
      var f = box.children[0];
      var t = f ? Math.round(f.getBoundingClientRect().top) : -1;
      return t + "|" + Math.round(window.scrollY);
    };
    var lastSign = "", stable = 0, waited = 0;
    var settle = function () {
      var now = sign();
      if (now === lastSign) stable++; else { stable = 0; lastSign = now; }
      waited += 60;
      if (stable >= 2 || waited >= 1200) { launch(); return; }
      sqCrewT = setTimeout(settle, 60);
    };
    sqCrewT = setTimeout(settle, 120);
  }

  window.SQCREW = { fly: sqCrewFly, clear: sqCrewClear };
})();
