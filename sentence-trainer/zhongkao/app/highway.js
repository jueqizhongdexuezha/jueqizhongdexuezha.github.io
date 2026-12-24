/* app/highway.js —— 20261224 批二①：补给站「往高中去」
   数据：window.SQ_CLAUSE_EXT / EXT2 / EXT3 / EXT4（clause_ext*.js 已并入 window.SENTENCES）
   口径：只做「先看一眼」的对照页，不新增分类、不动补给站 1796 与八类数字，也不进题池；
         例句全部取库内真实句子（含 cn / point），不编造课本原文。 */
(function () {
  'use strict';
  var host = document.getElementById('highwayBox');
  if (!host) return;

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function enOf(o) {
    var a = o.ans || [], out = [], i;
    for (i = 0; i < a.length; i++) out.push(a[i].w);
    var t = out.join(' ').replace(/\s+([,.?!;:])/g, '$1').replace(/\s+/g, ' ').trim();
    if (!/[.?!]$/.test(t)) t += (o.end || '.');
    return t.charAt(0).toUpperCase() + t.slice(1);
  }

  /* 数据源：window.SENTENCES 里已在库的真实句子（含 cn / point），只挑典型句，不编造 */
  var SENT = window.SENTENCES || [];

  var GROUPS = [
    {
      name: '定语从句', byKp: ['L4-4'], n: 4,
      tip: '高中一上来就考：who / which / that / whom / whose 挑一个，接在名词后面。'
    },
    {
      name: '主语从句', byKp: ['L4-6'], n: 3,
      tip: '从句整个跑到句首当主语，后面的动词按单数走。'
    },
    {
      name: '状语从句', byKp: ['L4-7', 'L4-8', 'L4-9', 'L4-10'], n: 4,
      tip: '让步 / 目的 / 结果 / 比较四路，高中作文里天天用。'
    }
  ];

  function row(o) {
    return { id: o.id, en: enOf(o), cn: o.cn || '', pt: o.point || o.pat || '', kp: String(o.kp || '') };
  }

  var data = [], gi, i;
  for (gi = 0; gi < GROUPS.length; gi++) {
    var g = GROUPS[gi], got = [], seen = {};
    if (g.byKp) {
      /* 每个语法点各取 1 句，保证四路都露脸 */
      for (var a = 0; a < g.byKp.length; a++) {
        var kp = g.byKp[a];
        for (i = 0; i < SENT.length; i++) {
          var o = SENT[i];
          if (!o || !o.id || seen[o.id]) continue;
          if (String(o.kp || '') !== kp) continue;
          seen[o.id] = 1; got.push(row(o)); break;
        }
      }
      /* 不足的再按前缀补（定语从句有 L4-4-1..5 这类细分子句） */
      for (i = 0; i < SENT.length && got.length < g.n; i++) {
        var o2 = SENT[i];
        if (!o2 || !o2.id || seen[o2.id]) continue;
        var hit = false;
        for (var b = 0; b < g.byKp.length; b++) {
          if (String(o2.kp || '').indexOf(g.byKp[b]) === 0) { hit = true; break; }
        }
        if (!hit) continue;
        seen[o2.id] = 1; got.push(row(o2));
      }
    }
    data.push({ name: g.name, tip: g.tip, rows: got });
  }

  function paint() {
    var h = ['<div class="hwBox">'];
    h.push('<div class="hwLead">这里只看一眼，不进题池，也不改补给站的数。看懂了就回去练句子。</div>');
    var total = 0;
    for (var a = 0; a < data.length; a++) {
      var d = data[a];
      total += d.rows.length;
      h.push('<div class="hwSec"><div class="hwT">' + esc(d.name) + '<i>' + d.rows.length + ' 句</i></div>');
      h.push('<div class="hwTip">' + esc(d.tip) + '</div>');
      for (var b = 0; b < d.rows.length; b++) {
        var r = d.rows[b];
        h.push('<div class="hwS"><div class="en">' + esc(r.en) + '</div>'
          + (r.cn ? '<div class="cn">' + esc(r.cn) + '</div>' : '')
          + (r.pt ? '<div class="pt">' + esc(r.pt) + '</div>' : '') + '</div>');
      }
      h.push('</div>');
    }
    h.push('</div>');
    host.innerHTML = h.join('');
    var num = $('numHighWay');
    if (num) num.textContent = String(total);
  }

  var btn = $('btnHighWay');
  if (btn) {
    btn.onclick = function () {
      var on = host.style.display !== 'none';
      host.style.display = on ? 'none' : 'block';
      btn.classList.toggle('open', !on);
      if (!on) paint();
      if (!on) host.scrollIntoView({ block: 'nearest' });
    };
  }
})();
