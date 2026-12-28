/* V5 · C 版骨架上继续加：
   - 悬停：二级封面绕星球 / 底栏预览
   - 点击星球：卫星依次落位到底栏卡槽；底栏锁定
   - 点击二级标题：原位展开铺满全屏（二级详情 + 本关总览 + 全部卡册入口）
   - 8 动效：①流体高亮 ②卡片追光 ③错落浮现 ④原位展开 ⑤磁吸按钮 ⑥一键总览 ⑦透视轮播 ⑧玻璃停靠栏 */
(function(){
  var bhTarget = 0.0, bhNow = 0.0, bhHover = false, bhNear = false, transitioning = false, disperseTarget = 0, disperseNow = 0, ptrX = 0, ptrY = 0, ptrNX = 0, ptrNY = 0, dragging = false, dragX = 0, dragY = 0;
  /* 全屏宇宙：Carina 4K 真图纹理 + 程序化星点/引力透镜/随动散开。整页固定画布，无边界。 */
  function initCosmos(){
    var canvas = document.getElementById('cosmos');
    if(!canvas){
      canvas = document.createElement('canvas'); canvas.id = 'cosmos'; canvas.setAttribute('aria-hidden','true');
      document.body.insertBefore(canvas, document.body.firstChild);
      var veil = document.createElement('div'); veil.className='cosmos-veil'; veil.setAttribute('aria-hidden','true');
      document.body.insertBefore(veil, canvas.nextSibling);
    }
    var gl = null;
    try { gl = canvas.getContext('webgl', {alpha:false, antialias:false, depth:false, stencil:false, powerPreference:'high-performance'}) || canvas.getContext('experimental-webgl'); } catch(e){}
    if(!gl){ document.body.classList.add('no-webgl'); return; }
    var vsSrc = 'attribute vec2 a; void main(){ gl_Position = vec4(a,0.0,1.0); }';
    var fsSrc = [
      'precision highp float;',
      'uniform vec2 uRes; uniform float uTime; uniform float uGain; uniform float uWarm; uniform float uCool; uniform float uStar; uniform float uDust; uniform vec2 uBH; uniform float uBHStrength; uniform sampler2D uNeb; uniform float uDisperse; uniform vec2 uPointer;',
      'float hash(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }',
      'float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); float a=hash(i), b=hash(i+vec2(1.0,0.0)), c=hash(i+vec2(0.0,1.0)), d=hash(i+vec2(1.0,1.0)); return mix(mix(a,b,f.x),mix(c,d,f.x),f.y); }',
      'float fbm(vec2 p){ float v=0.0, a=0.5; mat2 m=mat2(1.62,1.2,-1.2,1.62); for(int i=0;i<5;i++){ v += a*noise(p); p=m*p; a*=0.5; } return v; }',
      'void main(){',
      '  vec2 uv = (gl_FragCoord.xy/uRes.xy - 0.5) * vec2(uRes.x/uRes.y, 1.0);',
      '  // 黑洞引力透镜 + 旋吸：采样坐标被向内拉、并绕黑洞旋转',
      '  vec2 bd = uv - uBH;',
      '  float br = length(bd);',
      '  float infl = smoothstep(0.58, 0.0, br);',
      '  float bang = uBHStrength * 1.45 * infl * infl;',
      '  float bca = cos(bang), bsa = sin(bang);',
      '  vec2 bw = vec2(bd.x*bca - bd.y*bsa, bd.x*bsa + bd.y*bca);',
      '  bw *= 1.0 - 0.40 * uBHStrength * infl;',
      '  vec2 suv = uBH + bw;',
      '  float t = uTime;',
      '  vec3 col = vec3(0.004,0.005,0.010);',
      '  // 星场：3 层不同密度，慢闪烁',
      '  vec3 st = vec3(0.0);',
      '  for(int i=0;i<3;i++){',
      '    float sc = 86.0 + float(i)*64.0;',
      '    vec2 g = suv*sc; vec2 id = floor(g); vec2 f = fract(g)-0.5;',
      '    float h = hash(id + float(i)*37.0);',
      '    float sel = step(0.78, h);',
      '    vec2 o = (vec2(hash(id+vec2(1.0,2.0)), hash(id+vec2(5.0,7.0)))-0.5)*0.6;',
      '    float d = length(f-o);',
      '    float tw = 0.58 + 0.42*sin(t*(0.5+h*1.7) + h*31.0);',
      '    float s = smoothstep(0.075, 0.0, d) * tw * sel;',
      '    st += s * mix(vec3(0.72,0.84,1.0), vec3(1.0,0.86,0.63), hash(id+vec2(9.0,3.0)));',
      '  }',
      '  col += st * 1.05 * uStar;',
      '  // Carina 真图：覆盖映射 + 慢速漂移/缩放；由引力透镜坐标 suv 扭曲',
      '  // 等比 cover 映射：按屏幕宽高比裁切，不拉伸；宽屏不会把左缘像素拉成横条',
      '  float imgAsp = 1.7778; float scrAsp = uRes.x/uRes.y; float covS = max(1.0, scrAsp/imgAsp);',
      '  vec2 tuv = vec2(0.5 + suv.x/(imgAsp*covS), 0.5 + suv.y/covS);',
      '  tuv = 0.5 + (tuv-0.5)*0.93 + vec2(sin(t*0.04)*0.008, cos(t*0.03)*0.006);',
      '  // 随动 + 散开：黑洞吸力/拖拽时，星云被拉开、旋散并碎裂成流',
      '  vec2 bhT = vec2(0.5 + uBH.x/(imgAsp*covS), 0.5 + uBH.y/covS);',
      '  vec2 dtv = tuv - bhT; float drv = max(length(dtv), 0.0001); vec2 ddir = dtv / drv;',
      '  tuv += uPointer * 0.012;',
      '  tuv += ddir * uDisperse * (0.010 + 0.055 * smoothstep(0.55, 0.04, drv));',
      '  float dsw = uDisperse * 0.28 * smoothstep(0.62, 0.0, drv);',
      '  float dc = cos(dsw), ds = sin(dsw); vec2 dq = tuv - bhT;',
      '  tuv = bhT + vec2(dq.x*dc - dq.y*ds, dq.x*ds + dq.y*dc);',
      '  vec3 photo = texture2D(uNeb, clamp(tuv, 0.003, 0.997)).rgb;',
      '  if(uDisperse > 0.01){',
      '    vec3 acc = photo;',
      '    for(int i=1;i<=3;i++){',
      '      float fi = float(i);',
      '      vec2 off = ddir * uDisperse * 0.016 * fi + vec2(sin(fi*2.3 + t*0.5), cos(fi*1.9 + t*0.4)) * uDisperse * 0.006;',
      '      acc += texture2D(uNeb, clamp(tuv + off, 0.003, 0.997)).rgb;',
      '    }',
      '    photo = acc / 4.0;',
      '  }',
      '  float shred = smoothstep(0.32, 0.82, noise(tuv*9.0 + vec2(t*0.28, -t*0.2)));',
      '  photo *= mix(1.0, 0.50 + 0.55*shred, smoothstep(0.0, 0.85, uDisperse));',
      '  // V17 暗压色调：Carina 保留，但降曝光/降饱和/加深对比，让星球、卡牌、文字成为主角',
      '  vec3 graded = photo * vec3(1.02,0.96,0.86);',
      '  graded = mix(vec3(dot(graded, vec3(0.299,0.587,0.114))), graded, 0.80);',
      '  graded = pow(max(graded, 0.0), vec3(1.16));',
      '  col = graded * (0.44 + 0.10*uGain);',
      '  col += st * 0.55 * uStar;',
      '  col += vec3(0.25,0.12,0.04)*pow(smoothstep(0.25,0.95,photo.r),2.0)*0.45*uGain;',
      '  // 概念黑洞本体：NASA 艺术概念图（深影 + 橙金吸积盘 + 蓝白喷流）；背景只在其附近被引力透镜扭曲',
      '  float v = smoothstep(0.32,1.30,length(uv));',
      '  col *= 1.0 - v*0.58;',
      '  col = pow(col, vec3(0.94));',
      '  gl_FragColor = vec4(col,1.0);',
      '}'
    ].join('\n');
    function sh(type, src){ var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if(!gl.getShaderParameter(s, gl.COMPILE_STATUS)){ console.warn(gl.getShaderInfoLog(s)); return null; } return s; }
    var vs = sh(gl.VERTEX_SHADER, vsSrc), fs = sh(gl.FRAGMENT_SHADER, fsSrc);
    if(!vs || !fs){ document.body.classList.add('no-webgl'); return; }
    var prog = gl.createProgram(); gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
    if(!gl.getProgramParameter(prog, gl.LINK_STATUS)){ console.warn(gl.getProgramInfoLog(prog)); document.body.classList.add('no-webgl'); return; }
    gl.useProgram(prog);
    var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
    var a = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    var uRes = gl.getUniformLocation(prog, 'uRes'), uTime = gl.getUniformLocation(prog, 'uTime');
    var uGain = gl.getUniformLocation(prog, 'uGain'), uWarm = gl.getUniformLocation(prog, 'uWarm'), uCool = gl.getUniformLocation(prog, 'uCool'), uStar = gl.getUniformLocation(prog, 'uStar'), uDust = gl.getUniformLocation(prog, 'uDust');
    var uBH = gl.getUniformLocation(prog, 'uBH'), uBHStrength = gl.getUniformLocation(prog, 'uBHStrength');
    var uDisperse = gl.getUniformLocation(prog, 'uDisperse'), uPointer = gl.getUniformLocation(prog, 'uPointer');
    var uNeb = gl.getUniformLocation(prog, 'uNeb');
    var tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([8,7,5,255]));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform1i(uNeb, 0);
    if(window.__CARINA__){
      var bgImg = new Image();
      bgImg.onload = function(){
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bgImg);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.uniform1i(uNeb, 0);
        /* geo008: texture arrived after the one static draw -> redraw once with nebula */
        try { frame(performance.now()); } catch(e) {}
      };
      bgImg.src = window.__CARINA__;
    }
    var SKY = {
      a: {label:'A 微亮', note:'比 V9 亮约 16% · 推荐', gain:1.16, warm:1.02, cool:1.00, star:1.02, dust:1.00, veil:.88},
      b: {label:'B 柔亮', note:'亮约 30% · 更透', gain:1.30, warm:1.02, cool:1.00, star:1.08, dust:.95, veil:.76},
      c: {label:'C 暖金', note:'琥珀更多 · 蓝更少', gain:1.16, warm:1.26, cool:.82, star:1.02, dust:1.00, veil:.88},
      d: {label:'D 冷蓝', note:'深空蓝更多 · 更冷', gain:1.18, warm:.84, cool:1.24, star:1.12, dust:1.00, veil:.88},
      e: {label:'E 银河', note:'更亮星场 + 更轻尘带', gain:1.30, warm:1.08, cool:1.04, star:1.22, dust:.80, veil:.76}
    };
    var vq = new URLSearchParams(location.search);
    var currentSky = SKY[vq.get('sky')] ? vq.get('sky') : 'a';
    var lab = vq.get('lab') === '1' && vq.get('clean') !== '1';
    var skyButtons = {};
    function applySky(id){
      var v = SKY[id] || SKY.a; currentSky = id;
      gl.uniform1f(uGain, v.gain); gl.uniform1f(uWarm, v.warm); gl.uniform1f(uCool, v.cool);
      gl.uniform1f(uStar, v.star); gl.uniform1f(uDust, v.dust);
      document.documentElement.style.setProperty('--sky-veil', v.veil);
      Object.keys(skyButtons).forEach(function(k){ skyButtons[k].classList.toggle('on', k === id); skyButtons[k].setAttribute('aria-pressed', k === id ? 'true' : 'false'); });
      var cur = document.getElementById('slCur'); if(cur) cur.textContent = v.label + ' · ' + v.note;
    }
    if(lab){
      var bar = document.createElement('div'); bar.className='sky-lab';
      bar.innerHTML='<span class="sl-t">星云方案 · 点选对比</span>';
      Object.keys(SKY).forEach(function(k){
        var btn = document.createElement('button'); btn.type='button'; btn.className='sky-btn'; btn.textContent = SKY[k].label; btn.setAttribute('aria-pressed','false');
        btn.addEventListener('click', function(){ applySky(k); });
        bar.appendChild(btn); skyButtons[k] = btn;
      });
      var cur = document.createElement('span'); cur.id='slCur'; cur.className='sl-cur'; bar.appendChild(cur);
      document.body.appendChild(bar);
    }
    applySky(currentSky);
    var dpr = Math.min(window.devicePixelRatio || 1, 1.0);
    var w = 0, h = 0;
    function resize(){
      w = Math.max(1, Math.floor(window.innerWidth * dpr));
      h = Math.max(1, Math.floor(window.innerHeight * dpr));
      if(canvas.width !== w || canvas.height !== h){ canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h);
    }
    resize();
    window.addEventListener('resize', function(){ resize(); frame(performance.now()); }, {passive:true});
    var start = performance.now();
    function frame(now){
      if (document.hidden || document.body.classList.contains('viewer-open') || document.body.classList.contains('prelude-open') || document.body.classList.contains('real-open')) { return; }
      resize();
      var bhOffNow = window.scrollY > 90;
      if(document.body.classList.contains('bh-off') !== bhOffNow) document.body.classList.toggle('bh-off', bhOffNow);
      if(bhOffNow){ bhTarget = 0; disperseTarget = 0; }
      else if(!bhHover && !bhNear && !dragging && !transitioning){ bhTarget = 0; }
      gl.uniform1f(uTime, 12.0); /* geo008: static cosmic field; no perpetual shader loop */
      gl.uniform2f(uRes, w, h);
      var bhs = document.querySelector('.black-hole .bh-stage');
      if(bhs){
        var brc = bhs.getBoundingClientRect();
        var bcx = brc.left + brc.width/2, bcy = brc.top + brc.height/2;
        var asp = window.innerWidth / Math.max(1, window.innerHeight);
        gl.uniform2f(uBH, (bcx/window.innerWidth - 0.5)*asp, 0.5 - bcy/window.innerHeight);
      }
      bhNow += (bhTarget - bhNow) * 0.075;
      gl.uniform1f(uBHStrength, bhNow);
      disperseNow += (disperseTarget - disperseNow) * 0.06;
      ptrNX += (ptrX - ptrNX) * 0.045; ptrNY += (ptrY - ptrNY) * 0.045;
      gl.uniform1f(uDisperse, disperseNow);
      gl.uniform2f(uPointer, ptrNX, ptrNY);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    frame(start); /* draw one static frame only */
  }
  initCosmos();
  var C = window.__COURSE__ || {levels:[],sections:[]};
  var levels = {}; (C.levels||[]).forEach(function(l){ levels[l.id]=l; });
  var secByCode = {}; (C.sections||[]).forEach(function(s){ secByCode[s.code]=s; });
  function secsOf(id, includeAppendix){
    return (C.sections||[]).filter(function(s){ return s.level===id && (includeAppendix || !s.appendix); });
  }
  function esc(s){ return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); }
  function fixPath(u){ return String(u||'').replace(/#/g,'%23'); }
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia && window.matchMedia('(pointer: fine)').matches;

  /* 日核（C 原骨架没有 0 之前） */
  var mapField = document.getElementById('mapField');
  if(mapField && !mapField.querySelector('.c-sun')){
    var sun = document.createElement('a'); sun.className='c-sun';
    sun.href='../A序章-世界的真相/序章-世界的真相-网页版（V6.1.032）.html';
    sun.setAttribute('aria-label','打开网页版第一课：世界的真相');
    sun.innerHTML='<div class="sun-orb" aria-hidden="true">' +
      '<span class="sun-halo"></span>' +
      '<svg class="sun-rings" viewBox="0 0 240 240" fill="none">' +
        '<g transform="rotate(-24 120 120)">' +
          '<ellipse cx="120" cy="120" rx="104" ry="27" stroke="rgba(255,232,180,.72)" stroke-width="1.4"/>' +
          '<ellipse cx="120" cy="120" rx="90" ry="21" stroke="rgba(255,214,140,.42)" stroke-width="1"/>' +
          '<ellipse cx="120" cy="120" rx="116" ry="34" stroke="rgba(255,214,140,.28)" stroke-width=".8" stroke-dasharray="2 7"/>' +
          '<circle cx="26" cy="120" r="2" fill="#fff3d0"/><circle cx="214" cy="120" r="1.6" fill="#ffe6b4"/>' +
        '</g>' +
      '</svg>' +
      '<img class="sun-real" src="assets/planets/sun.webp" alt="日核"><span class="sun-spark s1"></span><span class="sun-spark s2"></span><span class="sun-spark s3"></span>' +
    '</div>' +
    '<div class="sun-card"><i>序章 · 入行之前</i><b>世界的真相</b><small>日核 · 网页版</small><em class="sun-go">打开序章 <span>↗</span></em></div>' +
    '<div class="core-note" aria-hidden="true"><i>日核 · 不动的底盘</i><b>日核不动。</b><p>世界再塌，日核不灭。<br>那是人对自我保持肯定的能力。</p></div>';
    mapField.appendChild(sun);
  }

  /* 右上角：现实 / 黑洞（不是关卡，是星途大海之后的未知去向）；可点击进入“现实”终章页 */
  /* 纯黑洞：SVG 黑核 + 吸积盘 + 光子环 + 透镜弧；不用任何图片 */
  var BH_ART = '<div class="bh-art" aria-hidden="true"><svg viewBox="0 0 240 240" fill="none">' +
    '<defs>' +
      '<radialGradient id="bhHalo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ff9b3d" stop-opacity=".32"/><stop offset=".55" stop-color="#b84a10" stop-opacity=".12"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="bhDisk" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe6b4"/><stop offset=".28" stop-color="#ffb35c"/><stop offset=".62" stop-color="#ff7a24"/><stop offset="1" stop-color="#8a2d08"/></linearGradient>' +
      '<linearGradient id="bhDisk2" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#fff3d6"/><stop offset=".4" stop-color="#ffcf8a"/><stop offset="1" stop-color="#ff8a2c"/></linearGradient>' +
      '<linearGradient id="bhArc" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#ff7a24" stop-opacity="0"/><stop offset=".45" stop-color="#ffcf8a" stop-opacity=".95"/><stop offset="1" stop-color="#ff7a24" stop-opacity="0"/></linearGradient>' +
      '<filter id="bhBlur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3.2"/></filter>' +
      '<filter id="bhBlurS" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.1"/></filter>' +
      '<clipPath id="bhFrontClip"><rect x="0" y="121" width="240" height="119"/></clipPath>' +
    '</defs>' +
    '<circle cx="120" cy="120" r="116" fill="url(#bhHalo)"/>' +
    '<g class="bh-spin">' +
      '<ellipse cx="120" cy="120" rx="104" ry="25" transform="rotate(-18 120 120)" stroke="url(#bhDisk)" stroke-width="15" filter="url(#bhBlur)" opacity=".95"/>' +
      '<ellipse cx="120" cy="120" rx="84" ry="16" transform="rotate(-18 120 120)" stroke="#ffe9c4" stroke-width="3.2" filter="url(#bhBlurS)" opacity=".92"/>' +
    '</g>' +
    '<path d="M38 118 A86 86 0 0 1 202 118" stroke="url(#bhArc)" stroke-width="5.5" filter="url(#bhBlurS)" opacity=".85"/>' +
    '<circle cx="120" cy="120" r="47" fill="#010101"/>' +
    '<circle cx="120" cy="120" r="48.5" stroke="#fff0cc" stroke-width="2.4" filter="url(#bhBlurS)"/>' +
    '<circle cx="120" cy="120" r="47" stroke="#ffd18a" stroke-width="1.1" opacity=".9"/>' +
    '<g clip-path="url(#bhFrontClip)">' +
      '<ellipse cx="120" cy="120" rx="106" ry="26" transform="rotate(-18 120 120)" stroke="url(#bhDisk2)" stroke-width="17" filter="url(#bhBlurS)"/>' +
      '<ellipse cx="120" cy="120" rx="86" ry="17" transform="rotate(-18 120 120)" stroke="#fff6e0" stroke-width="4" filter="url(#bhBlurS)" opacity=".95"/>' +
    '</g>' +
    '<circle cx="120" cy="120" r="94" stroke="#ffb35c" stroke-width=".7" opacity=".2"/>' +
  '</svg></div>';
  /* V19 吸积盘质感版：盘面倾角固定，亮流/暗纹/热斑沿椭圆盘面流动（陀螺式绕转，不翻转、不快） */
  BH_ART = '<div class="bh-art" aria-hidden="true"><svg viewBox="0 0 240 240" fill="none">' +
    '<defs>' +
      '<radialGradient id="bhHalo2" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ff9b3d" stop-opacity=".36"/><stop offset=".48" stop-color="#c25012" stop-opacity=".16"/><stop offset=".8" stop-color="#2b2013" stop-opacity=".06"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="bhDiskD" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#271d12"/><stop offset=".18" stop-color="#b5440c"/><stop offset=".38" stop-color="#ff7a24"/><stop offset=".55" stop-color="#ffb35c"/><stop offset=".72" stop-color="#ffe6b4"/><stop offset=".88" stop-color="#ffb35c"/><stop offset="1" stop-color="#2b2013"/></linearGradient>' +
      '<linearGradient id="bhStreak" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff5df"/><stop offset=".35" stop-color="#ffd08a"/><stop offset=".7" stop-color="#ff8a2c"/><stop offset="1" stop-color="#ff6a14" stop-opacity=".2"/></linearGradient>' +
      '<linearGradient id="bhArc2" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#ff7a24" stop-opacity="0"/><stop offset=".3" stop-color="#ffb35c" stop-opacity=".75"/><stop offset=".52" stop-color="#fff0cc" stop-opacity=".98"/><stop offset="1" stop-color="#ff7a24" stop-opacity="0"/></linearGradient>' +
      '<filter id="bhBlur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="3.6"/></filter>' +
      '<filter id="bhBlurS" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="1.15"/></filter>' +
      '<filter id="bhBlurT" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation=".55"/></filter>' +
      '<clipPath id="bhFrontClip2"><rect x="0" y="121" width="240" height="119"/></clipPath>' +
    '</defs>' +
    '<circle cx="120" cy="120" r="118" fill="url(#bhHalo2)"/>' +
    '<g class="bh-haze"><ellipse cx="120" cy="120" rx="111" ry="29" transform="rotate(-18 120 120)" stroke="#ff7a24" stroke-width="26" filter="url(#bhBlur)" opacity=".3"/></g>' +
    '<g>' +
      /* 盘面外缘暗尘 + 主体 + 内侧蓝白热环 */
      '<ellipse cx="120" cy="120" rx="108" ry="26" transform="rotate(-18 120 120)" stroke="#1b150d" stroke-width="23" filter="url(#bhBlur)" opacity=".68"/>' +
      '<ellipse cx="120" cy="120" rx="105" ry="25.5" transform="rotate(-18 120 120)" stroke="url(#bhDiskD)" stroke-width="15" filter="url(#bhBlur)" opacity=".97"/>' +
      '<ellipse cx="120" cy="120" rx="99" ry="23.5" transform="rotate(-18 120 120)" stroke="#ffd9a0" stroke-width="3.2" filter="url(#bhBlurS)" opacity=".62"/>' +
      /* 盘面内流动亮纹（固定倾角，仅 dashoffset 流动） */
      '<ellipse class="bh-flow" cx="120" cy="120" rx="106" ry="26" transform="rotate(-18 120 120)" stroke="url(#bhStreak)" stroke-width="4.4" stroke-linecap="round" stroke-dasharray="34 96" filter="url(#bhBlurT)"/>' +
      '<ellipse class="bh-flow b" cx="120" cy="120" rx="90" ry="19" transform="rotate(-18 120 120)" stroke="#fff1d2" stroke-width="2.1" stroke-linecap="round" stroke-dasharray="10 58" filter="url(#bhBlurS)" opacity=".9"/>' +
      '<ellipse class="bh-flow c" cx="120" cy="120" rx="108" ry="26" transform="rotate(-18 120 120)" stroke="#ffcf8a" stroke-width="1.6" stroke-linecap="round" stroke-dasharray="3 44" opacity=".9"/>' +
    '</g>' +
    '<path d="M36 118 A88 88 0 0 1 204 118" stroke="url(#bhArc2)" stroke-width="5" filter="url(#bhBlurS)" opacity=".9"/>' +
    '<path d="M42 112 A82 82 0 0 1 198 112" stroke="#ffd9a0" stroke-width="1.1" filter="url(#bhBlurS)" opacity=".55"/>' +
    '<circle cx="120" cy="120" r="47" fill="#010101"/>' +
    '<circle cx="120" cy="120" r="48.6" stroke="#fff2d2" stroke-width="2.6" filter="url(#bhBlurS)"/>' +
    '<circle cx="120" cy="120" r="46.7" stroke="#ffc97a" stroke-width="1.1" opacity=".95"/>' +
    '<circle cx="120" cy="120" r="45.2" stroke="#ff9a3c" stroke-width="3.2" opacity=".25" filter="url(#bhBlurS)"/>' +
    '<g clip-path="url(#bhFrontClip2)">' +
      '<ellipse cx="120" cy="120" rx="110" ry="27" transform="rotate(-18 120 120)" stroke="#1f180e" stroke-width="23" filter="url(#bhBlurS)" opacity=".6"/>' +
      '<ellipse cx="120" cy="120" rx="106" ry="26" transform="rotate(-18 120 120)" stroke="url(#bhDiskD)" stroke-width="17" filter="url(#bhBlurS)"/>' +
      '<ellipse cx="120" cy="120" rx="100" ry="23" transform="rotate(-18 120 120)" stroke="#fff1d2" stroke-width="3.4" filter="url(#bhBlurS)" opacity=".88"/>' +
      '<ellipse class="bh-flow" cx="120" cy="120" rx="104" ry="25" transform="rotate(-18 120 120)" stroke="#fff7e6" stroke-width="4" stroke-linecap="round" stroke-dasharray="28 110" filter="url(#bhBlurT)"/>' +
      '<ellipse class="bh-flow b" cx="120" cy="120" rx="88" ry="17.5" transform="rotate(-18 120 120)" stroke="#ffd28a" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="6 68" filter="url(#bhBlurS)"/>' +
      '<ellipse class="bh-flow c" cx="120" cy="120" rx="98" ry="21" transform="rotate(-18 120 120)" stroke="#fff8eb" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="2 120" filter="url(#bhBlurS)"/>' +
    '</g>' +
    '<circle cx="120" cy="120" r="92" stroke="#ffb35c" stroke-width=".7" opacity=".24"/>' +
    '<circle cx="120" cy="120" r="70" stroke="#ffd9a0" stroke-width=".6" opacity=".16"/>' +
  '</svg></div>';
  if(!document.querySelector('.black-hole')){
    var bh = document.createElement('button'); bh.type='button'; bh.className='black-hole'; bh.setAttribute('aria-label','现实：黑洞，进入终章页');
    bh.innerHTML='<div class="bh-stage" aria-hidden="true">' + BH_ART + '</div>' +
      '<div class="bh-copy"><em class="bh-enter">黑洞里是什么？</em></div>';
    document.body.appendChild(bh);
  }
  if(!document.getElementById('realViewer')){
    var realHTML = '<div class="real" id="realViewer" aria-hidden="true" role="dialog" aria-modal="true" aria-label="终章：现实">' +
      '<div class="real-grid" aria-hidden="true"></div>' +
      '<button class="real-close" id="realClose" type="button" aria-label="回到星图">×</button>' +
      '<div class="real-inner">' +
        '<div class="real-top"><span class="real-k">FINAL / 终章 · BEYOND THE STAR SEA</span><span class="real-brand">心火 · 正心工控 · 知途</span></div>' +
        '<div class="real-main">' +
          '<div class="real-bh" aria-hidden="true"><div class="bh-stage">' + BH_ART + '</div><div class="real-orbit"><i></i><i></i><i></i></div></div>' +
          '<div class="real-copy">' +
            '<div class="real-eyebrow">序章之后 · 第七关之外</div>' +
            '<h2>现实</h2>' +
            '<p class="real-lead">星途大海之后，没有标准答案。</p>' +
            '<p>黑洞不是终点，是未知的去向。<br>你学的每一课，最后都要回到现场、回到现实。</p>' +
            '<div class="real-q">你会去哪里？</div>' +
            '<div class="real-btns"><button class="btn btn-gold" id="realBack" type="button">回到星图 <span class="arr">↗</span></button><button class="btn btn-ghost" id="realAgain" type="button">重新走一遍 00→07</button></div>' +
          '</div>' +
        '</div>' +
        '<div class="real-foot"><span>现实没有星图；但每一站都算数。</span><span>正心工控 · V6.1 · 入门第一课：人间火种</span></div>' +
      '</div>' +
    '</div>';
    document.body.insertAdjacentHTML('beforeend', realHTML);
  }
  var realViewer = document.getElementById('realViewer');
  var realOpen = false;
  function openReal(){
    realOpen = true;
    realViewer.classList.add('on'); realViewer.setAttribute('aria-hidden','false');
    document.body.classList.add('real-open');
    var c = document.getElementById('realClose'); if(c) c.focus({preventScroll:true});
  }
  function closeReal(){
    realOpen = false;
    realViewer.classList.remove('on'); realViewer.setAttribute('aria-hidden','true');
    document.body.classList.remove('real-open');
  }
  var bhEl = document.querySelector('.black-hole');
  if(bhEl){
    bhEl.addEventListener('click', function(){ suckAll(); });
    bhEl.addEventListener('pointerenter', function(){
      bhHover = true; bhTarget = 2.2; disperseTarget = 0.38; document.body.classList.add('bh-hover'); pullToBH(1); warpRoute(.58);
    });
    bhEl.addEventListener('pointerleave', function(){
      bhHover = false;
      if(bhNear && window.scrollY <= 90){ bhTarget = 2.2; disperseTarget = .3; return; }
      bhTarget = 0; disperseTarget = 0; document.body.classList.remove('bh-hover'); resetPull(); warpRoute(0);
    });
    bhEl.addEventListener('pointerdown', function(){
      bhTarget = 2.8; disperseTarget = 0.72; document.body.classList.add('bh-hover'); warpRoute(.8);
    });
  }
  window.addEventListener('pointermove', function(e){
    ptrX = (e.clientX / Math.max(1, innerWidth) - .5) * 2;
    ptrY = (e.clientY / Math.max(1, innerHeight) - .5) * 2;
    if(!transitioning){
      var bcN = bhCenter();
      var nearNow = !!bcN && Math.hypot(e.clientX - bcN.x, e.clientY - bcN.y) < 82;
      if(nearNow !== bhNear){
        bhNear = nearNow;
        if(nearNow){
          if(!bhHover && window.scrollY <= 90){
            document.body.classList.add('bh-hover'); bhTarget = 2.0; disperseTarget = .3; pullToBH(.7); warpRoute(.45);
          }
        } else if(!bhHover && !dragging){
          document.body.classList.remove('bh-hover'); bhTarget = 0; disperseTarget = 0; resetPull(); warpRoute(0);
        }
      }
    }
    if(dragging){
      var dd = Math.hypot(e.clientX - dragX, e.clientY - dragY);
      disperseTarget = Math.min(0.68, dd / 240);
      bhTarget = 1.6;
      document.body.classList.add('bh-drag');
      warpRoute(Math.min(.85, 0.25 + dd / 420));
    }
  }, {passive:true});
  window.addEventListener('pointerdown', function(e){
    if(e.button !== 0 || transitioning) return;
    if(e.target && e.target.closest && e.target.closest('button,a,.node,.black-hole,.cartouche,.dock,.topbar,.sky-lab,.nav,.back')) return;
    dragging = true; dragX = e.clientX; dragY = e.clientY;
  });
  function endDrag(){
    if(!dragging) return;
    dragging = false; document.body.classList.remove('bh-drag');
    if(!bhHover && !bhNear && !transitioning){ bhTarget = 0; disperseTarget = 0; warpRoute(0); resetPull(); document.body.classList.remove('bh-hover'); }
    else if(bhHover || bhNear){ bhTarget = 2.2; disperseTarget = .38; warpRoute(.58); }
  }
  window.addEventListener('pointerup', endDrag, {passive:true});
  window.addEventListener('pointercancel', endDrag, {passive:true});
  function updateBHScroll(){
    var off = window.scrollY > 90;
    document.body.classList.toggle('bh-off', off);
    if(off){ bhTarget = 0; bhNear = false; disperseTarget = 0; resetPull(); warpRoute(0); }
    else { bhTarget = (bhHover || bhNear) ? 2.2 : 0; disperseTarget = (bhHover || bhNear) ? 0.38 : 0; }
  }
  window.addEventListener('scroll', updateBHScroll, {passive:true});
  document.getElementById('realClose').addEventListener('click', closeReal);
  document.getElementById('realBack').addEventListener('click', closeReal);
  document.getElementById('realAgain').addEventListener('click', function(){
    closeReal();
    var n = document.querySelector('.node[data-id="ch0"]');
    if(n){ n.click(); n.scrollIntoView({behavior: reduceMotion ? 'auto' : 'smooth', block:'center'}); }
  });
  document.addEventListener('keydown', function(e){ if(e.key === 'Escape' && realOpen) closeReal(); });

  /* 序章网页 PPT：嵌入总览（iframe），也保留独立单文件网页版；后续 0–7 网页 PPT 按同样方式接入 */
  var PV_SRC = '../A序章-世界的真相/序章-世界的真相-网页版（V6.1.032）.html?embed=1';
  var pvEl = null;
  function ensurePV(){
    if(pvEl) return pvEl;
    pvEl = document.createElement('div');
    pvEl.className = 'prelude-viewer'; pvEl.id = 'preludeViewer'; pvEl.setAttribute('aria-hidden','true');
    pvEl.innerHTML = '<div class="pv-bar"><span>序章 · 世界的真相 / 网页版第一课 · 独立单文件 PPT</span><button type="button" id="pvClose">关闭 ✕</button></div>' +
      '<iframe id="pvFrame" title="世界的真相 · 网页版第一课"></iframe>';
    document.body.appendChild(pvEl);
    pvEl.querySelector('#pvClose').addEventListener('click', closePrelude);
    return pvEl;
  }
  function openPrelude(){
    var v = ensurePV(); var f = v.querySelector('#pvFrame');
    if(!f.getAttribute('src')) f.setAttribute('src', PV_SRC);
    v.classList.add('on'); v.setAttribute('aria-hidden','false');
    document.body.classList.add('prelude-open');
  }
  function closePrelude(){
    if(!pvEl) return;
    pvEl.classList.remove('on'); pvEl.setAttribute('aria-hidden','true');
    document.body.classList.remove('prelude-open');
  }
  document.addEventListener('click', function(e){
    var a = e.target && e.target.closest && e.target.closest('.c-sun');
    if(!a) return;
    e.preventDefault(); openPrelude();
  }, true);
  document.addEventListener('keydown', function(e){
    if(e.key === 'Escape' && pvEl && pvEl.classList.contains('on')) closePrelude();
  });

  /* 点击光爆（已按用户要求移除总星图金线扫光，保留小范围点击金色光点） */
  document.addEventListener('click', function(e){
    var t = e.target && e.target.closest && e.target.closest('.node,.card,.c-sun,.black-hole,.real-btns .btn,.ov-thumb');
    if(!t) return;
    var r = t.getBoundingClientRect();
    if(window.Ambient) window.Ambient.burst(r.left + r.width / 2, r.top + Math.min(r.height / 2, 34), 14);
  }, true);

  /* ---------- 节点 + 悬停卫星环 ---------- */
  var nodeEls = {};
  document.querySelectorAll('.node').forEach(function(n){
    var id = n.getAttribute('data-id'); nodeEls[id] = n;
    var ow = document.createElement('span'); ow.className='orbit-warp'; ow.setAttribute('aria-hidden','true'); n.appendChild(ow);
    var secs = secsOf(id);
    if(!secs.length) return;
    var ring = document.createElement('span'); ring.className='sat-ring'; ring.setAttribute('aria-hidden','true');
    secs.forEach(function(s, i){
      var b = document.createElement('button'); b.type='button';
      b.className = 'sat-item' + (s.cover ? '' : ' ghost');
      b.dataset.code = s.code;
      b.style.setProperty('--a', (i / secs.length * 360 - 90).toFixed(1) + 'deg');
      b.setAttribute('aria-label', s.code + ' ' + s.title + ' · 打开二级标题');
      b.title = s.code + ' ' + s.title;
      b.innerHTML = s.cover
        ? '<img src="' + esc(s.cover) + '" alt="" loading="lazy" draggable="false">'
        : '<span>' + esc(s.code) + '</span>';
      b.addEventListener('pointerenter', function(){ ring.classList.add('is-paused'); });
      b.addEventListener('pointerleave', function(){ ring.classList.remove('is-paused'); });
      b.addEventListener('click', function(ev){
        ev.stopPropagation(); ev.preventDefault();
        openViewer(s.code, b);
      });
      ring.appendChild(b);
    });
    n.insertBefore(ring, n.firstChild);
  });

  /* 主航线：真实 SVG 采样 → 朝黑洞弯曲的 route-warp 路径 */
  var warpSvg = null, routeBase = null, routeWarpEl = null;
  function initRouteWarp(){
    var rp = document.getElementById('routeMainD'); if(!rp) return;
    var svg = rp.ownerSVGElement; if(!svg) return;
    var p = document.createElementNS('http://www.w3.org/2000/svg','path');
    p.setAttribute('class','route-warp'); p.setAttribute('fill','none');
    p.setAttribute('stroke','url(#gGoldD)'); p.setAttribute('stroke-width','2.6'); p.setAttribute('stroke-linecap','round');
    p.style.opacity = '0';
    rp.parentNode.appendChild(p);
    warpSvg = svg; routeBase = rp; routeWarpEl = p;
  }
  function warpRoute(k){
    if(!routeWarpEl || !routeBase || !warpSvg) return;
    if(k <= 0.01){ routeWarpEl.style.opacity = '0'; return; }
    var bc = bhCenter(); if(!bc) return;
    var ctm = warpSvg.getScreenCTM(); if(!ctm) return;
    var inv = ctm.inverse();
    var pt = warpSvg.createSVGPoint(); pt.x = bc.x; pt.y = bc.y;
    var bh = pt.matrixTransform(inv);
    var len = routeBase.getTotalLength();
    var n = 64, d = '';
    for(var i=0;i<=n;i++){
      var q = routeBase.getPointAtLength(len * i / n);
      var x = q.x, y = q.y;
      var dx = bh.x - x, dy = bh.y - y;
      var dist = Math.hypot(dx, dy) || 1;
      var pull = k * (110 + 300 * Math.exp(-dist / 340));
      x += dx/dist*pull - dy/dist*pull*0.28;
      y += dy/dist*pull + dx/dist*pull*0.28;
      d += (i ? ' L ' : 'M ') + x.toFixed(1) + ' ' + y.toFixed(1);
    }
    /* 末段直接卷进黑洞 */
    var tcx = (x + bh.x) / 2 + (bh.y - y) * 0.18;
    var tcy = (y + bh.y) / 2 - (bh.x - x) * 0.18;
    d += ' Q ' + tcx.toFixed(1) + ' ' + tcy.toFixed(1) + ' ' + bh.x.toFixed(1) + ' ' + bh.y.toFixed(1);
    routeWarpEl.setAttribute('d', d);
    routeWarpEl.style.opacity = '1';
  }
  initRouteWarp();

  /* ---------- 黑洞：悬停吸力 / 点击吞星 ---------- */
  function bhCenter(){
    var s = document.querySelector('.black-hole .bh-stage'); if(!s) return null;
    var r = s.getBoundingClientRect();
    return {x:r.left+r.width/2, y:r.top+r.height/2};
  }
  function pullToBH(factor){
    var bc = bhCenter(); if(!bc) return;
    Object.keys(nodeEls).forEach(function(id){
      var n = nodeEls[id]; if(!n) return;
      var r = n.getBoundingClientRect();
      var cx = r.left + r.width/2, cy = r.top + r.height/2;
      var dx = bc.x - cx, dy = bc.y - cy, d = Math.max(1, Math.hypot(dx,dy));
      var k = Math.min(1, 1050/d) * factor * 52;
      n.style.setProperty('--pullX', (dx/d*k).toFixed(1)+'px');
      n.style.setProperty('--pullY', (dy/d*k).toFixed(1)+'px');
      var ang = Math.atan2(dy, dx);
      n.style.setProperty('--orbRot', ang.toFixed(3)+'rad');
      n.style.setProperty('--orbStretch', (1 + Math.min(1, 700/d) * factor * .28).toFixed(2));
    });
  }
  function resetPull(){
    Object.keys(nodeEls).forEach(function(id){
      var n = nodeEls[id]; if(!n) return;
      n.style.setProperty('--pullX','0px'); n.style.setProperty('--pullY','0px');
      n.style.setProperty('--orbRot','0rad'); n.style.setProperty('--orbStretch','1');
    });
  }
  function suckAll(){
    if(transitioning || realOpen) return;
    if(reduceMotion){ openReal(); return; }
    transitioning = true;
    var bc = bhCenter() || {x: innerWidth-90, y: 130};
    document.body.classList.add('bh-suck');
    bhTarget = 5.5;
    disperseTarget = 1.0;
    warpRoute(1);
    /* 行星 + 轨道整体被拉进黑洞：只动节点（日核不在其中）；轨道随节点弯折 */
    var targets = [];
    Object.keys(nodeEls).forEach(function(id){
      var n = nodeEls[id]; if(!n) return;
      var r = n.getBoundingClientRect();
      var cx = r.left + r.width/2, cy = r.top + r.height/2;
      targets.push({n:n, cx:cx, cy:cy, dist:Math.hypot(bc.x-cx, bc.y-cy)});
    });
    targets.sort(function(a,b){ return b.dist - a.dist; });
    targets.forEach(function(t, i){
      t.n.style.setProperty('transition-duration', (820 + Math.min(420, t.dist * .18)) + 'ms', 'important');
      t.n.style.setProperty('transition-delay', (i * 55) + 'ms', 'important');
      t.n.style.setProperty('transition-timing-function', 'cubic-bezier(.55,0,.9,.42)', 'important');
      t.n.style.setProperty('--pullX', (bc.x - t.cx).toFixed(1) + 'px');
      t.n.style.setProperty('--pullY', (bc.y - t.cy).toFixed(1) + 'px');
      t.n.style.setProperty('--orbRot', Math.atan2(bc.y - t.cy, bc.x - t.cx).toFixed(3) + 'rad');
      t.n.style.setProperty('--orbStretch', '1.38');
      t.n.style.setProperty('--suckScale', '0.04');
      t.n.style.setProperty('--suckRot', (220 + i * 60) + 'deg');
    });
    setTimeout(function(){
      Object.keys(nodeEls).forEach(function(id){
        var n = nodeEls[id]; if(!n) return;
        ['transition-duration','transition-delay','transition-timing-function','--pullX','--pullY','--suckScale','--suckRot','--orbRot','--orbStretch'].forEach(function(p){ n.style.removeProperty(p); });
      });
      document.body.classList.remove('bh-suck');
      bhTarget = 0; disperseTarget = 0; transitioning = false; warpRoute(0);
      openReal();
    }, 1550);
  }

  /* ---------- 悬停预览 / 点击锁定 / 卫星落位 ---------- */
  var dock = document.getElementById('dock');
  var nodes = document.getElementById('nodes');
  var MAP_API = window.__STAR_MAP_API__ || null;
  var locked = (MAP_API && MAP_API.getSelected && MAP_API.getSelected()) || 'ch0';
  var pendingLandingId = null;
  var hoverId = null, dockHover = false, leaveTimer = null, flashTimer = null;
  setTimeout(function(){ try{ renderOverview(locked); }catch(err){} }, 900);
  var landing = false;

  function previewDock(id){
    if(MAP_API && MAP_API.previewDock) MAP_API.previewDock(id);
  }
  function preview(id){
    if(hoverId === id) return;
    hoverId = id;
    if(leaveTimer){ clearTimeout(leaveTimer); leaveTimer = null; }
    /* hover 只预览底栏与亮点（:hover 由 CSS 持续点亮），不改 aria-pressed；确认由点击触发滑行。 */
    previewDock(id);
    if(dock) dock.classList.toggle('is-preview', id !== locked);
  }
  function restore(){
    if(dockHover) return;
    hoverId = null;
    var show = locked;
    if(MAP_API && MAP_API.isTraveling && MAP_API.isTraveling()) show = (MAP_API.getPending && MAP_API.getPending()) || locked;
    previewDock(show);
    if(dock) dock.classList.toggle('is-preview', show !== locked);
  }

  function dockVisible(){
    if(!dock) return true;
    var r = dock.getBoundingClientRect();
    return r.top < window.innerHeight - 40 && r.bottom > 80;
  }

  /* 卫星依次落位到底栏卡槽：克隆卫星 → 飞到 #dock .card 目标 → 底栏显露 */
  function landSatellites(id){
    if(!dock || landing || reduceMotion) return;
    var cards = Array.prototype.slice.call(dock.querySelectorAll('.card'));
    if(!cards.length) return;
    landing = true;
    var node = nodeEls[id];
    if(node) node.classList.add('is-landing');
    /* 不再把卫星缩略图拉飞（避免任何比例拉伸/缩略失真）：封面原地点亮；
       SLOT 淡出 + 金线扫过 + 卡片轻落，三态同一张全彩封面，零变色、零跳帧。 */
    dock.classList.add('is-preview', 'is-landing');
    cards.forEach(function(card, i){ card.style.setProperty('--fi', i); });
    setTimeout(function(){
      landing = false;
      if(node) node.classList.remove('is-landing');
      dock.classList.remove('is-landing');
      dock.classList.remove('is-preview');
      if(node) node.classList.add('is-landed');
      cards.forEach(function(card){ card.style.removeProperty('--fi'); });
    }, 980);
  }

  if(nodes){
    nodes.addEventListener('pointerover', function(e){
      var n = e.target.closest('.node'); if(!n) return;
      if(n.contains(e.relatedTarget)) return;
      preview(n.getAttribute('data-id'));
      try{ renderOverview(n.getAttribute('data-id')); }catch(err){}
    });
    nodes.addEventListener('pointerout', function(e){
      var n = e.target.closest('.node'); if(!n) return;
      if(n.contains(e.relatedTarget)) return;
      n.classList.remove('is-landed');
      if(leaveTimer) clearTimeout(leaveTimer);
      leaveTimer = setTimeout(restore, 140);
    });
    nodes.addEventListener('click', function(e){
      var n = e.target.closest('.node'); if(!n) return;
      if(e.target.closest('.sat-item')) return;
      if(!e.isTrusted) return;
      var id = n.getAttribute('data-id');
      var api = MAP_API || window.__STAR_MAP_API__ || null;
      var traveling = !!(api && api.isTraveling && api.isTraveling());
      var selectedNow = (api && api.getSelected) ? api.getSelected() : locked;
      if(leaveTimer){ clearTimeout(leaveTimer); leaveTimer = null; }
      if(dock){
        dock.classList.remove('flash'); void dock.offsetWidth; dock.classList.add('flash');
        if(flashTimer) clearTimeout(flashTimer);
        flashTimer = setTimeout(function(){ dock.classList.remove('flash'); }, 900);
      }
      hoverId = id;
      if(!traveling && selectedNow === id){
        /* 已经锁定的关卡（或 reduced-motion 已由 selectLevel 直接切好）：底栏已是实卡，不重复落位 */
        pendingLandingId = null;
        if(dock) dock.classList.remove('is-preview');
        return;
      }
      /* 记下点击确认的目标；index 的亮环沿主航线到达后才真正写 aria-pressed 并落位。 */
      pendingLandingId = id;
      if(dock) dock.classList.add('is-preview');
      if(!dockVisible() && dock) dock.scrollIntoView({behavior: reduceMotion ? 'auto' : 'smooth', block:'end'});
    });
  }
  document.addEventListener('starmap:levelchange', function(ev){
    var d = ev.detail || {}; if(!d.id) return;
    locked = d.id;
    if(pendingLandingId && pendingLandingId === d.id){
      pendingLandingId = null;
      if(dock){ dock.classList.add('is-preview'); landSatellites(d.id); }
      return;
    }
    if(pendingLandingId && pendingLandingId !== d.id) pendingLandingId = null;
    if(!dock) return;
    if(hoverId && hoverId !== locked && !dockHover){
      previewDock(hoverId);
      dock.classList.add('is-preview');
    } else if(hoverId === locked || !hoverId){
      dock.classList.remove('is-preview');
    }
  });
  if(dock){
    dock.addEventListener('pointerenter', function(){ dockHover = true; if(leaveTimer){ clearTimeout(leaveTimer); leaveTimer = null; } });
    dock.addEventListener('pointerleave', function(){ dockHover = false; restore(); });
  }

  /* ---------- 全屏二级标题页（原位展开） ---------- */
  if(!document.getElementById('v5Viewer')){
    var vhtml = '' +
    '<div class="viewer" id="v5Viewer" aria-hidden="true" role="dialog" aria-modal="true" aria-label="二级标题详情">' +
      '<div class="v-bg" id="vBg"></div>' +
      '<div class="v-grain"></div>' +
      '<div class="v-inner">' +
        '<div class="v-top">' +
          '<div class="v-brand"><span class="v-mark">心火</span><span>正心工控 · 知途</span><i>SECONDARY TITLE / 二级标题</i></div>' +
          '<div class="v-actions"><button class="v-mini" type="button" id="vAll">全部卡册 51 <span>↗</span></button><button class="v-close" type="button" id="vClose" aria-label="关闭">×</button></div>' +
        '</div>' +
        '<div class="v-main">' +
          '<div class="v-visual">' +
            '<div class="v-cover-wrap" id="vCoverWrap"><img class="v-cover" id="vCover" src="" alt=""><span class="v-code" id="vCode">2.4</span><span class="v-vtag" id="vTag">核心</span><span class="v-shine"></span></div>' +
            '<div class="v-cover-fallback" id="vCoverFallback">未勘 · 待补封面</div>' +
            '<div class="v-visual-meta"><span id="vLevelName">PLC入门</span><span id="vVisualMeta">第 02 关 · 火星</span></div>' +
          '</div>' +
          '<div class="v-info">' +
            '<div class="v-kicker"><span id="vKicker">第 02 关 / PLC入门</span><i>02.4</i></div>' +
            '<h2 id="vTitle">简单逻辑编程</h2>' +
            '<div class="v-meta" id="vMeta">16 课时 · 37 页 · 核心</div>' +
            '<div class="v-sub">三级目录 / 文字目录</div>' +
            '<div class="v-subs" id="vSubs"></div>' +
            '<div class="v-btns"><a class="btn btn-gold v-magnetic" id="vDeck" href="#" target="_blank" rel="noopener">打开本册 <span class="arr">↗</span></a><a class="btn btn-ghost v-magnetic" id="vHub" href="#" target="_blank" rel="noopener">进入本关总览</a></div>' +
            '<div class="v-note" id="vNote">点击下方总览可切换同关二级标题；关闭回到星图原位。</div>' +
          '</div>' +
        '</div>' +
        '<div class="v-ov-head"><span class="v-ov-title">本关总览</span><span class="v-ov-sub" id="vOvSub">7 张二级封面 · 透视轮播</span><span class="v-ov-hint">← → 切换 · 点击封面</span></div>' +
        '<div class="v-ov"><div class="ov-track" id="ovTrack"></div></div>' +
      '</div>' +
    '</div>';
    document.body.insertAdjacentHTML('beforeend', vhtml);
  }
  var viewer = document.getElementById('v5Viewer');
  var vBg = document.getElementById('vBg');
  var vCover = document.getElementById('vCover');
  var vCoverWrap = document.getElementById('vCoverWrap');
  var vFallback = document.getElementById('vCoverFallback');
  var vAll = document.getElementById('vAll');
  var vClose = document.getElementById('vClose');
  var vTitle = document.getElementById('vTitle');
  var vCode = document.getElementById('vCode');
  var vTag = document.getElementById('vTag');
  var vKicker = document.getElementById('vKicker');
  var vMeta = document.getElementById('vMeta');
  var vSubs = document.getElementById('vSubs');
  var vDeck = document.getElementById('vDeck');
  var vHub = document.getElementById('vHub');
  var vNote = document.getElementById('vNote');
  var vLevelName = document.getElementById('vLevelName');
  var vVisualMeta = document.getElementById('vVisualMeta');
  var vOvSub = document.getElementById('vOvSub');
  var ovTrack = document.getElementById('ovTrack');
  var ovBuiltFor = null;
  var viewerOpen = false;
  var currentCode = null;
  var viewerRaf = null;
  var lastOpenRect = null;
  var cardGlowEl = null;

  function isGhost(s){ return !s.cover; }
  function renderOverview(id){
    var lvl = levels[id]; var secs = secsOf(id, true);
    vLevelName.textContent = lvl ? lvl.name : '';
    vVisualMeta.textContent = '第 ' + (lvl ? lvl.no : '') + ' 关 · ' + (lvl ? lvl.name : '');
    vOvSub.textContent = secs.length + ' 张' + (id === 'ch5' || id === 'ch6' ? '待勘' : '二级封面') + ' · 透视轮播';
    if (ovBuiltFor === id && ovTrack.children.length) return;
    ovBuiltFor = id;
    ovTrack.innerHTML = '';
    secs.forEach(function(s, i){
      var b = document.createElement('button'); b.type='button'; b.className = 'ov-thumb' + (s.appendix ? ' is-app' : '') + (isGhost(s) ? ' ghost' : '');
      b.dataset.code = s.code; b.style.setProperty('--i', i);
      b.setAttribute('aria-label', s.code + ' ' + s.title);
      b.innerHTML = '<span class="ov-img">' + (isGhost(s) ? '<span class="ov-ghost">未勘 · 待补封面</span>' : '<img src="' + esc(s.cover) + '" alt="">') + '</span>' +
        '<span class="ov-code">' + esc(s.code) + (s.appendix ? ' 附录' : '') + '</span><span class="ov-title">' + esc(s.title) + '</span>';
      b.addEventListener('click', function(){ showSection(s.code); });
      ovTrack.appendChild(b);
    });
    requestAnimationFrame(function(){
      var active = ovTrack.querySelector('.ov-thumb[data-code="' + currentCode + '"]');
      if(active) centerThumb(active);
    });
  }
  function centerThumb(el){
    var r = el.getBoundingClientRect(); var pr = ovTrack.getBoundingClientRect();
    var target = ovTrack.scrollLeft + (r.left - pr.left) - (pr.width - r.width)/2;
    ovTrack.scrollTo({left: Math.max(0, target), behavior: reduceMotion ? 'auto' : 'smooth'});
  }
  function markActive(){
    Array.prototype.forEach.call(ovTrack.querySelectorAll('.ov-thumb'), function(b){
      var on = b.dataset.code === currentCode;
      b.classList.toggle('active', on);
      if(on) centerThumb(b);
    });
  }
  function showSection(code){
    var s = secByCode[code]; if(!s) return;
    var lvl = levels[s.level] || {};
    currentCode = code;
    /* 背景 + 封面 */
    if(s.cover){
      vCover.src = s.detail_cover || s.cover; vCover.alt = s.code + ' ' + s.title;
      vCoverWrap.style.display = 'block'; vFallback.style.display = 'none';
    } else {
      vCoverWrap.style.display = 'none'; vFallback.style.display = 'grid';

    }
    vCode.textContent = s.code; vTag.textContent = s.appendix ? '附录' : (s.tag || '');
    vKicker.innerHTML = '<span>第 ' + esc(lvl.no || '') + ' 关 / ' + esc(lvl.name || '') + '</span><i>' + esc(s.code) + '</i>';
    vTitle.textContent = s.title;
    vMeta.textContent = s.appendix ? (s.pages + ' 页 · 附录') : (s.hours + ' 课时 · ' + s.pages + ' 页 · ' + (s.tag || ''));
    vSubs.innerHTML = '';
    (s.subs || []).forEach(function(x, i){
      var d = document.createElement('div'); d.className='v-sub-item'; d.style.setProperty('--i', i);
      d.innerHTML = '<b>' + esc(x.code) + '</b><span>' + esc(x.title) + '</span><em>' + esc(x.tag || '') + '</em>';
      vSubs.appendChild(d);
    });
    /* 链接 */
    if(s.deck){ vDeck.style.display='inline-flex'; vDeck.href = fixPath(s.deck); }
    else { vDeck.style.display='none'; vDeck.removeAttribute('href'); }
    if(lvl.hub){ vHub.style.display='inline-flex'; vHub.href = fixPath(lvl.hub); }
    else { vHub.style.display='none'; vHub.removeAttribute('href'); }
    vNote.textContent = isGhost(s)
      ? '未勘之域：只展示规划中的名称与结构，不提供链接；封面与数据待补。'
      : '三级标题只作为文字目录，不为三级单独做封面；点击下方总览切换同关二级标题。';
    if(viewerOpen) renderOverview(s.level);
    markActive();
  }
  function openViewer(code, sourceEl){
    var s = secByCode[code]; if(!s) return;
    var source = sourceEl && sourceEl.getBoundingClientRect ? sourceEl.getBoundingClientRect() : null;
    if(!viewerOpen){
      lastOpenRect = source;
    }
    currentCode = code;
    viewer.classList.add('on'); viewer.setAttribute('aria-hidden','false');
    document.body.classList.add('viewer-open');
    viewerOpen = true;
    showSection(code);
    if(!reduceMotion && !document.body.classList.contains('shot')){
      var vw = window.innerWidth, vh = window.innerHeight;
      var r = source || {left: vw/2, top: vh/2, width: 0, height: 0};
      var top = Math.max(0, r.top), left = Math.max(0, r.left);
      var right = Math.max(0, vw - (r.left + r.width)), bottom = Math.max(0, vh - (r.top + r.height));
      viewer.style.transition = 'none';
      viewer.style.clipPath = 'inset(' + top + 'px ' + right + 'px ' + bottom + 'px ' + left + 'px round 10px)';
      void viewer.offsetWidth;
      viewer.style.willChange = 'clip-path';
      viewer.style.transition = 'clip-path .56s cubic-bezier(.2,.78,.22,1)';
      viewer.style.clipPath = 'inset(0px 0px 0px 0px round 0px)';
      setTimeout(function(){ if(viewerOpen) { viewer.style.transition = ''; viewer.style.willChange = ''; } }, 620);
    } else { viewer.style.transition = 'none'; viewer.style.clipPath = 'inset(0px 0px 0px 0px round 0px)'; }
    setTimeout(function(){ if(vClose) vClose.focus({preventScroll:true}); }, 80);
  }
  function closeViewer(){
    if(!viewerOpen) return;
    viewerOpen = false;
    viewer.classList.remove('on'); viewer.setAttribute('aria-hidden','true');
    document.body.classList.remove('viewer-open');
    viewer.style.clipPath = '';
    if(viewerRaf){ cancelAnimationFrame(viewerRaf); viewerRaf = null; }
  }
  vClose.addEventListener('click', closeViewer);
  vAll.addEventListener('click', function(){
    closeViewer();
    setTimeout(function(){
      var b = document.querySelector('[data-open-archive]');
      if(b) b.click();
    }, 80);
  });
  document.addEventListener('keydown', function(e){
    if(!viewerOpen) return;
    if(e.key === 'Escape'){ closeViewer(); return; }
    if(e.key === 'ArrowRight' || e.key === 'ArrowLeft'){
      var lvl = levels[secByCode[currentCode] && secByCode[currentCode].level];
      if(!lvl) return;
      var list = secsOf(lvl.id, true);
      var idx = list.findIndex(function(s){ return s.code === currentCode; });
      var next = list[(idx + (e.key === 'ArrowRight' ? 1 : -1) + list.length) % list.length];
      if(next) showSection(next.code);
    }
  });

  /* 点击二级标题（底栏卡 / 归档卡 / 卫星） → 铺满 */
  document.addEventListener('click', function(e){
    if(e.target.closest('.sat-item')) return;
    var card = e.target.closest('.card');
    if(!card) return;
    if(e.target.closest('#v5Viewer')) return;
    var code = card.getAttribute('data-code');
    if(!secByCode[code]) return;
    e.preventDefault(); e.stopPropagation();
    openViewer(code, card);
  }, true);

  /* ② 卡片追光：给 C 卡片、卫星、总览缩略图写 --gx/--gy */
  if(finePointer){
    document.addEventListener('pointermove', function(e){
      var el = e.target.closest('.card,.sat-item,.ov-thumb,.v-cover-wrap');
      if(!el) return;
      if(cardGlowEl && cardGlowEl !== el) cardGlowEl.style.removeProperty('--gx');
      cardGlowEl = el;
      var r = el.getBoundingClientRect();
      el.style.setProperty('--gx', (((e.clientX - r.left) / r.width) * 100).toFixed(1) + '%');
      el.style.setProperty('--gy', (((e.clientY - r.top) / r.height) * 100).toFixed(1) + '%');
    }, {passive:true});
  }
  /* ⑤ 磁吸按钮：只给 viewer 的两个主按钮 + C 的进入本关总览 */
  if(finePointer && !reduceMotion){
    document.querySelectorAll('.v-magnetic, #dock .btn, .topbar .btn').forEach(function(b){
      b.addEventListener('pointermove', function(e){
        var r = b.getBoundingClientRect();
        var x = Math.max(-5, Math.min(5, (e.clientX - (r.left + r.width/2)) * 0.12));
        var y = Math.max(-4, Math.min(4, (e.clientY - (r.top + r.height/2)) * 0.14));
        b.style.transform = 'translate(' + x + 'px,' + y + 'px)';
      });
      b.addEventListener('pointerleave', function(){ b.style.transform = ''; });
    });
  }

  /* 截图模式：悬停预览 / 全屏二级详情 */
  var q = new URLSearchParams(location.search), shot = q.get('shot');
  if(shot){
    document.body.classList.add('shot');
    if(shot === 'prelude'){
      setTimeout(function(){ openPrelude(); }, 900);
    } else if(shot === 'real'){
      setTimeout(function(){ openReal(); }, 900);
    } else if(shot === 'cover'){
      document.body.classList.add('cover-only');
    } else if(shot === 'bh'){
      setTimeout(function(){ bhTarget = 2.2; bhNow = 2.2; bhHover = true; disperseTarget = 0.42; disperseNow = 0.42; document.body.classList.add('bh-hover'); pullToBH(1); warpRoute(.58); }, 900);
    } else if(shot === 'drag'){
      setTimeout(function(){ dragging = true; bhTarget = 1.6; bhNow = 1.6; disperseTarget = 0.58; disperseNow = 0.58; document.body.classList.add('bh-drag'); warpRoute(.58); pullToBH(.45); }, 900);
    } else if(shot === 'about'){
      setTimeout(function(){
        document.body.classList.add('about-only');
        window.scrollTo(0, 0);
        updateBHScroll();
      }, 900);
    } else if(shot === 'suck'){
      setTimeout(function(){ suckAll(); setTimeout(function(){ disperseNow = .95; bhNow = 5.0; }, 140); }, 900);
    } else if(shot === 'viewer2' || shot === 'viewer'){
      setTimeout(function(){
        openViewer('2.4', null);
      }, 800);
    } else if(shot === 'viewer1'){
      setTimeout(function(){
        openViewer('1.3', null);
      }, 800);
    } else if(shot === 'landing'){
      setTimeout(function(){
        var n = nodeEls['ch1'];
        if(!n) return;
        n.classList.add('shot-hover'); preview('ch1');
        setTimeout(function(){ n.click(); landSatellites('ch1'); }, 160);
      }, 1000);
    } else {
      var id = shot === 'hover5' ? 'ch5' : (shot === 'hover1' ? 'ch1' : 'ch2');
      setTimeout(function(){
        var n = nodeEls[id];
        if(n){ n.classList.add('shot-hover'); preview(id); }
      }, 1000);
    }
  }
})();

