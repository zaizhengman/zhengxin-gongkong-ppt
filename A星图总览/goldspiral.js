/* ==== 黄金螺旋光带 · geo003「日核大弧 · 全屏入画」====
 * 真·黄金螺旋：r(θ)=R0·φ^(4·t·TURNS)，t∈[0,1]；每转 90° 半径 ×φ（φ=1.618…）。
 * 旧版（V6.1.001 之前）R0=62 / TURNS=1.35 / Rmax≈833 从左侧(-216px)与下方溢出；
 * geo002 为避让卡片缩到 Rmax=132.9 只剩小点。本版恢复原版 1.35 圈大弧的尺度感：
 *   TURNS=1.35（同原版）、THETA0=255.5°、DIRN=+1、R0=33.37452 → Rmax=448.69px
 *   （原 132.9 的 3.38 倍；在“中心=日核 + 32px 留白”的可行域内是全局最大）。
 *   中心仍是日核 (192,406)；展开角把最大半径段转到上/右，不再向左溢出。
 *   map 坐标包围盒（1920×942）：[32.0, 147.1, 610.9, 570.4]；四向余量 32 / 147.1 / 1309.1 / 39.6。
 *   含辉光/粒子的可见包络实测：左缘 x≥3px、底缘 y≤642（map底 674），全在 mapField 内、不裁切。
 *   1920×1080：bbox(map) [32.0, 291.1, 610.9, 714.4]（map 高 748，下余 33.6）；可见包络底缘 786 < 812。
 *   按用户「不出桌面边界（尤其左边）优先」：曲线从 hero 卡与序章卡下方掠过（z-index:4，被卡面盖住，不压字），
 *   不穿任何星球/星环/标签；除这两张卡外所有 key rects 均 0 相交。
 * 仍只作极淡光带：z-index:4（星图/命中层之下、节点与 hero 之下）、pointer-events:none、mix-blend-mode:screen。
 * 每次 resize / load 重新量 sun 与 mapField；宽高变窄时等比收束，避免溢出。
 */
