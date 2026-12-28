/* ============================================================
   星海手记 · Marginalia + 搜索暗号（闪烁 / 流星 / 爆炸）
   2026-12-23 · V6.1.032 彩蛋层 · 独立文件，不改 027 逻辑/布局
   ============================================================ */
(function () {
  'use strict';
  var PHI = 1.61803398875;
  var STORE_KEY = 'starsea_marginalia_seen_v1';
  var levels = ['ch0','ch1','ch2','ch3','ch4','ch5','ch6','ch7'];
  var pageTitles = ['日核','太阳系之外','φ 黄金线','学习者 → 从业者','留白','一个字节','暗号'];
  var TOTAL = pageTitles.length;
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  var current = 0, isOpen = false, lastFocus = null;
  var busy = false, guidesOn = false;
  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(s) { return String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }

  /* ---------------- seen levels ---------------- */
  function loadSeen() {
    try { var a = JSON.parse(localStorage.getItem(STORE_KEY) || '[]'); return Array.isArray(a) ? a.filter(function(x){return levels.indexOf(x) >= 0;}) : []; }
    catch (e) { return []; }
  }
  var seen = loadSeen();
  function saveSeen() { try { localStorage.setItem(STORE_KEY, JSON.stringify(seen)); } catch (e) {} }
  function markSeen(id) {
    if (!id || levels.indexOf(id) < 0 || seen.indexOf(id) >= 0) return;
    seen.push(id); saveSeen(); renderIdentity(); refreshStars();
    if (seen.length === levels.length) {
      try {
        var t = document.createElement('div'); t.className = 'hb-toast'; t.textContent = '八颗星都亮了 · 点右侧「✦ 星海手记」领你的从业者章';
        document.body.appendChild(t);
        requestAnimationFrame(function(){ t.classList.add('is-on'); });
        setTimeout(function(){ t.classList.remove('is-on'); setTimeout(function(){ t.remove(); }, 500); }, 3800);
      } catch (e) {}
    }
  }
  function isOwner() { return seen.length >= levels.length; }

  /* ---------------- handbook markup ---------------- */
  var sunArt = '<div class="hb-art-pane" data-art="0"><div class="hb-sun"><img src="assets/planets/sun.webp" alt="日核"><svg class="hb-sun-rings" viewBox="0 0 240 240" fill="none" aria-hidden="true" style="width:100%;height:100%"><g transform="rotate(-24 120 120)"><ellipse cx="120" cy="120" rx="104" ry="27" stroke="rgba(255,232,180,.72)" stroke-width="1.4"/><ellipse cx="120" cy="120" rx="90" ry="21" stroke="rgba(255,214,140,.42)" stroke-width="1"/><ellipse cx="120" cy="120" rx="116" ry="34" stroke="rgba(255,214,140,.28)" stroke-width=".8" stroke-dasharray="2 7"/></g></svg></div><div style="font-family:var(--mono,monospace);font-size:8.5px;letter-spacing:.22em;color:#b1935f;margin-top:26px">CORE 00 · 日核</div></div>';
  var outsideArt = '<div class="hb-art-pane" data-art="1" style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;width:100%;height:100%">' +
    '<svg viewBox="0 0 220 220" fill="none" style="width:100%;max-height:190px;overflow:visible" aria-hidden="true">' +
    '<defs><radialGradient id="hbBhG" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffb45b" stop-opacity=".42"/><stop offset=".55" stop-color="#ff8c3e" stop-opacity=".12"/><stop offset="1" stop-color="#ff8c3e" stop-opacity="0"/></radialGradient></defs>' +
    '<path d="M22 146 C56 78 130 68 168 142" stroke="rgba(232,197,131,.56)" stroke-width="1.1" stroke-dasharray="4 7" stroke-linecap="round"/>' +
    '<g font-family="Consolas,monospace" font-size="7" fill="#ffe5b4" text-anchor="middle">' +
      '<g><circle cx="24" cy="145" r="3.3" fill="#ffd996"/><text x="24" y="136">0</text></g>' +
      '<g><circle cx="42" cy="118" r="2.6" fill="#ffd996"/><text x="37" y="112">1</text></g>' +
      '<g><circle cx="64" cy="99" r="2.9" fill="#ffd996"/><text x="60" y="92">2</text></g>' +
      '<g><circle cx="90" cy="90" r="3.6" fill="#ffdf9f"/><text x="90" y="82">3</text></g>' +
      '<g><circle cx="120" cy="95" r="2.9" fill="#ffd996"/><text x="120" y="87">4</text></g>' +
      '<g><circle cx="146" cy="111" r="2.6" fill="#ffd996"/><text x="147" y="104">5</text></g>' +
      '<g><circle cx="164" cy="134" r="3.1" fill="#ffd996"/><text x="168" y="146">6</text></g>' +
      '<g><circle cx="176" cy="142" r="2.8" fill="#ffd996"/><text x="182" y="152">7</text></g>' +
    '</g>' +
    '<g transform="translate(186 48)"><circle r="34" fill="url(#hbBhG)"/><ellipse rx="25" ry="7.5" transform="rotate(-20)" stroke="rgba(255,204,138,.85)" stroke-width="2"/><circle r="10.4" fill="#020202" stroke="rgba(255,228,184,.55)" stroke-width="1"/><circle r="8.8" stroke="rgba(255,228,184,.28)" stroke-width=".7"/></g>' +
    '<text x="186" y="15" text-anchor="middle" font-family="Consolas,monospace" font-size="6.6" letter-spacing="1.6" fill="#e8c17c">THE OUTSIDE</text>' +
    '<text x="20" y="182" font-family="Consolas,monospace" font-size="7" letter-spacing="1.2" fill="#a78d63">8 STARS · 0–7 / 不编号</text>' +
    '</svg>' +
    '<button class="hb-outside" type="button" id="hbOutsideBtn" title="翻开现实终章"><span>✦ 不编号</span><b>THE OUTSIDE</b><span>太阳系之外</span></button>' +
    '</div>';
  var phiArt = '<div class="hb-art-pane" data-art="2" style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;width:100%">' +
    '<div class="hb-phi" style="height:184px;width:100%"><div class="hb-guide" style="left:38.2%"><span>38.2%</span></div><div class="hb-guide h2" style="left:61.8%"><span>61.8%</span></div><span class="hb-golden-dot" style="left:61.8%"></span><span class="hb-golden-dot" style="left:38.2%;opacity:.55"></span></div>' +
    '<div class="hb-phi-ratio">φ <em>1.6180339887…</em></div></div>';
  var idArt = '<div class="hb-art-pane" data-art="3" style="display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:12px;width:100%">' +
    '<div style="font-family:\'STSong\',\'SimSun\',serif;font-size:27px;line-height:1.75;color:#f5e4bf;letter-spacing:.12em">学习者<br><span style="font-size:14px;color:#c8a261;letter-spacing:.4em">──→</span><br><span style="color:#ffd99c">从业者</span></div>' +
    '<div class="hb-small" style="text-align:center;font-family:var(--mono,monospace);font-size:9px;letter-spacing:.16em;color:#a88d60;margin:0">0–7 关 · 51 册 · 1367 页</div></div>';
  var blankArt = '<div class="hb-art-pane" data-art="4" style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%"><div style="font-family:\'STSong\',\'SimSun\',serif;font-size:86px;line-height:1;color:rgba(232,197,131,.16);letter-spacing:.08em">留白</div><div style="font-family:var(--mono,monospace);font-size:8px;letter-spacing:.22em;color:#8f7a56;margin-top:20px">THE BLANK · 05</div></div>';
  var byteArt = '<div class="hb-art-pane" data-art="5"><div class="hb-byteart">' +
    '<div class="hb-byteart-k">1 BYTE = 8 BIT</div>' +
    '<div class="hb-byteart-hex">0x<span>FF</span></div>' +
    '<div class="hb-byteart-bin">1111 1111</div>' +
    '<div class="hb-byteart-leds" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>' +
    '<div class="hb-byteart-rule"></div>' +
    '<div class="hb-byteart-foot">ONE BYTE · 06</div>' +
  '</div></div>';
  var bitStars = [['水星',0],['金星',1],['地球',2],['火星',3],['木星',4],['土星',5],['天王星',6],['海王星',7]];
  var byteCells = bitStars.map(function(b,i){ return '<div class="hb-byte-cell" title="bit'+i+' · '+b[0]+' · 第 '+b[1]+' 关"><span class="hb-byte-idx">bit'+i+'</span><span class="hb-byte-val">1</span><span class="hb-byte-star">'+b[0]+'</span><span class="hb-byte-lv">'+b[1]+' 关</span></div>'; }).join('');
  var codeArt = '<div class="hb-art-pane" data-art="6" style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%"><svg viewBox="0 0 200 200" width="160" height="160" fill="none" aria-hidden="true"><circle cx="86" cy="86" r="42" stroke="rgba(232,197,131,.55)" stroke-width="1.6"/><path d="M116 116 L158 158" stroke="rgba(232,197,131,.55)" stroke-width="2" stroke-linecap="round"/><text x="86" y="95" text-anchor="middle" font-family="STSong,SimSun,serif" font-size="34" fill="#f1d396">?</text><circle cx="86" cy="86" r="52" stroke="rgba(232,197,131,.22)" stroke-width="1" stroke-dasharray="2 6"/><path d="M158 158 L176 176" stroke="rgba(255,225,170,.7)" stroke-width="5" stroke-linecap="round"/></svg><div style="font-family:var(--mono,monospace);font-size:8.5px;letter-spacing:.24em;color:#a88d60;margin-top:4px">SECRET COMMANDS · 07</div></div>';

  var html = '' +
    '<button class="hb-entry" id="hbEntry" type="button" aria-label="打开星海手记（彩蛋）" aria-haspopup="dialog"><span class="hb-entry-star">✦</span>星海手记</button>' +
    '<div class="hb-backdrop" id="hbBackdrop" aria-hidden="true"></div>' +
    '<aside class="hb-drawer" id="hbDrawer" role="dialog" aria-modal="true" aria-label="星海手记" aria-hidden="true">' +
      '<div class="hb-head">' +
        '<div><div class="hb-kicker">STARSEA · MARGINALIA</div><h2>星海手记</h2></div>' +
        '<div class="hb-sub">未刊页 · 7 则<br>给走到这里的人</div>' +
        '<button class="hb-close" id="hbClose" type="button" aria-label="关闭星海手记">×</button>' +
      '</div>' +
      '<div class="hb-body"><div class="hb-book">' +
        '<div class="hb-side"><div class="hb-folio" id="hbFolio">01 / 07</div><div class="hb-art" id="hbArt">' + sunArt + outsideArt + phiArt + idArt + blankArt + byteArt + codeArt + '</div><div class="hb-side-foot">正心工控 · 星海手记</div></div>' +
        '<div class="hb-read">' +
          '<div class="hb-page is-active" data-page="0"><div class="hb-eyebrow">01 · 日核 · THE STILL CORE</div><h3 class="hb-title">不动的底盘<small>CORE 00 · THE UNMOVING CORE</small></h3><p class="hb-lead"><b>星星会被吞走，日核不会。</b></p><blockquote class="hb-quote">它不参加漂流，<br>它负责让漂流有方向。</blockquote><p class="hb-small">世界再塌，日核不灭。<br>那是人对自我保持肯定的能力。</p><div class="hb-rule"></div><span class="hb-tag">日核不是 0 关 · 是出发之前</span><a class="hb-btn" href="../A序章-世界的真相/序章-世界的真相-网页版（V6.1.032）.html" id="hbPrefaceBtn">翻开序章 · 世界的真相 <span>↗</span></a></div>' +
          '<div class="hb-page" data-page="1"><div class="hb-eyebrow">02 · 边界 · THE OUTSIDE</div><h3 class="hb-title">太阳系之外<small>THE OUTSIDE · OUT OF THE SYSTEM</small></h3><blockquote class="hb-quote">它不属于太阳系，<br>也不是第 8 关。<br>它不是星图的句号，<br>而是现实的起点。</blockquote><p class="hb-small">边界之外，没有课，也没有答案；<br>只有你要去面对的现场。</p><div class="hb-stamp-row"><span class="hb-tag">8 颗星在轨道上 · 黑洞在边界外</span><span class="hb-tag">不编号 · 不计量</span></div><div class="hb-rule"></div><button class="hb-btn primary" id="hbOutsideBtn2" type="button">翻开现实 · 进入终章 <span>→</span></button></div>' +
          '<div class="hb-page" data-page="2"><div class="hb-eyebrow">03 · φ · GOLDEN SECTION</div><h3 class="hb-title">0.618 的秩序<small>φ = 1.6180339887…</small></h3><p class="hb-lead"><b>地球是太阳的 0.618；</b><br>黄金螺旋，也是 φ 展开的。</p><p class="hb-small">0.618 不是玄学，是比例感——<br>把问题放到对的位置上。</p><p class="hb-small" style="margin-top:8px"><b>星环赶路，也按 0.618 递归：</b><br>1 站 0.618s · 2 站 +0.309s · 3 站 +0.1545s…<br>越走越远，加时越来越少；起步慢，到站也慢。</p><div class="hb-rule"></div><span class="hb-tag">38.2% / 61.8% · 构图参考线</span><div><button class="hb-btn" id="hbGuideBtn" type="button">在星图上显示黄金线 <span class="hb-kbd">G</span></button></div></div>' +
          '<div class="hb-page" data-page="3"><div class="hb-eyebrow">04 · 身份 · LEARNER → PRACTITIONER</div><h3 class="hb-title">学习者 → 从业者<small>FROM LEARNER TO PRACTITIONER</small></h3><p class="hb-lead"><b>学习者记住答案；<br>从业者在现场找到问题。</b></p><p class="hb-small">把 0–7 八颗星都点亮，你不再需要被称作学习者。</p>' +
            '<div class="hb-idcard" id="hbIdCard"><div class="hb-idrow"><div class="hb-idbadge" id="hbIdBadge"><span><small>身份</small><span id="hbIdWord">学习者</span></span></div><div class="hb-idtext" id="hbIdText">已点亮 <b id="hbLitNum">0</b> / 8 颗星。<br>点过一颗，就亮一颗。</div></div>' +
            '<div class="hb-stats"><div><b>8</b><span>关成图</span></div><div><b>51</b><span>册</span></div><div><b>1367</b><span>页</span></div><div><b>554.5</b><span>课时</span></div></div>' +
            '<div class="hb-stars" id="hbStars">' + levels.map(function(id,i){ return '<span class="hb-star" data-id="'+id+'">'+i+'</span>'; }).join('') + '<span class="hb-stars-label" id="hbStarsLabel">0 / 8</span></div>' +
            '<div class="hb-stamp">正心工控 · 从业者</div></div>' +
            '<p class="hb-small" style="margin-top:10px">彩蛋：以八颗星都点亮为记（本机记录）。</p></div>' +
          '<div class="hb-page" data-page="4"><div class="hb-eyebrow">05 · 留白 · THE BLANK</div><h3 class="hb-title">留白<small>UNCHARTED · NOT YET WRITTEN</small></h3><div class="hb-blank"><p><small>第 6 关 · 现场案例</small>4 个案例，仍在规划中。</p><div class="hb-gap"></div><p><small>土星环 · 不算体量</small>环很亮，但不算体积；<br>能带走的，是球心。</p></div><p class="hb-small">留白不是缺失，是诚实；<br>未勘不是不写——是还在走。</p></div>' +
          '<div class="hb-page" data-page="5"><div class="hb-eyebrow">06 · 一个字节 · ONE BYTE</div><h3 class="hb-title">一个字节<small>ONE BYTE · EIGHT BITS</small></h3><p class="hb-lead"><b>PLC 里，1 byte = 8 bit。</b><br>8 个位、8 颗星、8 关，编号 0–7。</p>' +
            '<p class="hb-small">位号从 0 开始：bit0–bit7，对应水星 0 到海王星 7。</p>' +
            '<div class="hb-byte" role="group" aria-label="一个字节的 8 个位，bit0 到 bit7，对应水星 0 到海王星 7"><div class="hb-byte-grid">' + byteCells + '</div>' +
              '<div class="hb-byte-sum"><span class="hb-byte-bits">1111 1111</span><span class="hb-byte-eq">=</span><span class="hb-byte-hex">0xFF</span></div>' +
              '<div class="hb-byte-cap">八颗星全亮 · 八关全通</div></div>' +
            '<div class="hb-rule"></div>' +
            '<p class="hb-byte-note">光点亮到 0xFF 的那天，<br>从业者章就到手了。</p></div>' +
          '<div class="hb-page" data-page="6"><div class="hb-eyebrow">07 · 暗号 · SECRET COMMANDS</div><h3 class="hb-title">搜索框里的暗号<small>TYPE THE WORD · 不按回车</small></h3><p class="hb-small" style="margin-top:8px">在顶部搜索框输入完整词，立即生效，不会触发普通搜索：</p>' +
            '<div class="hb-codes"><button class="hb-code" type="button" data-fx="flicker"><b>闪烁</b><span>8 颗星 + 黑洞一起高频闪亮；日核稳住，只轻轻亮一下。</span><em>FLICKER</em></button><button class="hb-code" type="button" data-fx="meteor"><b>流星</b><span>成片流星从右上向左下划过，约 30 道。</span><em>METEOR</em></button><button class="hb-code" type="button" data-fx="boom"><b>爆炸</b><span>8 颗星球解体飞散，再复位；黑洞轻震，日核不动。</span><em>BOOM</em></button><button class="hb-code" type="button" data-fx="shine"><b style="font-size:16px;min-width:92px">8bit / 1byte</b><span>8 颗星球一起闪耀耀眼的光芒，为你闪耀 2 秒。</span><em>SHINE</em></button></div>' +
            '<p class="hb-small" style="margin-top:12px">输入完整词才触发；输入「爆炸图」照常搜索。<br>同一彩蛋有短暂冷却，可重复触发。</p></div>' +
        '</div>' +
      '</div></div>' +
      '<div class="hb-nav"><button class="hb-nav-btn" id="hbPrev" type="button" aria-label="上一页">←</button><div class="hb-dots" id="hbDots">' + pageTitles.map(function(t,i){ return '<button class="hb-dot" type="button" data-page="'+i+'" aria-label="'+esc(t)+'"></button>'; }).join('') + '</div><span class="hb-count" id="hbCount">01 / 07</span><button class="hb-nav-btn" id="hbNext" type="button" aria-label="下一页">→</button></div>' +
      '<div class="hb-footnote"><span class="hb-kbd">?</span> 打开手记 · <span class="hb-kbd">G</span> 黄金线 · <span class="hb-kbd">Esc</span> 关闭 · 彩蛋不影响搜索</div>' +
    '</aside>';

  function initUI() {
    if (document.getElementById('hbDrawer')) return;
    var wrap = document.createElement('div');
    wrap.id = 'hbRoot';
    wrap.innerHTML = html;
    document.body.appendChild(wrap);
    // guides (inside mapField for alignment)
    var mf = document.getElementById('mapField');
    if (mf && !document.getElementById('hbGuides')) {
      var gd = document.createElement('div');
      gd.id = 'hbGuides'; gd.className = 'hb-guides'; gd.setAttribute('aria-hidden','true');
      gd.innerHTML = '<div class="gv" style="left:38.2%"><span>38.2%</span></div><div class="gv" style="left:61.8%"><span>61.8%</span></div><div class="gh" style="top:38.2%"></div><div class="gh" style="top:61.8%"></div><div class="gphi">φ</div>';
      mf.appendChild(gd);
    }
    bindUI();
    refreshStars();
  }

  /* ---------------- page state & navigation ---------------- */
  function renderIdentity() {
    var owner = isOwner(), n = seen.length;
    var badge = document.getElementById('hbIdBadge'), word = document.getElementById('hbIdWord');
    var text = document.getElementById('hbIdText'), num = document.getElementById('hbLitNum');
    var card = document.getElementById('hbIdCard'), tab = document.getElementById('hbEntry');
    if (num) num.textContent = String(n);
    if (word) word.textContent = owner ? '从业者' : '学习者';
    if (badge) badge.classList.toggle('is-owner', owner);
    if (card) card.classList.toggle('is-owner', owner);
    if (tab) tab.classList.toggle('is-owner', owner);
    if (text) {
      if (owner) text.innerHTML = '<b>你已点亮 8 / 8 颗星。</b><br>学习者记住答案；从业者在现场找到问题。';
      else text.innerHTML = '已点亮 <b>' + n + '</b> / 8 颗星。<br>再点亮 ' + (8 - n) + ' 颗，就盖「从业者」章。';
    }
  }
  function refreshStars() {
    $$('#hbStars .hb-star').forEach(function(s){ s.classList.toggle('is-lit', seen.indexOf(s.getAttribute('data-id')) >= 0); });
    var l = document.getElementById('hbStarsLabel'); if (l) l.textContent = seen.length + ' / 8';
    renderIdentity();
  }
  function go(i) {
    current = Math.max(0, Math.min(TOTAL - 1, i));
    $$('.hb-page').forEach(function(p){ p.classList.toggle('is-active', +p.getAttribute('data-page') === current); });
    $$('.hb-dot').forEach(function(d){ d.classList.toggle('is-active', +d.getAttribute('data-page') === current); });
    $$('.hb-art-pane').forEach(function(a){ a.style.display = (+a.getAttribute('data-art') === current) ? '' : 'none'; });
    var art = $('.hb-art-pane[data-art="'+current+'"]'); if (art) art.style.display = 'flex';
    var folio = document.getElementById('hbFolio'); if (folio) folio.textContent = pad2(current+1) + ' / ' + pad2(TOTAL);
    var cnt = document.getElementById('hbCount'); if (cnt) cnt.textContent = pad2(current+1) + ' / ' + pad2(TOTAL);
    var prev = document.getElementById('hbPrev'), next = document.getElementById('hbNext');
    if (prev) prev.disabled = current === 0; if (next) next.disabled = current === TOTAL - 1;
    var read = $('.hb-read'); if (read) read.scrollTop = 0;
    if (current === 3) refreshStars();
  }
  function open(i) {
    lastFocus = document.activeElement;
    isOpen = true;
    var d = document.getElementById('hbDrawer'), b = document.getElementById('hbBackdrop');
    if (!d) return; d.classList.add('is-open'); d.setAttribute('aria-hidden','false'); b.classList.add('is-open');
    go(i || 0);
    setTimeout(function(){ var c = document.getElementById('hbClose'); if (c) c.focus(); }, 120);
  }
  function close() {
    if (!isOpen) return;
    isOpen = false;
    var d = document.getElementById('hbDrawer'), b = document.getElementById('hbBackdrop');
    d.classList.remove('is-open'); d.setAttribute('aria-hidden','true'); b.classList.remove('is-open');
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch (e) {} }
  }
  function bindUI() {
    var entry = document.getElementById('hbEntry'); if (entry) entry.addEventListener('click', function(){ open(0); });
    var closeBtn = document.getElementById('hbClose'); if (closeBtn) closeBtn.addEventListener('click', close);
    var backdrop = document.getElementById('hbBackdrop'); if (backdrop) backdrop.addEventListener('click', close);
    var prev = document.getElementById('hbPrev'), next = document.getElementById('hbNext');
    if (prev) prev.addEventListener('click', function(){ go(current-1); });
    if (next) next.addEventListener('click', function(){ go(current+1); });
    $$('.hb-dot').forEach(function(d){ d.addEventListener('click', function(){ go(+d.getAttribute('data-page')); }); });
    var gb = document.getElementById('hbGuideBtn'); if (gb) gb.addEventListener('click', function(){ close(); toggleGuides(true); });
    $$('#hbOutsideBtn, #hbOutsideBtn2').forEach(function(b){ b.addEventListener('click', function(){ close(); setTimeout(function(){ var bh = document.querySelector('.black-hole'); if (bh) bh.click(); }, 280); }); });
    $$('.hb-code').forEach(function(b){ b.addEventListener('click', function(){ var fx = b.getAttribute('data-fx'); close(); setTimeout(function(){ runFx(fx); }, 220); }); });
    // track star visits (planet/card click)
    document.addEventListener('click', function(e){
      var t = e.target;
      var n = t && t.closest ? t.closest('.node') : null;
      if (n) { var id = n.getAttribute('data-id'); if (id) markSeen(id); }
    }, true);
    // open ? / close Esc / guide G / page arrows — capture before old page shortcuts
    document.addEventListener('keydown', function(e){
      if (e.isComposing || e.keyCode === 229) return;
      var t = e.target;
      var editable = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
      if (isOpen) {
        if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); return; }
        if (e.key === 'ArrowLeft') { e.preventDefault(); e.stopImmediatePropagation(); go(current-1); return; }
        if (e.key === 'ArrowRight') { e.preventDefault(); e.stopImmediatePropagation(); go(current+1); return; }
        if (e.key === 'Tab') {
          var f = $$('#hbDrawer button, #hbDrawer a[href]').filter(function(el){ return el.offsetParent !== null && !el.disabled; });
          if (f.length) { var first = f[0], last = f[f.length-1]; if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); } }
          e.stopImmediatePropagation(); return;
        }
        if (e.key === '?' || e.key === '/') { e.preventDefault(); e.stopImmediatePropagation(); return; }
        e.stopImmediatePropagation(); return;
      }
      if (editable) return;
      if (e.key === '?') { e.preventDefault(); e.stopImmediatePropagation(); open(0); return; }
      if (e.key === 'g' || e.key === 'G') { if
        (e.ctrlKey || e.metaKey || e.altKey) return; e.preventDefault(); e.stopImmediatePropagation(); toggleGuides(); return; }
    }, true);
  }
  function toggleGuides(force) {
    guidesOn = (force === true) ? true : (force === false ? false : !guidesOn);
    var g = document.getElementById('hbGuides'); if (g) g.classList.toggle('is-on', guidesOn);
    var btn = document.getElementById('hbGuideBtn'); if (btn) btn.innerHTML = (guidesOn ? '隐藏黄金线' : '在星图上显示黄金线') + ' <span class="hb-kbd">G</span>';
  }

  /* ---------------- effects ---------------- */
  function rand(a,b){ return a + Math.random()*(b-a); }
  function after(ms, fn){ return window.setTimeout(fn, reduceMotion ? Math.min(ms, 400) : ms); }

  function playFlicker() {
    var mf = document.getElementById('mapField'), bh = document.querySelector('.black-hole');
    if (!mf) return;
    mf.classList.add('hb-flicker'); if (bh) bh.classList.add('hb-flicker');
    $$('.node .pin-planet').forEach(function(el,i){ el.style.animationDelay = (i*0.043).toFixed(3)+'s'; });
    $$('.node .orbit-warp').forEach(function(el,i){ el.style.animationDelay = (i*0.036).toFixed(3)+'s'; });
    after(1620, function(){
      mf.classList.remove('hb-flicker'); if (bh) bh.classList.remove('hb-flicker');
      $$('.node .pin-planet,.node .orbit-warp').forEach(function(el){ el.style.animationDelay = ''; });
    });
  }

  function playMeteors() {
    var mf = document.getElementById('mapField'); if (!mf) return;
    var old = document.getElementById('hbFxLayer'); if (old) old.remove();
    var layer = document.createElement('div'); layer.id = 'hbFxLayer'; layer.className = 'hb-fx-layer';
    mf.appendChild(layer);
    var W = mf.clientWidth, H = mf.clientHeight, count = reduceMotion ? 6 : 36;
    for (var i=0; i<count; i++) {
      (function(i){
        var m = document.createElement('i'); m.className = 'hb-meteor';
        var L = rand(70, 210), sz = rand(1.0, 2.3);
        var x0 = rand(W*0.25, W+140), y0 = rand(-80, H*0.36);
        var dx = -rand(320, 780), dy = rand(130, 360);
        var angle = Math.atan2(dy, dx) * 180 / Math.PI;
        m.style.width = L.toFixed(0)+'px'; m.style.height = sz.toFixed(1)+'px';
        m.style.opacity = '0';
        m.style.transform = 'translate('+x0.toFixed(1)+'px,'+y0.toFixed(1)+'px) rotate('+angle.toFixed(1)+'deg)';
        layer.appendChild(m);
        var delay = reduceMotion ? 0 : rand(0, 820);
        var dur = rand(620, 1100);
        var startX = x0 + L*Math.cos(angle*Math.PI/180), startY = y0 + L*Math.sin(angle*Math.PI/180);
        try {
          var a = m.animate([
            {transform:'translate('+x0.toFixed(1)+'px,'+y0.toFixed(1)+'px) rotate('+angle.toFixed(1)+'deg)', opacity:0},
            {offset:.12, opacity:1},
            {offset:.78, opacity:.9},
            {transform:'translate('+startX.toFixed(1)+'px,'+startY.toFixed(1)+'px) rotate('+angle.toFixed(1)+'deg)', opacity:0}
          ], {duration: dur, delay: delay, easing:'cubic-bezier(.22,.55,.5,1)', fill:'both'});
          a.onfinish = function(){ m.remove(); };
        } catch (err) {}
      })(i);
    }
    setTimeout(function(){ layer.remove(); }, 3200);
  }

  function playBoom() {
    var mf = document.getElementById('mapField'); if (!mf) return;
    var layer = document.createElement('div'); layer.id = 'hbBoomLayer'; layer.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;z-index:180;pointer-events:none;overflow:hidden';
    document.body.appendChild(layer);
    var nodes = $$('.node').filter(function(n){ return n.querySelector('.pin-planet'); });
    if (reduceMotion) {
      // 简化：一轮柔光 + 闪白
      nodes.forEach(function(n){ n.classList.add('hb-reassemble'); });
      mf.classList.add('hb-flicker');
      after(420, function(){ nodes.forEach(function(n){ n.classList.remove('hb-reassemble'); }); mf.classList.remove('hb-flicker'); layer.remove(); });
      return;
    }
    nodes.forEach(function(n, idx){
      var img = n.querySelector('.pin-planet'); if (!img) return;
      var r = img.getBoundingClientRect();
      if (!r.width) return;
      var cx = r.left + r.width/2, cy = r.top + r.height/2;
      var nfrags = 9 + Math.floor(Math.random()*3);
      // flash core
      var fl = document.createElement('div'); fl.className='hb-boom-flash';
      fl.style.cssText += ';left:'+(cx-30)+'px;top:'+(cy-30)+'px;width:60px;height:60px;opacity:.9';
      layer.appendChild(fl);
      try { fl.animate([{transform:'scale(.3)',opacity:.85},{transform:'scale(2.6)',opacity:0}],{duration:520,delay:idx*25,easing:'cubic-bezier(.2,.7,.3,1)',fill:'forwards'}); } catch(e){}
      for (var k=0; k<nfrags; k++) {
        var im = document.createElement('img'); im.className='hb-frag';
        im.src = img.currentSrc || img.src;
        var a1 = (k/nfrags)*Math.PI*2 + rand(-.18,.18), a2 = a1 + (Math.PI*2/nfrags) + rand(-.08,.08);
        var R = 62 + rand(-8,8);
        var p1x = 50 + R*Math.cos(a1), p1y = 50 + R*Math.sin(a1), p2x = 50 + R*Math.cos(a2), p2y = 50 + R*Math.sin(a2);
        im.style.cssText = 'left:'+r.left+'px;top:'+r.top+'px;width:'+r.width+'px;height:'+r.height+'px;clip-path:polygon(50% 50%,'+p1x.toFixed(1)+'% '+p1y.toFixed(1)+'%,'+p2x.toFixed(1)+'% '+p2y.toFixed(1)+'%)';
        var ang = rand(0, Math.PI*2), dist = rand(55, 145);
        var dx = Math.cos(ang)*dist, dy = Math.sin(ang)*dist - rand(5,25);
        var rot = rand(-420, 420);
        layer.appendChild(im);
        try {
          im.animate([
            {transform:'translate(0,0) rotate(0deg) scale(1)', opacity:1},
            {transform:'translate('+(dx*.55).toFixed(1)+'px,'+(dy*.55).toFixed(1)+'px) rotate('+(rot*.55).toFixed(0)+'deg) scale(.86)', opacity:.95, offset:.5},
            {transform:'translate('+dx.toFixed(1)+'px,'+dy.toFixed(1)+'px) rotate('+rot.toFixed(0)+'deg) scale(.52)', opacity:0}
          ], {duration: rand(760, 1080), delay: rand(0,120)+idx*22, easing:'cubic-bezier(.17,.67,.25,1)', fill:'both'});
        } catch (e) {}
      }
      after(80 + idx*22, function(){ n.classList.add('hb-exploding'); });
    });
    // black hole light shake
    var bh = document.querySelector('.black-hole');
    if (bh) {
      try { bh.animate([
        {transform:'translate(0,0) rotate(0deg)'},
        {transform:'translate(2px,-2px) rotate(-1.2deg)', offset:.25},
        {transform:'translate(-2px,1px) rotate(1.1deg)', offset:.5},
        {transform:'translate(1px,1px) rotate(-.5deg)', offset:.75},
        {transform:'translate(0,0) rotate(0deg)'}
      ], {duration: 460, delay: 160, easing:'ease-in-out'}); } catch(e){}
    }
    after(1020, function(){
      layer.querySelectorAll('.hb-frag,.hb-boom-flash').forEach(function(x){ x.remove(); });
      nodes.forEach(function(n, idx){
        n.classList.remove('hb-exploding');
        n.classList.add('hb-reassemble');
        setTimeout(function(){ n.classList.remove('hb-reassemble'); }, 700);
      });
    });
    after(1900, function(){ layer.remove(); });
  }

  /* 2026-12-25 · 8bit / 1byte：8 颗星球一起闪耀耀眼的光芒，持续 2 秒 */
  function playShine() {
    var mf = document.getElementById('mapField'); if (!mf) return;
    var old = document.getElementById('hbShineLayer'); if (old) old.remove();
    mf.classList.add('hb-shining');
    var mr = mf.getBoundingClientRect();
    var layer = document.createElement('div'); layer.id = 'hbShineLayer'; layer.className = 'hb-shine-layer';
    var nodes = $$('.node').filter(function(n){ return n.querySelector('.pin-planet'); });
    nodes.forEach(function(n, i){
      var img = n.querySelector('.pin-planet'); var r = img.getBoundingClientRect(); if (!r.width) return;
      var x = r.left + r.width/2 - mr.left, y = r.top + r.height/2 - mr.top;
      var d = (i * 55) + 'ms';
      var halo = document.createElement('i'); halo.className = 'hb-shine-halo';
      halo.style.cssText = 'left:' + x.toFixed(1) + 'px;top:' + y.toFixed(1) + 'px;--d:' + d;
      layer.appendChild(halo);
      [0, 90, 45, 135].forEach(function(a, k){
        var sp = document.createElement('i'); sp.className = 'hb-shine-spike';
        sp.style.cssText = 'left:' + x.toFixed(1) + 'px;top:' + y.toFixed(1) + 'px;--a:' + a + 'deg;--d:' + (i * 55 + k * 45) + 'ms;--len:' + (k < 2 ? 250 : 180) + 'px';
        layer.appendChild(sp);
      });
    });
    mf.appendChild(layer);
    after(2000, function(){ mf.classList.remove('hb-shining'); layer.remove(); });
  }

  var lastFx = 0;
  function runFx(name) {
    var now = Date.now();
    if (busy || now - lastFx < 1300) return false;
    busy = true;
    if (name === 'flicker') { playFlicker(); }
    else if (name === 'meteor') { playMeteors(); }
    else if (name === 'boom') { playBoom(); }
    else if (name === 'shine') { playShine(); }
    else { busy = false; return false; }
    lastFx = now;
    var cool = name === 'flicker' ? 1750 : (name === 'meteor' ? 3000 : (name === 'shine' ? 2200 : 2000));
    setTimeout(function(){ busy = false; }, cool);
    return true;
  }

  /* ---------------- search box secret commands ---------------- */
  var WORDS = { '闪烁': 'flicker', '流星': 'meteor', '爆炸': 'boom', '8bit': 'shine', '1byte': 'shine' };
  function fxForWord(word){ var w = String(word == null ? '' : word).trim(); return WORDS[w] || WORDS[w.toLowerCase()]; }
  function hideSearchPanel() {
    var panel = document.getElementById('ksPanel');
    if (panel) panel.hidden = true;
    var wrap = document.getElementById('ksSearch');
    if (wrap) wrap.classList.remove('is-open');
    var clearBtn = document.getElementById('ksClear'); if (clearBtn) clearBtn.hidden = true;
    var input = document.getElementById('ksInput'); if (input) input.setAttribute('aria-expanded','false');
  }
  function resetSearchState(input) {
    // 老搜索的 state 在闭包里；发一个原生 Esc（value 空）让它自己 closePanel + blur，避免状态卡住
    try {
      input.dispatchEvent(new KeyboardEvent('keydown', {key:'Escape', code:'Escape', keyCode:27, which:27, bubbles:true, cancelable:true}));
    } catch (e) {}
  }
  function triggerWord(word, input) {
    var fx = fxForWord(word); if (!fx) return false;
    if (busy) return true;
    hideSearchPanel();
    try { input.value = ''; input.setAttribute('aria-expanded','false'); } catch (e) {}
    resetSearchState(input);
    var ok = runFx(fx);
    if (!ok) { hideSearchPanel(); }
    return true;
  }
  function bindSearch() {
    var input = document.getElementById('ksInput'); if (!input || input.__hbBound) return;
    input.__hbBound = true;
    input.addEventListener('input', function (e) {
      if (e.isComposing) return;
      var v = (input.value || '').trim();
      if (fxForWord(v)) {
        e.stopImmediatePropagation(); e.preventDefault();
        triggerWord(v, input);
      }
    }, true);
    input.addEventListener('compositionend', function () {
      setTimeout(function () { var v = (input.value || '').trim(); if (fxForWord(v) && !busy) triggerWord(v, input); }, 30);
    }, true);
    // Enter 也不让搜索接管（万一触发前按了回车）
    input.addEventListener('keydown', function (e) {
      if (e.isComposing || e.keyCode === 229) return;
      var v = (input.value || '').trim();
      if (fxForWord(v) && (e.key === 'Enter' || e.keyCode === 13)) { e.preventDefault(); e.stopImmediatePropagation(); triggerWord(v, input); }
    }, true);
  }

  function start() {
    initUI();
    bindSearch();
    window.__hb = {
      open: open, close: close, go: go, fx: runFx, seen: function(){ return seen.slice(); },
      guides: function(v){ toggleGuides(v); return guidesOn; },
      dbg: function(){ return {busy: busy, lastFx: lastFx, now: Date.now()}; },
      get page(){ return current; }
    };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  window.addEventListener('load', function(){ bindSearch(); });
})();
