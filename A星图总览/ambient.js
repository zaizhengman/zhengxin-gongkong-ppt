/* 星图 / 第0关共用：流星 + 火种余烬 + 星点呼吸/星座连线 + 点击光爆
   不依赖任何库；pointer-events:none；尊重 prefers-reduced-motion。 */
(function(){
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (document.getElementById('ambient')) return;
  var cv = document.createElement('canvas');
  cv.id = 'ambient'; cv.setAttribute('aria-hidden', 'true');
  document.body.appendChild(cv);
  var ctx = cv.getContext('2d');
  if (!ctx) return;
  var W = 0, H = 0, DPR = 1, last = 0, visible = true;
  var stars = [], embers = [], meteors = [], bursts = [], nextMeteor = 0;
  var mouse = { x: -9999, y: -9999 };

  function rand(a, b){ return a + Math.random() * (b - a); }
  function resize(){
    DPR = Math.min(1.25, window.devicePixelRatio || 1);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    seed();
  }
  function seed(){
    var n = Math.max(22, Math.min(40, Math.round(W * H / 46000)));
    stars = [];
    for (var i = 0; i < n; i++) stars.push({
      x: Math.random() * W, y: Math.random() * H,
      r: rand(0.55, 1.7), a: rand(.18, .62), w: rand(.35, 1.5), p: rand(0, 6.28),
      g: Math.random() < .58
    });
    embers = [];
    var en = Math.max(14, Math.min(30, Math.round(W / 62)));
    for (var j = 0; j < en; j++) embers.push({
      x: Math.random() * W, y: rand(0, H + 80),
      r: rand(.7, 2.0), vy: rand(7, 20), vx: rand(-7, 7), a: rand(.16, .48), p: rand(0, 6.28)
    });
    if (!nextMeteor) nextMeteor = performance.now() + 250;
  }
  function spawnMeteor(force){
    var fromLeft = Math.random() < .62;
    var ang = rand(0.30, 0.62);              // 斜向下
    var sp = rand(680, 1050);
    var x = fromLeft ? rand(-.15 * W, .45 * W) : rand(.55 * W, 1.15 * W);
    var y = rand(-.05 * H, .45 * H);
    meteors.push({
      x: x, y: y,
      vx: (fromLeft ? 1 : -1) * sp * Math.cos(ang),
      vy: sp * Math.sin(ang),
      len: rand(240, 420), w: rand(1.6, 2.8), life: 1, decay: rand(0.95, 1.55),
      g: Math.random() < .82, big: !!force
    });
    if (meteors.length > 2) meteors.shift();
  }
  function burst(x, y, n){
    n = n || 16;
    for (var i = 0; i < n; i++){
      var a = rand(0, Math.PI * 2), sp = rand(40, 190);
      bursts.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 28, life: 1, decay: rand(1.2, 2.2), r: rand(.7, 2.0), g: Math.random() < .82 });
    }
    if (bursts.length > 160) bursts.splice(0, bursts.length - 160);
  }
  window.Ambient = { burst: burst, meteor: spawnMeteor };

  function tick(t){
    if (!visible || document.hidden || document.body.classList.contains('viewer-open') || document.body.classList.contains('prelude-open') || document.body.classList.contains('real-open')){ last = t; requestAnimationFrame(tick); return; }
    var dt = Math.min(.05, (t - last) / 1000 || 0); last = t;
    ctx.clearRect(0, 0, W, H);

    /* ---- 星点呼吸 + 星座连线 ---- */
    for (var i = 0; i < stars.length; i++){
      var s = stars[i];
      s.p += dt * s.w;
      var tw = .55 + .45 * Math.sin(s.p);
      var a = s.a * tw;
      ctx.beginPath();
      ctx.fillStyle = s.g ? 'rgba(255,214,150,' + a + ')' : 'rgba(140,200,255,' + a + ')';
      ctx.arc(s.x, s.y, s.r, 0, 6.2832); ctx.fill();
      if (s.r > 1.25){
        ctx.strokeStyle = s.g ? 'rgba(255,214,150,' + (a * .35) + ')' : 'rgba(140,200,255,' + (a * .35) + ')';
        ctx.lineWidth = .8;
        ctx.beginPath(); ctx.moveTo(s.x - s.r * 3.4, s.y); ctx.lineTo(s.x + s.r * 3.4, s.y);
        ctx.moveTo(s.x, s.y - s.r * 3.4); ctx.lineTo(s.x, s.y + s.r * 3.4); ctx.stroke();
      }
    }
    for (var a1 = 0; a1 < stars.length; a1++) for (var b1 = a1 + 1; b1 < stars.length; b1++){
      var p1 = stars[a1], p2 = stars[b1];
      var dx = p1.x - p2.x, dy = p1.y - p2.y, d2 = dx * dx + dy * dy;
      if (d2 < 132 * 132){
        var al = (1 - Math.sqrt(d2) / 132) * .11;
        ctx.beginPath(); ctx.strokeStyle = 'rgba(226,190,128,' + al + ')'; ctx.lineWidth = .65;
        ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
      }
    }

    /* ---- 火种余烬：从下往上缓缓飘 ---- */
    for (var e = 0; e < embers.length; e++){
      var em = embers[e];
      em.y -= em.vy * dt; em.x += (em.vx + Math.sin(t / 1400 + em.p) * 6) * dt;
      em.p += dt * 1.4;
      if (em.y < -12){ em.y = H + rand(0, 60); em.x = Math.random() * W; }
      if (em.x < -20) em.x = W + 20; if (em.x > W + 20) em.x = -20;
      var ea = em.a * (.65 + .35 * Math.sin(em.p));
      var grd = ctx.createRadialGradient(em.x, em.y, 0, em.x, em.y, em.r * 5);
      grd.addColorStop(0, 'rgba(255,206,130,' + ea + ')');
      grd.addColorStop(.42, 'rgba(255,164,70,' + (ea * .55) + ')');
      grd.addColorStop(1, 'rgba(255,140,40,0)');
      ctx.fillStyle = grd; ctx.beginPath(); ctx.arc(em.x, em.y, em.r * 5, 0, 6.2832); ctx.fill();
    }

    /* ---- 流星 / 彗星 ---- */
    if (t > nextMeteor){
      spawnMeteor(false);
      nextMeteor = t + rand(2300, 4200);
    }
    for (var m = meteors.length - 1; m >= 0; m--){
      var me = meteors[m];
      me.x += me.vx * dt; me.y += me.vy * dt; me.life -= dt * me.decay;
      if (me.life <= 0 || me.y > H + 100 || me.x < -140 || me.x > W + 140){ meteors.splice(m, 1); continue; }
      var ang = Math.atan2(me.vy, me.vx);
      var tx = me.x - Math.cos(ang) * me.len, ty = me.y - Math.sin(ang) * me.len;
      var glowW = me.w * (me.big ? 1.8 : 1) * 4.4;
      var gg = ctx.createLinearGradient(tx, ty, me.x, me.y);
      if (me.g){
        gg.addColorStop(0, 'rgba(255,190,90,0)');
        gg.addColorStop(.72, 'rgba(255,205,125,' + (me.life * .30) + ')');
        gg.addColorStop(1, 'rgba(255,240,205,' + (me.life * .55) + ')');
      } else {
        gg.addColorStop(0, 'rgba(120,195,255,0)');
        gg.addColorStop(.72, 'rgba(150,210,255,' + (me.life * .28) + ')');
        gg.addColorStop(1, 'rgba(235,248,255,' + (me.life * .52) + ')');
      }
      ctx.strokeStyle = gg; ctx.lineWidth = glowW; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(me.x, me.y); ctx.stroke();
      var mg = ctx.createLinearGradient(tx, ty, me.x, me.y);
      if (me.g){
        mg.addColorStop(0, 'rgba(255,200,110,0)');
        mg.addColorStop(.68, 'rgba(255,205,125,' + (me.life * .55) + ')');
        mg.addColorStop(.94, 'rgba(255,246,220,' + (me.life * .95) + ')');
        mg.addColorStop(1, 'rgba(255,255,245,' + me.life + ')');
      } else {
        mg.addColorStop(0, 'rgba(120,195,255,0)');
        mg.addColorStop(.68, 'rgba(150,210,255,' + (me.life * .48) + ')');
        mg.addColorStop(1, 'rgba(235,248,255,' + me.life + ')');
      }
      ctx.strokeStyle = mg; ctx.lineWidth = me.w * (me.big ? 1.5 : 1); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(me.x, me.y); ctx.stroke();
      ctx.fillStyle = me.g ? 'rgba(255,250,235,' + (me.life * .95) + ')' : 'rgba(240,250,255,' + (me.life * .95) + ')';
      ctx.beginPath(); ctx.arc(me.x, me.y, me.w * 1.4, 0, 6.2832); ctx.fill();
    }

    /* ---- 点击金色光爆 ---- */
    for (var b = bursts.length - 1; b >= 0; b--){
      var bu = bursts[b];
      bu.x += bu.vx * dt; bu.y += bu.vy * dt; bu.vy += 60 * dt; bu.life -= dt * bu.decay;
      if (bu.life <= 0){ bursts.splice(b, 1); continue; }
      ctx.beginPath();
      ctx.fillStyle = bu.g ? 'rgba(255,218,150,' + (bu.life * .8) + ')' : 'rgba(160,215,255,' + (bu.life * .75) + ')';
      ctx.arc(bu.x, bu.y, bu.r * bu.life, 0, 6.2832); ctx.fill();
    }

    requestAnimationFrame(tick);
  }
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', function(){ visible = !document.hidden; last = performance.now(); });
  if (window.matchMedia && window.matchMedia('(hover:hover)').matches){
    window.addEventListener('pointermove', function(e){ mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });
  }
  resize();
  requestAnimationFrame(tick);
})();