/* geo013：日核彩蛋卡小屏自适应（卡片不许被 mapField 顶部裁掉） */
(function(){
  function fitCoreNote(){
    var mf=document.getElementById('mapField'), sun=document.querySelector('.c-sun'), note=document.querySelector('.core-note');
    if(!mf||!sun||!note) return;
    var mr=mf.getBoundingClientRect(), sr=sun.getBoundingClientRect();
    if(!mr.height||!sr.height) return;
    var minTop=mr.top+8;
    note.style.setProperty('--coreGap','46px');
    note.style.setProperty('--coreScale','1');
    if(sr.top + note.offsetTop >= minTop) return;
    note.style.setProperty('--coreGap','14px');
    var h=note.offsetHeight||1;
    if(sr.top + note.offsetTop >= minTop) return;
    var bottom=sr.top + note.offsetTop + h;
    var s=Math.max(.50, Math.min(1, (bottom-minTop)/h));
    note.style.setProperty('--coreScale',s.toFixed(3));
  }
  var t=null;
  function schedule(){ clearTimeout(t); t=setTimeout(fitCoreNote,60); }
  window.addEventListener('resize', schedule);
  window.addEventListener('load', function(){ fitCoreNote(); setTimeout(fitCoreNote,400); });
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', fitCoreNote); else fitCoreNote();
  try{ new MutationObserver(function(){ schedule(); }).observe(document.body,{attributes:true,attributeFilter:['class']}); }catch(e){}
  setTimeout(fitCoreNote,1200);
})();