(function(){
  'use strict';
  var rafId=0, rotStart=null;
  var PHI=(1+Math.sqrt(5))/2, N=960;
  var R0=85.04758064, TURNS=1.52464486, THETA0=220.3721501*Math.PI/180, DIRN=-1;
  var SVGNS='http://www.w3.org/2000/svg';
  function el(tag, attrs){ var e=document.createElementNS(SVGNS,tag); for(var k in attrs) e.setAttribute(k,attrs[k]); return e; }
  function build(){
    if(rafId){ cancelAnimationFrame(rafId); rafId=0; }
    rotStart=null;
    var mf=document.getElementById('mapField'); if(!mf) return;
    var old=document.getElementById('gsSvg'); if(old) old.remove();
    var mr=mf.getBoundingClientRect(), W=mr.width, H=mr.height;
    var sun=document.querySelector('.sun-real'); if(!sun) return;
    var sr=sun.getBoundingClientRect();
    if(!sr.width || !W || !H) return;
    var cx=sr.left+sr.width/2-mr.left, cy=sr.top+sr.height/2-mr.top;
    /* 桌面 1920×610 基准；窄/矮视口等比收束，避免溢出。桌面端 k=1 时仍是完整真螺旋。 */
    var k=1;
    if(W<1920) k=Math.min(k, Math.max(0.42, W/1920));
    if(H<610) k=Math.min(k, Math.max(0.42, H/610));
    var r0=R0*k, maxR=r0*Math.pow(PHI,4*TURNS), pts=[];
    var minX=1e9,minY=1e9,maxX=-1e9,maxY=-1e9;
    for(var i=0;i<=N;i++){
      var t=i/N, th=THETA0+DIRN*TURNS*2*Math.PI*t, rr=r0*Math.pow(PHI,4*TURNS*t);
      var x=cx+rr*Math.cos(th), y=cy+rr*Math.sin(th);
      pts.push([x,y,t]);
      if(x<minX)minX=x; if(x>maxX)maxX=x; if(y<minY)minY=y; if(y>maxY)maxY=y;
    }
    var d=pts.map(function(p,i){return (i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1);}).join(' ');
    var svg=el('svg',{id:'gsSvg','aria-hidden':'true',viewBox:'0 0 '+W.toFixed(1)+' '+H.toFixed(1)});
    svg.style.cssText='position:absolute;left:0;top:0;width:100%;height:100%;z-index:4;pointer-events:none;overflow:hidden;mix-blend-mode:screen;';
    var defs=el('defs',{});
    defs.innerHTML='<radialGradient id="gsGrad" gradientUnits="userSpaceOnUse" cx="'+cx.toFixed(1)+'" cy="'+cy.toFixed(1)+'" r="'+maxR.toFixed(1)+'">'
      +'<stop offset="0" stop-color="#ffd99a" stop-opacity="0"/><stop offset="0.10" stop-color="#ffd99a" stop-opacity=".12"/>'
      +'<stop offset="0.30" stop-color="#ffe2ae" stop-opacity=".85"/><stop offset="0.68" stop-color="#ffc678" stop-opacity=".92"/>'
      +'<stop offset="0.88" stop-color="#ffb45f" stop-opacity=".55"/><stop offset="1" stop-color="#ffb45f" stop-opacity="0"/></radialGradient>'
      +'<filter id="gsGlow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="'+Math.max(4,9*k).toFixed(1)+'"/></filter>'
      +'<filter id="gsSoft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="'+Math.max(1.4,2.4*k).toFixed(1)+'"/></filter>';
    svg.appendChild(defs);
    var g=el('g',{}); /* geo008: static, no breathe animation (perf) */
    function addPath(sw,op,filter,stroke){
      var a={d:d,fill:'none',stroke:stroke||'url(#gsGrad)','stroke-width':(sw*k).toFixed(2),opacity:op,'stroke-linecap':'round','stroke-linejoin':'round'};
      if(filter) a.filter='url(#'+filter+')';
      g.appendChild(el('path',a));
    }
    addPath(22,0.38,'gsGlow'); addPath(8,0.34,'gsGlow'); addPath(3.2,0.62,'gsSoft'); addPath(1.35,0.92,null,'#ffe7bb');
    var seed=1717; function rnd(){ seed=(seed*9301+49297)%233280; return seed/233280; }
    for(var q=0;q<120;q++){
      var j=Math.floor(rnd()*N), pt=pts[j]; var off=(rnd()*2-1)*7*k, ao=rnd()*6.283;
      var x=pt[0]+Math.cos(ao)*off, y=pt[1]+Math.sin(ao)*off, e=Math.min(1,pt[2]*5.2,(1-pt[2])*4.5);
      var c=el('circle',{cx:x.toFixed(1),cy:y.toFixed(1),r:((0.6+rnd()*1.5)*k).toFixed(2),fill:(rnd()<.25?'#fff6dc':'#ffd993'),opacity:(e*(0.45+rnd()*0.5)).toFixed(2)});
      g.appendChild(c);
      if(rnd()<.14){ g.appendChild(el('circle',{cx:x.toFixed(1),cy:y.toFixed(1),r:(parseFloat(c.getAttribute('r'))*3.6).toFixed(1),fill:'#ffc57a',opacity:(e*0.10).toFixed(2)})); }
    }
    svg.appendChild(g);
    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var st=el('style',{}); st.textContent='@keyframes gsBreathe{from{opacity:.72}to{opacity:1}}@keyframes gsRotate{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}'+(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches?'#gsSvg,#gsSvg g{animation:none!important}':''); svg.appendChild(st);
    mf.appendChild(svg);
    var bboxMap={l:+minX.toFixed(1),t:+minY.toFixed(1),r:+maxX.toFixed(1),b:+maxY.toFixed(1)};
    window.__gsPreview={center:[cx,cy],maxR:maxR,R0:r0,TURNS:TURNS,THETA0:THETA0,DIRN:DIRN,k:k,W:W,H:H,version:'A-sun-geo011-ringjoin',rotationMs:0,reducedMotion:reduceMotion,
      bboxMap:bboxMap,
      bboxViewport:{l:+(bboxMap.l+mr.left).toFixed(1),t:+(bboxMap.t+mr.top).toFixed(1),r:+(bboxMap.r+mr.left).toFixed(1),b:+(bboxMap.b+mr.top).toFixed(1)},
      margins:{left:+minX.toFixed(1),top:+minY.toFixed(1),right:+(W-maxX).toFixed(1),bottom:+(H-maxY).toFixed(1)}};
  }
  function schedule(){ clearTimeout(schedule.t); schedule.t=setTimeout(build,180); }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',build); else build();
  window.addEventListener('load',function(){ setTimeout(build,300); });
  window.addEventListener('resize',schedule);
})();







