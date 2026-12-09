/* =========================================================
   3D 도심 속 포켓 갓 · Pocket City God 3D
   Three.js 로컬 번들(three.min.js) 사용 · 외부 CDN 없음
   ========================================================= */
(function () {
  'use strict';

  var THREE = window.THREE;
  var loadEl = document.getElementById('load');
  if (!THREE) {
    loadEl.innerHTML = '<div class="t">3D 라이브러리를 불러오지 못했어요</div><div class="s">잠시 후 다시 열어 주세요</div>';
    return;
  }

  /* ---------- 작은 도우미들 ---------- */
  function rnd(a, b) { if (b === undefined) { b = a; a = 0; } return a + Math.random() * (b - a); }
  function ri(a, b) { return Math.floor(rnd(a, b + 1)); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function damp(a, b, l, dt) { return lerp(a, b, 1 - Math.exp(-l * dt)); }
  function T() { return performance.now() / 1000; }

  var matCache = {};
  function M(color, o) {
    o = o || {};
    var rough = o.rough === undefined ? 0.82 : o.rough;
    var metal = o.metal || 0;
    var key = color + '|' + rough + '|' + metal + '|' + (o.emissive || '') + '|' + (o.ei || 0) + '|' +
      (o.op === undefined ? 1 : o.op) + '|' + (o.flat ? 'f' : '');
    if (matCache[key]) return matCache[key];
    var m = new THREE.MeshStandardMaterial({ color: color, roughness: rough, metalness: metal });
    if (o.flat) m.flatShading = true;
    if (o.emissive) { m.emissive = new THREE.Color(o.emissive); m.emissiveIntensity = o.ei === undefined ? 1 : o.ei; }
    if (o.op !== undefined && o.op < 1) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
    matCache[key] = m;
    return m;
  }

  function mesh(geo, material, x, y, z, cast) {
    var m = new THREE.Mesh(geo, material);
    m.position.set(x || 0, y || 0, z || 0);
    m.castShadow = cast !== false;
    m.receiveShadow = false;
    return m;
  }
  function box(w, h, d, color, o) { return mesh(new THREE.BoxGeometry(w, h, d), M(color, o)); }
  function cyl(rt, rb, h, seg, color, o) { return mesh(new THREE.CylinderGeometry(rt, rb, h, seg), M(color, o)); }
  function sph(r, color, o, sx, sy, sz) {
    var m = mesh(new THREE.SphereGeometry(r, 18, 14), M(color, o));
    m.scale.set(sx === undefined ? 1 : sx, sy === undefined ? 1 : sy, sz === undefined ? 1 : sz);
    return m;
  }
  function cone(r, h, seg, color, o) { return mesh(new THREE.ConeGeometry(r, h, seg), M(color, o)); }

  /* ---------- 캔버스 텍스처 ---------- */
  function canvasTex(w, h, draw, repeat) {
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    var x = c.getContext('2d');
    draw(x, w, h);
    var t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding;
    t.anisotropy = 4;
    if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
    return t;
  }

  /* 아이콘 텍스처(파티클·표정용) */
  var iconCache = {};
  function shapeStar(ctx, cx, cy, r, n, inner, rot) {
    ctx.beginPath();
    for (var i = 0; i < n * 2; i++) {
      var rr = i % 2 ? r * inner : r;
      var a = (Math.PI * i) / n + (rot || 0);
      var px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill();
  }
  function iconTex(kind) {
    if (iconCache[kind]) return iconCache[kind];
    var t = canvasTex(96, 96, function (x, w, h) {
      x.clearRect(0, 0, w, h);
      x.lineJoin = 'round'; x.lineCap = 'round';
      if (kind === 'drop' || kind === 'splash') {
        var g = x.createRadialGradient(38, 52, 4, 48, 56, 42);
        g.addColorStop(0, '#f2fbff'); g.addColorStop(0.45, '#9fdcff'); g.addColorStop(1, '#2f9fe0');
        x.fillStyle = g;
        x.beginPath(); x.ellipse(48, 54, 33, 34, 0, 0, 7); x.fill();
        x.fillStyle = '#8fd6ff';
        x.beginPath();
        x.moveTo(48, 8);
        x.bezierCurveTo(58, 28, 61, 32, 61, 34);
        x.lineTo(35, 34);
        x.bezierCurveTo(38, 28, 44, 22, 48, 8);
        x.fill();
        x.fillStyle = 'rgba(255,255,255,.8)';
        x.beginPath(); x.ellipse(37, 48, 9, 11, -0.4, 0, 7); x.fill();
      } else if (kind === 'spark' || kind === 'sparkle') {
        x.fillStyle = '#fff6a8';
        shapeStar(x, 48, 48, 40, 4, 0.22, 0);
        x.fillStyle = '#ffffff';
        shapeStar(x, 48, 48, 20, 4, 0.2, 0);
        x.fillStyle = 'rgba(255,220,90,.75)';
        shapeStar(x, 48, 48, 46, 8, 0.35, 0.2);
      } else if (kind === 'star') {
        x.fillStyle = '#ffd84a';
        shapeStar(x, 48, 46, 40, 5, 0.45, -Math.PI / 2);
        x.strokeStyle = '#f0a800'; x.lineWidth = 3; x.stroke();
      } else if (kind === 'heart') {
        x.fillStyle = '#ff6f96';
        x.beginPath();
        x.moveTo(48, 82);
        x.bezierCurveTo(10, 56, 12, 22, 34, 18);
        x.bezierCurveTo(44, 16, 48, 26, 48, 30);
        x.bezierCurveTo(48, 26, 52, 16, 62, 18);
        x.bezierCurveTo(84, 22, 86, 56, 48, 82);
        x.fill();
        x.fillStyle = 'rgba(255,255,255,.55)';
        x.beginPath(); x.ellipse(33, 36, 7, 5, -0.6, 0, 7); x.fill();
      } else if (kind === 'fire') {
        var fg = x.createLinearGradient(0, 10, 0, 90);
        fg.addColorStop(0, '#fff4a8'); fg.addColorStop(0.45, '#ffb02e'); fg.addColorStop(1, '#ff3d2e');
        x.fillStyle = fg;
        x.beginPath();
        x.moveTo(48, 6);
        x.bezierCurveTo(62, 30, 82, 44, 74, 64);
        x.bezierCurveTo(70, 84, 26, 88, 22, 62);
        x.bezierCurveTo(18, 44, 36, 38, 44, 20);
        x.closePath(); x.fill();
        x.fillStyle = 'rgba(255,255,255,.8)';
        x.beginPath(); x.ellipse(48, 62, 10, 14, 0, 0, 7); x.fill();
      } else if (kind === 'smoke') {
        x.fillStyle = 'rgba(225,225,235,.8)';
        x.beginPath(); x.arc(40, 56, 20, 0, 7); x.arc(62, 48, 14, 0, 7); x.arc(56, 68, 13, 0, 7); x.fill();
      } else if (kind === 'coin') {
        x.fillStyle = '#f2b31c';
        x.beginPath(); x.arc(48, 48, 38, 0, 7); x.fill();
        x.fillStyle = '#ffe27a';
        x.beginPath(); x.arc(48, 48, 32, 0, 7); x.fill();
        x.fillStyle = '#a86c00';
        x.font = '900 46px "Noto Sans KR", Arial, sans-serif';
        x.textAlign = 'center'; x.textBaseline = 'middle';
        x.fillText('\u20A9', 48, 52);
      } else if (kind === 'won') {
        x.fillStyle = '#2a2340';
        x.font = '900 76px "Noto Sans KR", Arial, sans-serif';
        x.textAlign = 'center'; x.textBaseline = 'middle';
        x.fillText('\u20A9', 48, 52);
      } else if (kind === 'note') {
        x.fillStyle = '#6f5bd6';
        x.font = '900 76px Arial, sans-serif';
        x.textAlign = 'center'; x.textBaseline = 'middle';
        x.fillText('\u266A', 48, 50);
      } else if (kind === 'zzz') {
        x.fillStyle = '#5b4fa8';
        x.font = '900 54px Arial, sans-serif';
        x.textAlign = 'center'; x.textBaseline = 'middle';
        x.fillText('Z', 60, 56); x.font = '900 34px Arial'; x.fillText('z', 30, 30);
      } else if (kind === 'sweat') {
        x.fillStyle = '#8fd8ff';
        x.beginPath(); x.moveTo(48, 12); x.bezierCurveTo(66, 42, 74, 54, 74, 62);
        x.arc(48, 62, 26, 0, Math.PI, false); x.bezierCurveTo(22, 54, 30, 42, 48, 12);
        x.fill();
      } else if (kind === 'angry') {
        x.strokeStyle = '#ff4d5e'; x.lineWidth = 11;
        x.beginPath(); x.moveTo(22, 22); x.lineTo(46, 46); x.lineTo(22, 70); x.stroke();
        x.beginPath(); x.moveTo(74, 22); x.lineTo(50, 46); x.lineTo(74, 70); x.stroke();
      } else if (kind === 'excl') {
        x.fillStyle = '#ff5566';
        x.fillRect(40, 12, 16, 48);
        x.beginPath(); x.arc(48, 78, 9, 0, 7); x.fill();
      } else if (kind === 'ring') {
        x.strokeStyle = '#ffffff'; x.lineWidth = 10;
        x.beginPath(); x.arc(48, 48, 34, 0, 7); x.stroke();
      } else if (kind === 'cup') {
        x.fillStyle = '#fdf7ee';
        x.beginPath(); x.moveTo(24, 26); x.lineTo(72, 26); x.lineTo(66, 80); x.lineTo(30, 80); x.closePath(); x.fill();
        x.fillStyle = '#7a4a2a';
        x.beginPath(); x.ellipse(48, 27, 24, 7, 0, 0, 7); x.fill();
        x.strokeStyle = '#fdf7ee'; x.lineWidth = 8;
        x.beginPath(); x.arc(74, 46, 13, -1.2, 1.2); x.stroke();
      } else if (kind === 'bowl') {
        x.fillStyle = '#e8563f';
        x.beginPath(); x.ellipse(48, 42, 38, 12, 0, 0, 7); x.fill();
        x.fillStyle = '#c8432f';
        x.beginPath(); x.moveTo(12, 42); x.quadraticCurveTo(48, 96, 84, 42); x.closePath(); x.fill();
        x.fillStyle = '#ffe9c9';
        x.beginPath(); x.ellipse(48, 42, 26, 7, 0, 0, 7); x.fill();
      } else if (kind === 'apple') {
        x.fillStyle = '#e5423c';
        x.beginPath(); x.arc(48, 56, 28, 0, 7); x.fill();
        x.fillStyle = '#6bbf4a';
        x.beginPath(); x.ellipse(62, 24, 12, 6, -0.6, 0, 7); x.fill();
        x.strokeStyle = '#7a5230'; x.lineWidth = 4;
        x.beginPath(); x.moveTo(48, 32); x.lineTo(48, 20); x.stroke();
      } else if (kind === 'soda') {
        x.fillStyle = '#f4f4f4';
        x.fillRect(32, 22, 32, 60);
        x.fillStyle = '#e8433a';
        x.fillRect(32, 40, 32, 18);
        x.fillStyle = '#c9c9c9';
        x.fillRect(32, 18, 32, 6);
      } else if (kind === 'glint') {
        x.fillStyle = 'rgba(255,255,255,.95)';
        shapeStar(x, 48, 48, 34, 4, 0.12, 0);
        x.fillStyle = 'rgba(255,240,150,.9)';
        shapeStar(x, 48, 48, 22, 4, 0.14, 0.4);
      }
    });
    iconCache[kind] = t;
    return t;
  }
  function icon(kind, size) {
    var s = new THREE.Sprite(new THREE.SpriteMaterial({
      map: iconTex(kind), transparent: true, depthWrite: false, depthTest: true
    }));
    s.scale.set(size, size, 1);
    return s;
  }

  /* =========================================================
     렌더러 · 씬 · 카메라
     ========================================================= */
  var canvas = document.getElementById('scene');
  var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
  var DPR_CAP = 1.75;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, DPR_CAP));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputEncoding = THREE.sRGBEncoding;

  var scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xcfe9ff, 60, 160);

  var camera = new THREE.PerspectiveCamera(55, 1, 0.4, 300);

  /* 하늘 돔 */
  var skyUniforms = {
    topC: { value: new THREE.Color(0x4aa8e8) },
    botC: { value: new THREE.Color(0xdff3ff) },
    sunC: { value: new THREE.Color(0xffe6a8) },
    sunAmt: { value: 0.55 },
    sunDir: { value: new THREE.Vector3(-0.5, 0.75, 0.45).normalize() }
  };
  var skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(150, 28, 18),
    new THREE.ShaderMaterial({
      uniforms: skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: [
        'uniform vec3 topC; uniform vec3 botC; uniform vec3 sunC; uniform float sunAmt; uniform vec3 sunDir;',
        'varying vec3 vP;',
        'void main(){',
        '  vec3 d = normalize(vP);',
        '  float h = clamp(d.y * 0.5 + 0.5, 0.0, 1.0);',
        '  vec3 c = mix(botC, topC, pow(h, 0.9));',
        '  float g = pow(max(dot(d, normalize(sunDir)), 0.0), 6.0);',
        '  c += sunC * g * sunAmt;',
        '  gl_FragColor = vec4(c, 1.0);',
        '}'
      ].join('\n')
    })
  );
  skyDome.frustumCulled = false;
  scene.add(skyDome);

  /* 조명 */
  var hemi = new THREE.HemisphereLight(0xe8f6ff, 0x8f8674, 0.52);
  scene.add(hemi);
  var sunLight = new THREE.DirectionalLight(0xfff3da, 0.95);
  sunLight.position.set(-16, 27, 18);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.width = 1024;
  sunLight.shadow.mapSize.height = 1024;
  var sc = sunLight.shadow.camera;
  sc.left = -22; sc.right = 22; sc.top = 22; sc.bottom = -22; sc.near = 1; sc.far = 90;
  sunLight.shadow.bias = -0.0012;
  sunLight.shadow.normalBias = 0.035;
  scene.add(sunLight);
  scene.add(sunLight.target);
  var ambient = new THREE.AmbientLight(0xffffff, 0.13);
  scene.add(ambient);

  /* 해 · 달 */
  var glowTex = canvasTex(128, 128, function (x, w, h) {
    var g = x.createRadialGradient(64, 64, 4, 64, 64, 62);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.25, 'rgba(255,240,170,0.95)');
    g.addColorStop(0.55, 'rgba(255,220,120,0.35)');
    g.addColorStop(1, 'rgba(255,220,120,0)');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
  });
  function makeGlow(color, size, tex, opacity) {
    var s = new THREE.Sprite(new THREE.SpriteMaterial({
      map: tex || glowTex, color: color || 0xffffff, transparent: true,
      depthWrite: false, depthTest: false, opacity: opacity === undefined ? 1 : opacity, blending: THREE.AdditiveBlending
    }));
    s.scale.set(size, size, 1);
    return s;
  }
  var sunGroup = new THREE.Group();
  var sunCore = new THREE.Mesh(new THREE.SphereGeometry(2.6, 16, 12), new THREE.MeshBasicMaterial({ color: 0xfff2b0, fog: false }));
  var sunHalo = makeGlow(0xffe08a, 20);
  sunGroup.add(sunCore); sunGroup.add(sunHalo);
  sunGroup.position.set(-42, 46, -80);
  scene.add(sunGroup);

  var moonGroup = new THREE.Group();
  var moonCore = new THREE.Mesh(new THREE.SphereGeometry(2.2, 16, 12), new THREE.MeshBasicMaterial({ color: 0xf4f1d8, fog: false }));
  var moonHalo = makeGlow(0xbcd4ff, 15, null, 0.75);
  moonGroup.add(moonCore); moonGroup.add(moonHalo);
  moonGroup.position.set(38, 40, -78);
  moonGroup.visible = false;
  scene.add(moonGroup);

  /* 별 */
  var starGeo = new THREE.BufferGeometry();
  var starPos = [];
  for (var si = 0; si < 240; si++) {
    var a = rnd(0, Math.PI * 2), e = rnd(0.12, 1.35), rr = 130;
    starPos.push(Math.cos(a) * Math.cos(e) * rr, Math.sin(e) * rr * 0.9 + 4, Math.sin(a) * Math.cos(e) * rr);
  }
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3));
  var starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 1.5, transparent: true, opacity: 0, depthWrite: false, fog: false, sizeAttenuation: true });
  var stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  /* =========================================================
     도시 무대 (바닥 · 도로 · 건물 · 상가)
     ========================================================= */
  var world = new THREE.Group();
  scene.add(world);

  function shade(hex, pct) {
    var c = new THREE.Color(hex);
    c.offsetHSL(0, 0, pct / 100);
    return '#' + c.getHexString();
  }

  var asphaltTex = canvasTex(128, 128, function (x, w, h) {
    x.fillStyle = '#4d4f5c'; x.fillRect(0, 0, w, h);
    for (var i = 0; i < 700; i++) {
      x.fillStyle = 'rgba(255,255,255,' + rnd(0.015, 0.06).toFixed(3) + ')';
      x.fillRect(rnd(0, w), rnd(0, h), rnd(1, 2.4), rnd(1, 2.4));
    }
    for (var j = 0; j < 120; j++) {
      x.fillStyle = 'rgba(0,0,0,' + rnd(0.03, 0.09).toFixed(3) + ')';
      x.fillRect(rnd(0, w), rnd(0, h), rnd(1, 3), rnd(1, 3));
    }
  }, true);
  asphaltTex.repeat.set(26, 8);

  var tileTex = canvasTex(128, 128, function (x, w, h) {
    x.fillStyle = '#ded7c8'; x.fillRect(0, 0, w, h);
    x.strokeStyle = '#c6beac'; x.lineWidth = 3;
    x.strokeRect(0, 0, w, h);
    x.strokeStyle = 'rgba(198,190,172,0.7)'; x.lineWidth = 1.5;
    x.beginPath(); x.moveTo(w / 2, 0); x.lineTo(w / 2, h); x.stroke();
    for (var i = 0; i < 90; i++) {
      x.fillStyle = 'rgba(150,140,120,' + rnd(0.03, 0.09).toFixed(3) + ')';
      x.fillRect(rnd(0, w), rnd(0, h), rnd(1, 4), rnd(1, 4));
    }
  }, true);
  tileTex.repeat.set(56, 11);

  /* 도로 */
  var road = new THREE.Mesh(
    new THREE.PlaneGeometry(150, 11),
    new THREE.MeshStandardMaterial({ map: asphaltTex, color: 0xffffff, roughness: 0.96, metalness: 0 })
  );
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0.004, -7.5);
  road.receiveShadow = true;
  world.add(road);

  /* 보도 */
  var baseGround = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), M('#8d8676', { rough: 1 }));
  baseGround.rotation.x = -Math.PI / 2;
  baseGround.position.set(0, -0.06, 0);
  baseGround.receiveShadow = true;
  world.add(baseGround);

  var sidewalk = new THREE.Mesh(
    new THREE.BoxGeometry(120, 0.24, 46),
    new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.92, metalness: 0 })
  );
  sidewalk.position.set(0, 0.12, 20.8);
  sidewalk.receiveShadow = true;
  world.add(sidewalk);

  /* 연석 */
  var curb = new THREE.Mesh(new THREE.BoxGeometry(120, 0.34, 0.42), M('#cfc8b8', { rough: 0.9 }));
  curb.position.set(0, 0.17, -1.85);
  curb.receiveShadow = true;
  world.add(curb);

  /* 중앙선 */
  for (var li = 0; li < 2; li++) {
    var line = new THREE.Mesh(new THREE.BoxGeometry(150, 0.02, 0.16), M('#e8c14a', { rough: 0.8 }));
    line.position.set(0, 0.02, -7.5 + (li ? 0.24 : -0.24));
    line.receiveShadow = true;
    world.add(line);
  }

  /* 횡단보도 (x 1.2 ~ 5.2) */
  for (var ci = 0; ci < 7; ci++) {
    var stripe = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.03, 8.4), M('#f2f0e6', { rough: 0.85 }));
    stripe.position.set(1.35 + ci * 1.12, 0.03, -7.2);
    stripe.receiveShadow = true;
    world.add(stripe);
  }
  /* 정지선 */
  var stopLine = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.03, 4.2), M('#f2f0e6', { rough: 0.85 }));
  stopLine.position.set(6.0, 0.03, -4.9);
  world.add(stopLine);

  /* 공원 잔디 */
  var grass = new THREE.Mesh(new THREE.BoxGeometry(9.5, 0.06, 3.4), M('#7ecb63', { rough: 0.95 }));
  grass.position.set(-7.0, 0.27, 7.0);
  grass.receiveShadow = true;
  world.add(grass);

  /* ---------- 파사드 텍스처 ---------- */
  function facadeTex(base, win, rows, cols, litRatio) {
    var W = 160, H = 320;
    var map = canvasTex(W, H, function (x, w, h) {
      var g = x.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, shade(base, 6)); g.addColorStop(1, shade(base, -8));
      x.fillStyle = g; x.fillRect(0, 0, w, h);
      var mx = 12, my = 14;
      var cw = (w - mx * 2) / cols, ch = (h - 78 - my) / rows;
      for (var r = 0; r < rows; r++) {
        for (var c = 0; c < cols; c++) {
          var wx = mx + c * cw + cw * 0.16, wy = my + r * ch + ch * 0.18;
          var ww = cw * 0.68, wh = ch * 0.62;
          x.fillStyle = 'rgba(0,0,0,0.18)';
          x.fillRect(wx - 2, wy - 2, ww + 4, wh + 4);
          var wg = x.createLinearGradient(wx, wy, wx + ww, wy + wh);
          wg.addColorStop(0, shade(win, -18)); wg.addColorStop(0.5, win); wg.addColorStop(1, shade(win, -28));
          x.fillStyle = wg;
          x.fillRect(wx, wy, ww, wh);
          x.strokeStyle = 'rgba(255,255,255,0.85)'; x.lineWidth = 2;
          x.strokeRect(wx, wy, ww, wh);
          x.fillStyle = 'rgba(255,255,255,0.55)';
          x.fillRect(wx + ww * 0.12, wy + wh * 0.12, ww * 0.22, wh * 0.55);
          x.fillStyle = 'rgba(255,255,255,0.28)';
          x.fillRect(wx + ww * 0.42, wy + wh * 0.12, ww * 0.12, wh * 0.55);
          if (r % 2 === 0) {
            x.fillStyle = 'rgba(255,255,255,0.28)';
            x.fillRect(wx - 3, wy + wh + 1, ww + 6, 3);
          }
        }
      }
      /* 1층 상가 띠 */
      x.fillStyle = shade(base, -18);
      x.fillRect(0, h - 74, w, 74);
      x.fillStyle = 'rgba(255,255,255,0.10)';
      x.fillRect(0, h - 74, w, 4);
    });
    var emi = canvasTex(W, H, function (x, w, h) {
      x.fillStyle = '#000'; x.fillRect(0, 0, w, h);
      var mx = 12, my = 14;
      var cw = (w - mx * 2) / cols, ch = (h - 78 - my) / rows;
      for (var r = 0; r < rows; r++) {
        for (var c = 0; c < cols; c++) {
          if (Math.random() > litRatio) continue;
          var wx = mx + c * cw + cw * 0.16, wy = my + r * ch + ch * 0.18;
          var ww = cw * 0.68, wh = ch * 0.62;
          var wg = x.createLinearGradient(wx, wy, wx, wy + wh);
          wg.addColorStop(0, 'rgba(255,226,150,0.95)');
          wg.addColorStop(1, 'rgba(255,183,90,0.8)');
          x.fillStyle = wg; x.fillRect(wx, wy, ww, wh);
          x.fillStyle = 'rgba(255,240,200,0.5)';
          x.fillRect(wx + ww * 0.1, wy + wh * 0.15, ww * 0.25, wh * 0.6);
        }
      }
    });
    return { map: map, emi: emi };
  }

  /* ---------- 간판 텍스처 ---------- */
  function signTex(text, bg, fg, glow, vertical) {
    var W = vertical ? 96 : 320, H = vertical ? 320 : 110;
    return canvasTex(W, H, function (x, w, h) {
      x.fillStyle = bg; x.fillRect(0, 0, w, h);
      x.strokeStyle = 'rgba(255,255,255,0.75)'; x.lineWidth = 5;
      x.strokeRect(3, 3, w - 6, h - 6);
      x.fillStyle = fg;
      x.textAlign = 'center'; x.textBaseline = 'middle';
      if (glow) { x.shadowColor = glow; x.shadowBlur = 18; }
      if (vertical) {
        x.font = '900 58px "Noto Sans KR","NanumGothic",Arial,sans-serif';
        var chars = text.split('');
        var step = (h - 46) / chars.length;
        for (var i = 0; i < chars.length; i++) x.fillText(chars[i], w / 2, 24 + step * (i + 0.5));
      } else {
        x.font = '900 ' + Math.min(64, Math.floor(w / Math.max(2, text.length) * 1.45)) + 'px "Noto Sans KR","NanumGothic",Arial,sans-serif';
        x.fillText(text, w / 2, h / 2 + 4);
      }
    });
  }

  var litMats = [];   /* 밤에 창문 불빛이 켜지는 재질 */
  var lampMats = [];  /* 가로등 재질 */
  var shopGlows = [];

  /* ---------- 건물 ---------- */
  function building(cfg) {
    var x = cfg.x, w = cfg.w, d = cfg.d, h = cfg.h;
    var frontZ = -13.0;
    var tex = facadeTex(cfg.base, cfg.win || '#8fcfe8', cfg.rows || 6, cfg.cols || 5, cfg.lit === undefined ? 0.55 : cfg.lit);
    var frontMat = new THREE.MeshStandardMaterial({
      map: tex.map, emissiveMap: tex.emi, emissive: new THREE.Color(0xffc98a),
      emissiveIntensity: 0, roughness: 0.86, metalness: 0
    });
    litMats.push(frontMat);
    var sideMat = M(shade(cfg.base, -13), { rough: 0.9 });
    var roofMat = M(shade(cfg.base, -24), { rough: 0.95 });
    var b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [sideMat, sideMat, roofMat, roofMat, frontMat, sideMat]);
    b.position.set(x, h / 2 + 0.2, frontZ - d / 2);
    b.castShadow = true; b.receiveShadow = true;
    world.add(b);

    /* 옥상 물탱크 · 에어컨 · 안테나 */
    var roofY = 0.2 + h;
    var tank = cyl(0.9, 0.9, 1.6, 10, '#c9c6bd', { rough: 0.9 });
    tank.position.set(x + w * 0.22, roofY + 0.8, frontZ - d * 0.55);
    world.add(tank);
    var tankTop = cyl(0.95, 0.95, 0.16, 10, '#a8a49b', { rough: 0.9 });
    tankTop.position.set(tank.position.x, roofY + 1.66, tank.position.z);
    world.add(tankTop);
    for (var ai = 0; ai < 2; ai++) {
      var ac = box(1.1, 0.75, 1.1, '#dcd8cf', { rough: 0.85 });
      ac.position.set(x - w * 0.18 + ai * 1.5, roofY + 0.4, frontZ - d * 0.35 - ai * 1.4);
      world.add(ac);
    }
    var ant = cyl(0.045, 0.045, 3.2, 5, '#8f8b84', { rough: 0.7 });
    ant.position.set(x - w * 0.3, roofY + 1.6, frontZ - d * 0.8);
    world.add(ant);

    /* 파라펫 */
    var par = box(w + 0.2, 0.35, 0.3, shade(cfg.base, -20), { rough: 0.9 });
    par.position.set(x, roofY + 0.1, frontZ + 0.05);
    world.add(par);

    /* 1층 쇼윈도 */
    var glassMat = new THREE.MeshStandardMaterial({
      color: 0x2b3a55, roughness: 0.18, metalness: 0.35,
      emissive: new THREE.Color(0xffdca0), emissiveIntensity: 0.08
    });
    shopGlows.push(glassMat);
    var glass = new THREE.Mesh(new THREE.BoxGeometry(w * 0.8, 2.5, 0.18), glassMat);
    glass.position.set(x, 1.55, frontZ + 0.12);
    world.add(glass);
    /* 창틀 */
    var frame = box(w * 0.82, 0.16, 0.26, '#f0ece2', { rough: 0.7 });
    frame.position.set(x, 2.85, frontZ + 0.14);
    world.add(frame);
    var frame2 = box(w * 0.82, 0.16, 0.26, '#f0ece2', { rough: 0.7 });
    frame2.position.set(x, 0.36, frontZ + 0.14);
    world.add(frame2);
    for (var fi = 0; fi < 3; fi++) {
      var mull = box(0.12, 2.5, 0.22, '#e7e2d6', { rough: 0.7 });
      mull.position.set(x - w * 0.4 + (w * 0.8 / 3) * (fi + 0.5) * 0.999, 1.55, frontZ + 0.16);
      world.add(mull);
    }
    /* 출입문 손잡이 */
    var handle = box(0.05, 0.9, 0.08, '#d8c27a', { rough: 0.4, metal: 0.6 });
    handle.position.set(x + w * 0.12, 1.5, frontZ + 0.25);
    world.add(handle);

    /* 어닝 */
    if (cfg.awning !== false) {
      var awnTex = canvasTex(128, 64, function (g2, ww, hh) {
        var c1 = cfg.awning[0], c2 = cfg.awning[1];
        for (var s = 0; s < 8; s++) {
          g2.fillStyle = s % 2 ? c1 : c2;
          g2.fillRect((ww / 8) * s, 0, ww / 8, hh);
        }
        g2.fillStyle = 'rgba(0,0,0,0.10)';
        g2.fillRect(0, hh - 8, ww, 8);
      }, true);
      var awn = new THREE.Mesh(new THREE.BoxGeometry(w * 0.84, 0.15, 2.0),
        new THREE.MeshStandardMaterial({ map: awnTex, roughness: 0.9 }));
      awn.position.set(x, 3.12, frontZ + 0.95);
      awn.rotation.x = -0.16;
      awn.castShadow = true;
      world.add(awn);
      /* 어닝 물결 끝 */
      var val = new THREE.Mesh(new THREE.BoxGeometry(w * 0.84, 0.34, 0.1), M(cfg.awning[1], { rough: 0.9 }));
      val.position.set(x, 2.9, frontZ + 1.9);
      world.add(val);
    }

    /* 간판 */
    if (cfg.sign) {
      var st = signTex(cfg.sign, cfg.signBg || '#241c3a', cfg.signFg || '#fff3a8', cfg.signGlow || '#ffd166', false);
      var signMat = new THREE.MeshBasicMaterial({ map: st, transparent: false });
      var board = new THREE.Mesh(new THREE.BoxGeometry(w * 0.78, 1.0, 0.16), [
        M('#2a2340'), M('#2a2340'), M('#2a2340'), M('#2a2340'), signMat, M('#2a2340')
      ]);
      board.position.set(x, 4.15, frontZ + 0.16);
      world.add(board);
      var glowS = makeGlow(cfg.signGlow || 0xffd166, 4.6, null, 0.30);
      glowS.position.set(x, 4.15, frontZ + 0.3);
      world.add(glowS);

      /* 세로 네온 */
      var vt = signTex(cfg.sign, '#141024', cfg.signFg || '#fff3a8', cfg.signGlow || '#ffd166', true);
      var vMat = new THREE.MeshBasicMaterial({ map: vt });
      var vBoard = new THREE.Mesh(new THREE.BoxGeometry(0.7, 2.6, 0.14), [
        M('#141024'), M('#141024'), M('#141024'), M('#141024'), vMat, M('#141024')
      ]);
      vBoard.position.set(x + w * 0.46, 6.5, frontZ + 0.4);
      vBoard.rotation.y = Math.PI / 2;
      world.add(vBoard);
      var vGlow = makeGlow(cfg.signGlow || 0xffd166, 3.2, null, 0.24);
      vGlow.position.set(x + w * 0.5, 6.5, frontZ + 0.4);
      world.add(vGlow);
    }
    return b;
  }

  building({ x: -19.5, w: 9.4, d: 10, h: 18, base: '#9a86d0', win: '#c3e7f7', rows: 6, cols: 4, sign: '노래방', signBg: '#1c1230', signFg: '#ff9ad2', signGlow: '#ff5d8f', awning: ['#e05a7a', '#f7e9f0'] });
  building({ x: -8.0, w: 10.4, d: 9.5, h: 21, base: '#e0a05c', win: '#cdeefb', rows: 7, cols: 5, sign: '카페', signBg: '#221a36', signFg: '#a8f0ff', signGlow: '#4de1ff', awning: ['#4aa9c9', '#fdf6e8'] });
  building({ x: 2.6, w: 9.2, d: 10.5, h: 15, base: '#7fbf9a', win: '#c6ecf7', rows: 5, cols: 4, sign: '떡볶이', signBg: '#2a1620', signFg: '#ffd166', signGlow: '#ff8a3d', awning: ['#e8563f', '#fff2dc'] });
  building({ x: 12.6, w: 8.2, d: 9, h: 23, base: '#7fa8dc', win: '#d0eefb', rows: 8, cols: 4, sign: '꽃집', signBg: '#201a30', signFg: '#ffd7ea', signGlow: '#ff9ecd', awning: ['#d97fae', '#fdf4f8'] });
  building({ x: 21.6, w: 9.6, d: 10, h: 13, base: '#dc8f9f', win: '#c9e9f6', rows: 4, cols: 5, sign: '분식', signBg: '#241c2e', signFg: '#ffe9a8', signGlow: '#ffd166', awning: ['#e0a13a', '#fff6e2'] });

  /* 뒤편 스카이라인 */
  (function () {
    var cols = ['#8d9dd1', '#a2b0d8', '#7f92c4', '#b3bede', '#94a4cf'];
    var xs = [-30, -21, -12, -3, 6, 15, 24, 33];
    for (var i = 0; i < xs.length; i++) {
      var h = rnd(20, 42), w = rnd(7, 12), d = rnd(8, 12);
      var bx = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M(cols[i % cols.length], { rough: 0.95 }));
      bx.position.set(xs[i] + rnd(-2, 2), h / 2, -30 - rnd(0, 14));
      bx.castShadow = false;
      world.add(bx);
      /* 옥상 점멸등 */
      var dot = new THREE.Mesh(new THREE.SphereGeometry(0.22, 6, 5), new THREE.MeshBasicMaterial({ color: 0xff5566 }));
      dot.position.set(bx.position.x, h + 0.4, bx.position.z);
      world.add(dot);
    }
  })();

  /* =========================================================
     거리 소품 · 자동차
     ========================================================= */
  var SY = 0.24;                       /* 보도 높이 */
  var props = [];
  var pickables = [];                  /* 레이캐스트 대상 */
  var tags = [];
  var tagsEl = document.getElementById('tags');
  var carList = [];
  var apples = [];
  var traffic = { red: true };

  function addProp(name, label, group, x, z, y, radius, tagY) {
    group.position.set(x, y === undefined ? SY : y, z);
    world.add(group);
    var p = {
      name: name, label: label, group: group,
      pos: new THREE.Vector3(x, y === undefined ? SY : y, z),
      radius: radius === undefined ? 1.3 : radius,
      tagY: tagY === undefined ? 2.2 : tagY
    };
    p.home = p.pos.clone();
    group.traverse(function (o) { if (o.isMesh) { o.userData.prop = p; pickables.push(o); } });
    props.push(p);
    var el = document.createElement('div');
    el.className = 'tag';
    el.innerHTML = label;
    tagsEl.appendChild(el);
    tags.push({ el: el, p: p });
    return p;
  }

  /* ---------- 소화전 ---------- */
  var hydrant = (function () {
    var g = new THREE.Group();
    var red = '#e0453c', cream = '#f2d9a4';
    var plate = cyl(0.38, 0.46, 0.12, 14, '#a8342d'); plate.position.y = 0.06; g.add(plate);
    var body = cyl(0.23, 0.28, 0.92, 14, red, { rough: 0.5 }); body.position.y = 0.58; g.add(body);
    var band = cyl(0.27, 0.27, 0.11, 14, cream, { rough: 0.4, metal: 0.35 }); band.position.y = 0.42; g.add(band);
    var dome = mesh(new THREE.SphereGeometry(0.26, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), M(red, { rough: 0.5 }));
    dome.position.y = 1.04; g.add(dome);
    var lid = new THREE.Group();
    var lidM = cyl(0.17, 0.2, 0.12, 10, cream, { rough: 0.4, metal: 0.45 });
    lidM.position.y = 0.06; lid.add(lidM);
    var knob = sph(0.055, cream, { rough: 0.4, metal: 0.4 }); knob.position.y = 0.14; lid.add(knob);
    lid.position.set(0, 1.14, 0);
    g.add(lid);
    [-1, 1].forEach(function (s) {
      var n = cyl(0.1, 0.1, 0.18, 8, cream, { rough: 0.45, metal: 0.4 });
      n.rotation.z = Math.PI / 2; n.position.set(s * 0.3, 0.74, 0); g.add(n);
      var cap = cyl(0.115, 0.115, 0.08, 8, '#c9a24a', { rough: 0.5, metal: 0.3 });
      cap.rotation.z = Math.PI / 2; cap.position.set(s * 0.41, 0.74, 0); g.add(cap);
    });
    var front = cyl(0.11, 0.11, 0.2, 8, cream, { rough: 0.45, metal: 0.4 });
    front.rotation.x = Math.PI / 2; front.position.set(0, 0.74, 0.26); g.add(front);

    var jetTex = canvasTex(128, 256, function (x2, w2, h2) {
      x2.clearRect(0, 0, w2, h2);
      var grd = x2.createLinearGradient(0, h2, 0, 0);
      grd.addColorStop(0, 'rgba(170,230,255,0.95)');
      grd.addColorStop(0.6, 'rgba(215,245,255,0.85)');
      grd.addColorStop(1, 'rgba(255,255,255,0.1)');
      x2.fillStyle = grd;
      x2.beginPath();
      x2.moveTo(52, h2);
      x2.lineTo(76, h2);
      x2.bezierCurveTo(84, h2 * 0.6, 100, h2 * 0.34, 120, h2 * 0.16);
      x2.lineTo(8, h2 * 0.16);
      x2.bezierCurveTo(28, h2 * 0.34, 44, h2 * 0.6, 52, h2);
      x2.closePath(); x2.fill();
      for (var i2 = 0; i2 < 40; i2++) {
        var rx = rnd(8, 120), ry = rnd(0, h2 * 0.55);
        x2.fillStyle = 'rgba(255,255,255,' + rnd(0.3, 0.8).toFixed(2) + ')';
        x2.beginPath(); x2.arc(rx, ry, rnd(1.2, 3.6), 0, 7); x2.fill();
      }
    });
    var jet = new THREE.Sprite(new THREE.SpriteMaterial({
      map: jetTex, transparent: true, opacity: 0.96, depthWrite: false, fog: false
    }));
    jet.center.set(0.5, 0.02);
    jet.position.y = 0.95;
    jet.scale.set(1.55, 0.001, 1);
    jet.visible = false;
    g.add(jet);
    var foam = makeGlow(0xd8f2ff, 2.6, null, 0.0);
    foam.position.y = 1.2; g.add(foam);
    return { group: g, lid: lid, jet: jet, foam: foam, t: 0, active: false };
  })();
  var pHydrant = addProp('hydrant', '🚒 소화전', hydrant.group, -1.05, 0.35, SY, 1.15, 1.9);

  function burstHydrant() {
    hydrant.active = true; hydrant.t = 0;
    hydrant.lid.userData.pop = 0.001;
    Sfx.water();
    for (var i = 0; i < 22; i++) {
      spawnPart(hydrant.pos.x + rnd(-0.3, 0.3), SY + rnd(0.9, 1.4), hydrant.pos.z + rnd(-0.3, 0.3),
        rnd(-3.5, 3.5), rnd(6, 11), rnd(-3.5, 3.5), 'drop', rnd(0.13, 0.24), 1.1);
    }
    shakeScreen(0.25);
    scarePigeonsNear(hydrant.pos.x, hydrant.pos.z, 6);
    citizensNear(hydrant.pos.x, hydrant.pos.z, 4.6, function (c) {
      if (c.state === 'grabbed') return;
      wetCitizen(c);
      c.vy = Math.max(c.vy, rnd(6.5, 9.5));
      c.state = 'air';
      c.face = 'surprise';
      c.faceT = 1.4;
      spit(c, 'sweat', 1.6);
    });
  }
  pHydrant.tap = function () { burstHydrant(); };
  pHydrant.drop = function (c) { burstHydrant(); return true; };

  /* ---------- 맨홀 ---------- */
  var manhole = (function () {
    var g = new THREE.Group();
    var rim = cyl(1.02, 1.06, 0.12, 22, '#6a675f', { rough: 0.85 }); rim.position.y = 0.03; g.add(rim);
    var holeMat = new THREE.MeshBasicMaterial({ color: 0x07060b });
    var hole = new THREE.Mesh(new THREE.CircleGeometry(0.88, 22), holeMat);
    hole.rotation.x = -Math.PI / 2; hole.position.y = 0.1; g.add(hole);
    var lidTex = canvasTex(128, 128, function (x, w, h) {
      x.fillStyle = '#6f6b60'; x.fillRect(0, 0, w, h);
      x.strokeStyle = '#55524a'; x.lineWidth = 4;
      for (var r = 1; r <= 4; r++) { x.beginPath(); x.arc(64, 64, r * 13, 0, 7); x.stroke(); }
      x.strokeStyle = '#85806f'; x.lineWidth = 2;
      for (var i = 0; i < 16; i++) {
        var a = (i / 16) * Math.PI * 2;
        x.beginPath(); x.moveTo(64 + Math.cos(a) * 16, 64 + Math.sin(a) * 16);
        x.lineTo(64 + Math.cos(a) * 56, 64 + Math.sin(a) * 56); x.stroke();
      }
    });
    var lid = new THREE.Group();
    var lidM = cyl(0.9, 0.9, 0.1, 24, '#66635a', { rough: 0.7, metal: 0.3 });
    lidM.position.y = 0.07; lid.add(lidM);
    var lidTop = new THREE.Mesh(new THREE.CircleGeometry(0.87, 24), new THREE.MeshStandardMaterial({ map: lidTex, roughness: 0.7, metalness: 0.25 }));
    lidTop.rotation.x = -Math.PI / 2; lidTop.position.y = 0.125; lid.add(lidTop);
    g.add(lid);
    return { group: g, lid: lid, open: false, anim: 0 };
  })();
  var pManhole = addProp('manhole', '🕳️ 맨홀', manhole.group, 1.75, 0.6, SY, 1.05, 1.3);
  pManhole.tap = function () { toggleManhole(); };
  pManhole.drop = function (c) {
    if (!manhole.open) { toggleManhole(); }
    swallowManhole(c);
    return true;
  };

  function toggleManhole() {
    manhole.open = !manhole.open;
    manhole.anim = 0.001;
    Sfx.clank();
    if (manhole.open) toast('🕳️ 맨홀 뚜껑을 열었어요 — 시민을 던져 보세요!');
    else toast('맨홀 뚜껑을 닫았어요');
  }

  /* ---------- 쓰레기통 ---------- */
  var trashcan = (function () {
    var g = new THREE.Group();
    var body = cyl(0.5, 0.44, 1.15, 16, '#5f7180', { rough: 0.55, metal: 0.25 });
    body.position.y = 0.6; g.add(body);
    for (var i = 0; i < 3; i++) {
      var rib = cyl(0.505, 0.505, 0.05, 16, '#4c5c69', { rough: 0.5, metal: 0.3 });
      rib.position.y = 0.32 + i * 0.3; g.add(rib);
    }
    var foot = cyl(0.46, 0.46, 0.08, 16, '#44515c'); foot.position.y = 0.04; g.add(foot);
    var lid = new THREE.Group();
    var lidM = cyl(0.55, 0.52, 0.12, 16, '#7b8d9c', { rough: 0.5, metal: 0.3 });
    lidM.position.set(0, 0.06, 0.5);
    lid.add(lidM);
    var handle = box(0.3, 0.06, 0.1, '#3d4a55'); handle.position.set(0, 0.14, 0.5); lid.add(handle);
    var hinge = new THREE.Group();
    hinge.position.set(0, 1.2, -0.5);
    hinge.add(lid);
    g.add(hinge);
    return { group: g, hinge: hinge, shake: 0, t: 0 };
  })();
  var pTrash = addProp('trash', '🗑️ 쓰레기통', trashcan.group, -4.85, 4.5, SY, 1.1, 1.9);
  pTrash.tap = function () {
    trashcan.openT = 1.6;
    trashcan.hinge.rotation.x = -1.15;
    Sfx.clank();
  };
  pTrash.drop = function (c) { trashSwallow(c); return true; };
  /* 소품 객체에서도 좌표를 바로 쓰도록 */
  hydrant.pos = pHydrant.pos;
  manhole.pos = pManhole.pos;
  trashcan.pos = pTrash.pos;

  function trashSwallow(c) {
    c.state = 'trash'; c.t = 0;
    c.group.position.set(trashcan.pos.x, SY, trashcan.pos.z);
    c.group.scale.setScalar(0.02);
    trashcan.openT = 1.4; trashcan.hinge.rotation.x = -1.15; trashcan.shake = 1.2;
    Sfx.clank();
    spit(c, 'star', 1.2);
  }

  /* ---------- 신호등 ---------- */
  var trafficLight = (function () {
    var g = new THREE.Group();
    var pole = cyl(0.1, 0.13, 4.6, 10, '#4d525c', { rough: 0.6, metal: 0.3 });
    pole.position.y = 2.3; g.add(pole);
    var boxG = box(0.54, 1.25, 0.44, '#2f3540', { rough: 0.7 }); boxG.position.set(0, 4.0, 0); g.add(boxG);
    var hood = box(0.58, 0.1, 0.5, '#252a33'); hood.position.set(0, 4.66, 0); g.add(hood);
    var mats = {};
    ['red', 'yellow', 'green'].forEach(function (k, i) {
      var m = new THREE.MeshStandardMaterial({ color: k === 'red' ? 0x5a1f1f : (k === 'yellow' ? 0x5a4a1c : 0x1c4a2a), emissive: new THREE.Color(k === 'red' ? 0xff2d2d : (k === 'yellow' ? 0xffc02d : 0x35e06a)), emissiveIntensity: 0.15, roughness: 0.4 });
      mats[k] = m;
      var lens = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), m);
      lens.position.set(0, 4.36 - i * 0.36, 0.2);
      lens.scale.z = 0.7;
      g.add(lens);
      var visor = cyl(0.17, 0.17, 0.1, 12, '#22272f'); visor.rotation.x = Math.PI / 2; visor.position.set(0, 4.36 - i * 0.36, 0.26); g.add(visor);
    });
    var ped = box(0.34, 0.4, 0.24, '#2f3540'); ped.position.set(0, 2.5, 0); g.add(ped);
    return { group: g, mats: mats };
  })();
  var pTraffic = addProp('traffic', '🚦 신호등', trafficLight.group, 5.25, -1.2, 0.0, 1.1, 4.9);
  pTraffic.tap = function () {
    traffic.red = !traffic.red;
    applyTraffic();
    Sfx.beep(traffic.red ? 520 : 720);
    toast(traffic.red ? '🔴 빨간불! 차들이 멈춰요' : '🟢 초록불! 차들이 달려요');
  };
  function applyTraffic() {
    trafficLight.mats.red.emissiveIntensity = traffic.red ? 1.0 : 0.06;
    trafficLight.mats.green.emissiveIntensity = traffic.red ? 0.06 : 1.0;
    trafficLight.mats.yellow.emissiveIntensity = 0.06;
    trafficLight.mats.red.color.set(traffic.red ? 0xff3b3b : 0x5a1f1f);
    trafficLight.mats.green.color.set(traffic.red ? 0x1c4a2a : 0x40f07a);
  }
  applyTraffic();

  /* ---------- 앞쪽 화단 (장식) ---------- */
  (function () {
    [[-1.9, 8.7], [1.6, 9.3]].forEach(function (pp) {
      var g = new THREE.Group();
      var box1 = box(1.9, 0.5, 1.0, '#d8cbb6', { rough: 0.9 });
      box1.position.y = 0.25; g.add(box1);
      var soil = box(1.7, 0.08, 0.8, '#6b4a34', { rough: 1 });
      soil.position.y = 0.52; g.add(soil);
      var bushMat = M('#5fae4e', { rough: 0.95, flat: true });
      for (var i = 0; i < 4; i++) {
        var bsh = new THREE.Mesh(new THREE.SphereGeometry(0.34 + i * 0.03, 10, 8), bushMat);
        bsh.position.set(-0.6 + i * 0.4, 0.72 + (i % 2) * 0.1, rnd(-0.15, 0.15));
        bsh.castShadow = true;
        g.add(bsh);
      }
      var fl = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), M('#ff8fb0', { rough: 0.8 }));
      fl.position.set(0.3, 0.95, 0.1); g.add(fl);
      g.position.set(pp[0], SY, pp[1]);
      world.add(g);
    });
  })();

  /* ---------- 자동차 ---------- */
  function makeCar(kind, color) {
    var g = new THREE.Group();
    var bodyCol = color || '#e94b4b';
    var isBus = kind === 'bus';
    var L = isBus ? 6.4 : 3.5;
    var Wid = isBus ? 1.9 : 1.55;
    var lowH = isBus ? 2.1 : 0.72;
    if (isBus) {
      var body = box(L, lowH, Wid, bodyCol, { rough: 0.45, metal: 0.15 });
      body.position.y = 1.25; g.add(body);
      var roof = box(L * 0.98, 0.3, Wid * 0.98, shade(bodyCol, 8), { rough: 0.5 });
      roof.position.y = 2.42; g.add(roof);
      var winMat = new THREE.MeshStandardMaterial({ color: 0x243349, roughness: 0.15, metalness: 0.4, emissive: new THREE.Color(0xffe0a0), emissiveIntensity: 0.0 });
      var win = box(L * 0.82, 0.75, Wid + 0.02, '#243349', { rough: 0.15, metal: 0.4 });
      win.material = winMat; win.position.y = 1.85; g.add(win);
      var stripe = box(L * 0.99, 0.22, Wid + 0.03, '#f5f1e6', { rough: 0.6 });
      stripe.position.y = 1.05; g.add(stripe);
      var door = box(0.9, 1.5, 0.06, '#2b3a4f', { rough: 0.3 });
      door.position.set(L * 0.28, 1.15, Wid / 2); g.add(door);
      window.__busWin = winMat;
    } else {
      var lower = box(L, 0.55, Wid, bodyCol, { rough: 0.38, metal: 0.2 });
      lower.position.y = 0.62; g.add(lower);
      var hood = box(L * 0.34, 0.34, Wid * 0.94, shade(bodyCol, 5), { rough: 0.38, metal: 0.2 });
      hood.position.set(L * 0.33, 0.94, 0); g.add(hood);
      var cabin = box(L * 0.52, 0.56, Wid * 0.92, shade(bodyCol, -3), { rough: 0.35, metal: 0.2 });
      cabin.position.set(-L * 0.03, 1.12, 0); g.add(cabin);
      var glassBar = box(L * 0.44, 0.4, Wid * 0.95, '#2c3d54', { rough: 0.12, metal: 0.5 });
      glassBar.position.set(-L * 0.02, 1.24, 0); g.add(glassBar);
      var roof = box(L * 0.5, 0.1, Wid * 0.9, shade(bodyCol, 6), { rough: 0.4 });
      roof.position.set(-L * 0.03, 1.42, 0); g.add(roof);
      var trunk = box(L * 0.22, 0.32, Wid * 0.92, shade(bodyCol, -6), { rough: 0.4 });
      trunk.position.set(-L * 0.4, 1.02, 0); g.add(trunk);
      if (kind === 'taxi') {
        var sign = box(0.55, 0.22, 0.3, '#ffe27a', { rough: 0.4, emissive: 0xffd166, ei: 0.9 });
        sign.position.set(-L * 0.03, 1.6, 0); g.add(sign);
        var stripeT = box(L * 0.98, 0.12, Wid + 0.02, '#2b2b33', { rough: 0.5 });
        stripeT.position.y = 0.72; g.add(stripeT);
      }
    }
    /* 바퀴 */
    var wheelG = new THREE.CylinderGeometry(isBus ? 0.46 : 0.36, isBus ? 0.46 : 0.36, 0.26, 14);
    var wheelM = M('#23252c', { rough: 0.85 });
    var wx = isBus ? L * 0.33 : L * 0.3;
    [[wx, Wid / 2 - 0.05], [wx, -Wid / 2 + 0.05], [-wx, Wid / 2 - 0.05], [-wx, -Wid / 2 + 0.05]].forEach(function (p) {
      var wh = new THREE.Mesh(wheelG, wheelM);
      wh.rotation.x = Math.PI / 2;
      wh.position.set(p[0], isBus ? 0.46 : 0.36, p[1]);
      wh.castShadow = true;
      g.add(wh);
      var hub = cyl(isBus ? 0.16 : 0.13, isBus ? 0.16 : 0.13, 0.28, 10, '#c9c9cf', { rough: 0.4, metal: 0.6 });
      hub.rotation.x = Math.PI / 2; hub.position.set(p[0], isBus ? 0.46 : 0.36, p[1]); g.add(hub);
    });
    /* 전조등 · 미등 */
    var headMat = new THREE.MeshStandardMaterial({ color: 0xfff6cf, emissive: new THREE.Color(0xfff0b0), emissiveIntensity: 0.35, roughness: 0.3 });
    var tailMat = new THREE.MeshStandardMaterial({ color: 0xff5a5a, emissive: new THREE.Color(0xff2020), emissiveIntensity: 0.5, roughness: 0.4 });
    [-1, 1].forEach(function (s) {
      var hl = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), headMat);
      hl.position.set(L / 2 - 0.03, isBus ? 0.75 : 0.72, s * Wid * 0.32);
      g.add(hl);
      var tl = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), tailMat);
      tl.position.set(-L / 2 + 0.02, isBus ? 0.85 : 0.78, s * Wid * 0.32);
      g.add(tl);
    });
    g.traverse(function (o) { if (o.isMesh) { o.castShadow = true; } });
    return { group: g, kind: kind, headMat: headMat, tailMat: tailMat, L: L };
  }

  function addCar(kind, color, laneZ, dir, x) {
    var car = makeCar(kind, color);
    var g = car.group;
    g.position.set(x, 0, laneZ);
    g.rotation.y = dir > 0 ? 0 : Math.PI;
    world.add(g);
    var c = {
      group: g, kind: kind, dir: dir, laneZ: laneZ,
      speed: kind === 'bus' ? 4.6 : rnd(6, 8.4),
      base: kind === 'bus' ? 4.6 : rnd(6, 8.4),
      x: x, held: false, vy: 0, y: 0, cool: 0
    };
    g.traverse(function (o) { if (o.isMesh) { o.userData.car = c; pickables.push(o); } });
    carList.push(c);
    return c;
  }
  addCar('taxi', '#f0a13a', -4.6, -1, 12);
  addCar('sedan', '#e2544c', -4.6, -1, -26);
  addCar('bus', '#4a9bd0', -9.7, 1, -8);
  addCar('sedan', '#7f86b8', -9.7, 1, 26);

  /* ---------- 벤치 ---------- */
  var bench = (function () {
    var g = new THREE.Group();
    var wood = '#b57a4a';
    for (var i = 0; i < 3; i++) {
      var s = box(2.3, 0.09, 0.19, wood, { rough: 0.85 });
      s.position.set(0, 0.66, -0.24 + i * 0.24); g.add(s);
    }
    for (var j = 0; j < 2; j++) {
      var bk = box(2.3, 0.16, 0.08, wood, { rough: 0.85 });
      bk.position.set(0, 1.06 + j * 0.26, -0.44); g.add(bk);
    }
    [-0.95, 0.95].forEach(function (sx) {
      var leg = box(0.1, 0.62, 0.6, '#4a4f57', { rough: 0.6, metal: 0.3 });
      leg.position.set(sx, 0.33, -0.05); g.add(leg);
      var arm = box(0.1, 0.1, 0.75, '#4a4f57', { rough: 0.6, metal: 0.3 });
      arm.position.set(sx, 0.9, 0.0); g.add(arm);
      var armV = box(0.09, 0.5, 0.09, '#4a4f57');
      armV.position.set(sx, 0.72, 0.34); g.add(armV);
    });
    return { group: g };
  })();
  var pBench = addProp('bench', '🪑 벤치', bench.group, -2.7, 6.3, SY, 1.5, 1.9);
  pBench.tap = function () { toast('시민을 벤치 위에 내려놓으면 앉아서 쉬어요'); };
  pBench.drop = function (c) { sitOnBench(c); return true; };

  /* ---------- 가로수 ---------- */
  function makeTree(scale) {
    var g = new THREE.Group();
    var s = scale || 1;
    var trunk = cyl(0.16 * s, 0.26 * s, 1.9 * s, 8, '#8a5a3a', { rough: 0.9 });
    trunk.position.y = 0.95 * s; g.add(trunk);
    var crown = new THREE.Group();
    crown.position.y = 2.05 * s;
    var greens = ['#4fa84a', '#63bf59', '#3f8f40'];
    var offs = [[0, 0.55, 0, 1.0], [0.55, 0.15, 0.15, 0.72], [-0.5, 0.2, -0.2, 0.68], [0.05, 0.1, -0.55, 0.62]];
    offs.forEach(function (o, i) {
      var f = sph(o[3] * s, greens[i % 3], { rough: 0.9, flat: true }, 1, 0.92, 1);
      f.position.set(o[0] * s, o[1] * s, o[2] * s);
      crown.add(f);
    });
    g.add(crown);
    var ap = [];
    for (var i = 0; i < 3; i++) {
      var a = sph(0.14 * s, '#e5423c', { rough: 0.6 });
      a.position.set(rnd(-0.7, 0.7) * s, (1.6 + rnd(0, 0.5)) * s, rnd(-0.5, 0.5) * s);
      crown.add(a);
      ap.push(a);
    }
    return { group: g, crown: crown, apples: ap, shake: 0, s: s };
  }

  var treeData = [];
  function addTree(x, z, s) {
    var t = makeTree(s);
    var p = addProp('tree', '🌳 가로수', t.group, x, z, SY, 1.1, 4.0 * (s || 1));
    p.tree = t;
    p.tap = function () { shakeTree(t); };
    p.drop = function (c) { shakeTree(t); return false; };
    treeData.push(t);
    return p;
  }
  addTree(3.85, 7.7, 0.9);
  addTree(-5.75, 8.0, 0.9);
  addTree(5.9, 2.6, 0.75);

  function shakeTree(t) {
    t.shake = 1.2;
    Sfx.rustle();
    var fell = 0;
    t.apples.forEach(function (a) {
      if (!a.visible || fell > 2) return;
      if (Math.random() < 0.75) {
        a.visible = false;
        fell++;
        var wp = new THREE.Vector3();
        a.getWorldPosition(wp);
        dropApple(wp);
      }
    });
  }

  function dropApple(wp) {
    var m = sph(0.2, '#e5423c', { rough: 0.55 });
    m.position.copy(wp);
    world.add(m);
    apples.push({ mesh: m, vy: 0, y: wp.y, vx: rnd(-0.6, 0.6), vz: rnd(-0.6, 0.6), used: false });
  }

  /* ---------- 전봇대 ---------- */
  var pole = (function () {
    var g = new THREE.Group();
    var p1 = cyl(0.13, 0.2, 7.6, 8, '#8b8f97', { rough: 0.8 });
    p1.position.y = 3.8; g.add(p1);
    for (var i = 0; i < 2; i++) {
      var bar = box(2.5, 0.11, 0.11, '#6f747c', { rough: 0.7 });
      bar.position.y = 6.9 - i * 0.8; g.add(bar);
      for (var k = -1; k <= 1; k++) {
        var ins = cyl(0.06, 0.08, 0.16, 6, '#d9d2c0', { rough: 0.6 });
        ins.position.set(k * 1.0, 6.98 - i * 0.8, 0); g.add(ins);
      }
    }
    var trans = cyl(0.3, 0.3, 0.85, 10, '#7d848c', { rough: 0.7, metal: 0.3 });
    trans.position.set(0.34, 5.5, 0); g.add(trans);
    var wireMat = new THREE.LineBasicMaterial({ color: 0x2b2b33 });
    [[-1.2, 6.95], [1.2, 6.95], [-1.2, 6.15], [1.2, 6.15]].forEach(function (w) {
      var pts = [];
      for (var i = 0; i <= 10; i++) {
        var tt = i / 10;
        pts.push(new THREE.Vector3(w[0] + tt * (w[0] > 0 ? 26 : -26), w[1] - Math.sin(tt * Math.PI) * 0.9 - tt * 0.2, -0.1));
      }
      var geo = new THREE.BufferGeometry().setFromPoints(pts);
      g.add(new THREE.Line(geo, wireMat));
    });
    return { group: g };
  })();
  var pPole = addProp('pole', '⚡ 전봇대', pole.group, 5.6, -1.0, 0.0, 1.0, 7.9);
  pPole.tap = function () { sparkPole(); };

  function sparkPole() {
    Sfx.zap();
    for (var i = 0; i < 16; i++) {
      spawnPart(pPole.pos.x + rnd(-1.2, 1.2), rnd(4.5, 7.6), rnd(-0.4, 0.4),
        rnd(-4, 4), rnd(-2, 5), rnd(-3, 3), 'spark', rnd(0.3, 0.7), 0.9);
    }
    var gl = makeGlow(0xaee6ff, 8, null, 0.85);
    gl.position.set(pPole.pos.x, 6.0, pPole.pos.z);
    scene.add(gl);
    flashes.push({ obj: gl, t: 0.4 });
    flashScreen(0.4);
    citizensNear(pPole.pos.x, pPole.pos.z, 5.2, function (c) {
      shockCitizen(c);
    });
  }

  /* ---------- 가로등 ---------- */
  var lamps = [];
  function addLamp(x, z) {
    var g = new THREE.Group();
    var p = cyl(0.08, 0.12, 4.9, 8, '#767d8a', { rough: 0.65, metal: 0.25 });
    p.position.y = 2.45; g.add(p);
    var arm = cyl(0.07, 0.07, 1.35, 6, '#767d8a', { rough: 0.65, metal: 0.25 });
    arm.rotation.x = Math.PI / 2; arm.position.set(0, 4.85, -0.62); g.add(arm);
    var lampMat = new THREE.MeshStandardMaterial({ color: 0xfff4cf, emissive: new THREE.Color(0xffe3a0), emissiveIntensity: 0.1, roughness: 0.3 });
    var head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), lampMat);
    head.rotation.x = Math.PI; head.position.set(0, 4.78, -1.25); g.add(head);
    var cap = cyl(0.34, 0.3, 0.1, 12, '#5c636e'); cap.position.set(0, 4.83, -1.25); g.add(cap);
    var glow = makeGlow(0xffdda0, 4.4, null, 0.0);
    glow.position.set(0, 4.7, -1.25); g.add(glow);
    var light = new THREE.PointLight(0xffd9a0, 0, 22, 2);
    light.position.set(0, 4.6, -1.2); g.add(light);
    var pr = addProp('lamp', '💡 가로등', g, x, z, 0.0, 0.8, 5.6);
    pr.tap = function () {
      toast('가로등을 흔들었어요!');
      flashScreen(0.18); Sfx.zap();
    };
    lamps.push({ mat: lampMat, glow: glow, light: light });
  }
  addLamp(-5.9, -1.1);
  addLamp(6.6, -1.1);

  /* ---------- 카페 가판대 ---------- */
  var cafeStand = (function () {
    var g = new THREE.Group();
    var top = cyl(1.15, 1.15, 0.1, 20, '#f5efe2', { rough: 0.55 });
    top.position.y = 0.96; g.add(top);
    var rim = cyl(1.17, 1.17, 0.06, 20, '#c98f5a', { rough: 0.6 });
    rim.position.y = 0.9; g.add(rim);
    var leg = cyl(0.11, 0.14, 0.9, 10, '#4a4f57', { rough: 0.6, metal: 0.3 });
    leg.position.y = 0.45; g.add(leg);
    var foot = cyl(0.42, 0.42, 0.07, 14, '#3d424a'); foot.position.y = 0.04; g.add(foot);
    /* 파라솔 */
    var poleM = cyl(0.05, 0.05, 2.6, 6, '#b9a88e'); poleM.position.set(0, 1.3, -0.55); g.add(poleM);
    var umb = cone(1.15, 0.55, 12, '#e2604f', { rough: 0.85 });
    umb.position.set(0, 2.55, -0.55); g.add(umb);
    var umb2 = cone(0.68, 0.26, 12, '#f5e6cf', { rough: 0.85 });
    umb2.position.set(0, 2.78, -0.55); g.add(umb2);
    /* 스툴 */
    [-1, 1].forEach(function (s) {
      var seat = cyl(0.26, 0.26, 0.1, 12, '#d9b183', { rough: 0.7 });
      seat.position.set(s * 0.95, 0.55, 0.55); g.add(seat);
      var sl = cyl(0.06, 0.07, 0.52, 8, '#4a4f57');
      sl.position.set(s * 0.95, 0.27, 0.55); g.add(sl);
    });
    /* 메뉴판 */
    var menuTex = canvasTex(128, 160, function (x, w, h) {
      x.fillStyle = '#3a2c22'; x.fillRect(0, 0, w, h);
      x.fillStyle = '#f7efdf'; x.fillRect(6, 6, w - 12, h - 12);
      x.fillStyle = '#4a3524'; x.font = '900 22px "Noto Sans KR",Arial'; x.textAlign = 'center';
      x.fillText('COFFEE', w / 2, 40);
      x.font = '700 15px "Noto Sans KR",Arial';
      x.fillText('아메리카노 3,000', w / 2, 78);
      x.fillText('라떼 3,500', w / 2, 104);
      x.fillText('모카 4,000', w / 2, 130);
    });
    var mb = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.9, 0.06), new THREE.MeshStandardMaterial({ map: menuTex, roughness: 0.8 }));
    mb.position.set(-1.5, 0.5, 1.1); mb.rotation.y = 0.3; g.add(mb);
    return { group: g, cups: [] };
  })();
  var pCafe = addProp('cafe', '☕ 카페', cafeStand.group, -3.95, 1.8, SY, 1.5, 2.9);
  pCafe.tap = function () { toast('테이블의 커피를 손가락으로 끌어 시민에게 주세요'); };
  pCafe.drop = function (c) { drinkCoffee(c); return true; };

  /* 커피 컵 (집어서 시민에게) */
  function makeCup(x, z, color) {
    var g = new THREE.Group();
    var cup = cyl(0.13, 0.1, 0.24, 12, '#fdf7ee', { rough: 0.5 });
    cup.position.y = 0.12; g.add(cup);
    var coffee = cyl(0.115, 0.115, 0.03, 12, '#6b3f22', { rough: 0.5 });
    coffee.position.y = 0.235; g.add(coffee);
    var hand = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.02, 6, 10), M('#fdf7ee', { rough: 0.5 }));
    hand.position.set(0.13, 0.13, 0); hand.rotation.y = Math.PI / 2; g.add(hand);
    var sleeve = cyl(0.132, 0.122, 0.09, 12, color || '#d9714f', { rough: 0.75 });
    sleeve.position.y = 0.12; g.add(sleeve);
    var p = addProp('cup', '☕ 커피', g, x, z, SY + 0.98, 0.5, 0.55);
    p.grabbable = true;
    p.noTag = true;
    p.tap = function () { toast('커피를 시민에게 끌어다 주세요'); };
    cafeStand.cups.push(p);
    return p;
  }
  makeCup(-4.35, 1.5, '#d9714f');
  makeCup(-3.7, 2.1, '#7aa7c9');
  makeCup(-4.4, 2.35, '#c9a24a');

  /* ---------- 떡볶이 가판 ---------- */
  var tteokCart = (function () {
    var g = new THREE.Group();
    var body = box(2.2, 0.95, 1.05, '#d9d2c4', { rough: 0.8 });
    body.position.y = 0.75; g.add(body);
    var stripe = box(2.22, 0.16, 1.07, '#e8563f', { rough: 0.7 });
    stripe.position.y = 0.62; g.add(stripe);
    var counter = box(2.35, 0.1, 1.15, '#b9b3a6', { rough: 0.5, metal: 0.3 });
    counter.position.y = 1.26; g.add(counter);
    var pot = cyl(0.52, 0.46, 0.48, 16, '#b8bcc2', { rough: 0.4, metal: 0.55 });
    pot.position.set(-0.45, 1.55, 0); g.add(pot);
    var sauce = cyl(0.48, 0.48, 0.06, 16, '#d63b22', { rough: 0.35 });
    sauce.position.set(-0.45, 1.78, 0); g.add(sauce);
    for (var i = 0; i < 7; i++) {
      var tt = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.3, 6), M('#f0d8a8', { rough: 0.6 }));
      tt.rotation.z = Math.PI / 2;
      tt.position.set(-0.45 + rnd(-0.28, 0.28), 1.8, rnd(-0.3, 0.3));
      g.add(tt);
    }
    var lid = cyl(0.54, 0.54, 0.07, 16, '#9aa0a8', { rough: 0.35, metal: 0.6 });
    lid.position.set(-0.45, 1.95, -0.35); lid.rotation.x = 0.25; g.add(lid);
    var skewer = cyl(0.03, 0.03, 0.5, 5, '#d9b183');
    skewer.position.set(0.45, 1.75, -0.1); skewer.rotation.z = 0.2; g.add(skewer);
    for (var k = 0; k < 3; k++) {
      var fish = box(0.26, 0.06, 0.2, '#f2d9a0', { rough: 0.7 });
      fish.position.set(0.45, 1.95 + k * 0.13, -0.1); g.add(fish);
    }
    /* 바퀴 */
    [-0.75, 0.75].forEach(function (wx) {
      var w = cyl(0.28, 0.28, 0.1, 14, '#33363c', { rough: 0.8 });
      w.rotation.x = Math.PI / 2; w.position.set(wx, 0.28, 0.58); g.add(w);
      var w2 = cyl(0.28, 0.28, 0.1, 14, '#33363c', { rough: 0.8 });
      w2.rotation.x = Math.PI / 2; w2.position.set(wx, 0.28, -0.58); g.add(w2);
    });
    var steam = [];
    for (var s = 0; s < 3; s++) {
      var sp = makeGlow(0xffffff, 0.9, null, 0.0);
      sp.position.set(-0.45 + rnd(-0.3, 0.3), 2.1 + s * 0.3, rnd(-0.2, 0.2));
      g.add(sp);
      steam.push(sp);
    }
    return { group: g, steam: steam, t: 0 };
  })();
  var pTteok = addProp('tteok', '🌶️ 떡볶이', tteokCart.group, 3.7, 1.6, SY, 1.6, 2.4);
  pTteok.tap = function () { toast('빨간 떡볶이 그릇을 시민에게 끌어다 주세요!'); };
  pTteok.drop = function (c) { eatTteok(c); return true; };

  function makeBowl(x, z) {
    var g = new THREE.Group();
    var bowl = cyl(0.3, 0.22, 0.2, 14, '#e8563f', { rough: 0.6 });
    bowl.position.y = 0.1; g.add(bowl);
    var rice = cyl(0.26, 0.26, 0.03, 14, '#ffe9c9', { rough: 0.7 });
    rice.position.y = 0.2; g.add(rice);
    var red = cyl(0.19, 0.19, 0.05, 12, '#d63b22', { rough: 0.5 });
    red.position.y = 0.22; g.add(red);
    var p = addProp('bowl', '🌶️ 떡볶이', g, x, z, SY + 1.32, 0.55, 0.5);
    p.grabbable = true;
    p.noTag = true;
    p.tap = function () { toast('떡볶이를 끌어다 시민에게 주세요'); };
    return p;
  }
  makeBowl(4.05, 1.45);

  /* ---------- 자판기 ---------- */
  var vending = (function () {
    var g = new THREE.Group();
    var body = box(1.3, 2.2, 0.9, '#dbe6ef', { rough: 0.55 });
    body.position.y = 1.1; g.add(body);
    var glass = box(1.06, 1.35, 0.06, '#2b3d52', { rough: 0.12, metal: 0.5 });
    glass.position.set(0, 1.35, 0.47); g.add(glass);
    for (var r = 0; r < 3; r++) {
      for (var c = 0; c < 4; c++) {
        var can = cyl(0.05, 0.05, 0.16, 8, ['#e8563f', '#4a9bd0', '#f0c24b', '#7bc47f'][(r + c) % 4]);
        can.position.set(-0.36 + c * 0.24, 1.72 - r * 0.34, 0.51); g.add(can);
      }
    }
    var panel = box(0.3, 0.5, 0.06, '#3f4652'); panel.position.set(0.42, 1.0, 0.47); g.add(panel);
    var slot = box(0.5, 0.22, 0.1, '#2b323c'); slot.position.set(0, 0.45, 0.47); g.add(slot);
    var sign = box(1.1, 0.24, 0.05, '#ff8a3d', { emissive: 0xff8a3d, ei: 0.35 });
    sign.position.set(0, 2.0, 0.47); g.add(sign);
    return { group: g };
  })();
  var pVending = addProp('vending', '🥤 자판기', vending.group, -5.35, 0.9, SY, 1.1, 2.6);
  pVending.tap = function () { dispenseCan(); };

  function dispenseCan() {
    Sfx.clank();
    var m = cyl(0.09, 0.09, 0.24, 10, pick(['#e8563f', '#4a9bd0', '#f0c24b']));
    m.position.set(pVending.pos.x, SY + 0.45, pVending.pos.z + 0.8);
    world.add(m);
    var p = addPropLocal('can', '🥤 콜라', m, pVending.pos.x, pVending.pos.z + 0.9, SY + 0.12, 0.5, 0.6);
    p.grabbable = true;
    p.noTag = true;
    p.tap = function () { toast('콜라를 시민에게 끌어다 주세요'); };
    p.openedBy = true;
  }
  /* 이미 world 에 붙은 메시를 소품으로 등록 */
  function addPropLocal(name, label, child, x, z, y, radius, tagY) {
    child.position.set(x, y, z);
    var p = { name: name, label: label, group: child, pos: new THREE.Vector3(x, y, z), radius: radius, tagY: tagY, grabbable: true };
    p.home = p.pos.clone();
    child.userData.prop = p;
    pickables.push(child);
    props.push(p);
    var el = document.createElement('div');
    el.className = 'tag'; el.innerHTML = label;
    tagsEl.appendChild(el);
    tags.push({ el: el, p: p });
    return p;
  }

  /* =========================================================
     붕어빵 · 비둘기 떼
     ========================================================= */
  function makeBreadMesh() {
    var g = new THREE.Group();
    var body = new THREE.Mesh(new THREE.SphereGeometry(0.23, 12, 10), M('#e9b96b', { rough: 0.8 }));
    body.scale.set(0.78, 0.5, 1.25);
    body.castShadow = true;
    g.add(body);
    var tail = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.22, 8), M('#ddaa58', { rough: 0.8 }));
    tail.rotation.x = -Math.PI / 2;
    tail.position.z = -0.32;
    g.add(tail);
    [-0.055, 0.055].forEach(function (sx) {
      var eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), M('#5a3a1e', { rough: 0.5 }));
      eye.position.set(sx * 1.35, 0.065, 0.19);
      g.add(eye);
    });
    for (var i = 0; i < 3; i++) {
      var line = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.025, 0.025), M('#c9903f', { rough: 0.85 }));
      line.position.set(0, 0.1, -0.06 + i * 0.12);
      g.add(line);
    }
    return g;
  }

  /* ---------- 붕어빵 노점 (떡볶이 옆 인도) ---------- */
  var breadStand = (function () {
    var g = new THREE.Group();
    var top = box(1.5, 0.09, 1.0, '#c98f5a', { rough: 0.8 });
    top.position.y = 0.86; g.add(top);
    var cloth = box(1.58, 0.07, 1.08, '#e8563f', { rough: 0.9 });
    cloth.position.y = 0.94; g.add(cloth);
    [-0.62, 0.62].forEach(function (sx) {
      [-0.38, 0.38].forEach(function (sz) {
        var leg = cyl(0.05, 0.05, 0.86, 6, '#8a6a4a', { rough: 0.8 });
        leg.position.set(sx, 0.43, sz); g.add(leg);
      });
    });
    var basket = cyl(0.42, 0.34, 0.3, 14, '#b9834a', { rough: 0.9 });
    basket.position.set(-0.3, 1.12, 0); g.add(basket);
    var basketRim = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.035, 6, 16), M('#9a6a38', { rough: 0.9 }));
    basketRim.rotation.x = Math.PI / 2; basketRim.position.set(-0.3, 1.27, 0); g.add(basketRim);
    for (var i = 0; i < 4; i++) {
      var b = makeBreadMesh();
      b.position.set(-0.3 + rnd(-0.14, 0.14), 1.27 + i * 0.045, rnd(-0.14, 0.14));
      b.rotation.y = rnd(-0.7, 0.7);
      b.rotation.z = rnd(-0.15, 0.15);
      g.add(b);
    }
    var pan = box(0.62, 0.1, 0.44, '#3c3f47', { rough: 0.5, metal: 0.5 });
    pan.position.set(0.4, 1.02, 0.02); g.add(pan);
    var panIn = box(0.52, 0.04, 0.34, '#5a5f6b', { rough: 0.4, metal: 0.5 });
    panIn.position.set(0.4, 1.08, 0.02); g.add(panIn);
    var signTexB = canvasTex(128, 64, function (x, w, h) {
      x.fillStyle = '#fff3d6'; x.fillRect(0, 0, w, h);
      x.strokeStyle = '#d9663f'; x.lineWidth = 5; x.strokeRect(3, 3, w - 6, h - 6);
      x.fillStyle = '#c7422a'; x.font = '900 27px "Noto Sans KR",Arial'; x.textAlign = 'center';
      x.fillText('붕어빵', w / 2, 33);
      x.fillStyle = '#7a5230'; x.font = '700 15px "Noto Sans KR",Arial';
      x.fillText('3개 1,000원', w / 2, 53);
    });
    var sign = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.4, 0.05), new THREE.MeshStandardMaterial({ map: signTexB, roughness: 0.85 }));
    sign.position.set(0.16, 1.52, -0.42); sign.rotation.y = 0.1; g.add(sign);
    var post = cyl(0.03, 0.03, 0.6, 5, '#8a6a4a');
    post.position.set(0.16, 1.22, -0.42); g.add(post);
    var steam = [];
    for (var s = 0; s < 3; s++) {
      var sp = makeGlow(0xffffff, 0.75, null, 0);
      sp.position.set(-0.3 + rnd(-0.22, 0.22), 1.4 + s * 0.24, rnd(-0.15, 0.15));
      g.add(sp); steam.push(sp);
    }
    return { group: g, steam: steam, t: 0 };
  })();
  var pBread = addProp('bread', '🐟 붕어빵', breadStand.group, 2.85, 6.7, SY, 1.25, 2.0);
  pBread.tap = function () { dropBungeoppang(pBread.pos.x + rnd(-0.5, 0.5), pBread.pos.z + 1.2); };
  pBread.drop = function (c) { dropBungeoppang(c.group.position.x, c.group.position.z); return true; };

  /* ---------- 떨어진 붕어빵 ---------- */
  var breads = [];
  function dropBungeoppang(x, z) {
    x = clamp(x, -11.5, 11.5); z = clamp(z, -8, 9);
    initPigeons();
    Sfx.bread();
    for (var i = 0; i < 9; i++) {
      var m = makeBreadMesh();
      m.position.set(x + rnd(-1.5, 1.5), SY + rnd(1.6, 3.4), z + rnd(-1.1, 1.1));
      m.rotation.set(rnd(-0.4, 0.4), rnd(0, 6.28), rnd(-0.4, 0.4));
      world.add(m);
      breads.push({
        mesh: m, vy: rnd(-1.2, 0.2), vx: rnd(-1, 1), vz: rnd(-1, 1),
        ground: SY + 0.1, life: 0, taken: false, spin: rnd(-5, 5), shrink: 1
      });
    }
    for (var k = 0; k < 16; k++) {
      spawnPart(x + rnd(-1.3, 1.3), SY + rnd(0.9, 2.4), z + rnd(-1.1, 1.1),
        rnd(-1.2, 1.2), rnd(0.3, 1.8), rnd(-1.2, 1.2), pick(['sparkle', 'smoke', 'sweat']), rnd(0.2, 0.34), 0.85);
    }
    toast('🐟 따끈한 붕어빵! 비둘기 떼가 몰려와요');
    launchPigeonFlock(x, z);
  }

  /* ---------- 비둘기 모델 · 무리 ---------- */
  var pigeons = [], pigeonReady = false, cooCD = 0;
  function initPigeons() {
    if (pigeonReady) return;
    pigeonReady = true;
    var gBody = new THREE.SphereGeometry(0.17, 12, 10);
    var gHead = new THREE.SphereGeometry(0.095, 10, 8);
    var gBeak = new THREE.ConeGeometry(0.035, 0.1, 6);
    var gTail = new THREE.BoxGeometry(0.13, 0.035, 0.22);
    var gWingL = new THREE.BoxGeometry(0.13, 0.028, 0.22); gWingL.translate(0.065, 0, 0);
    var gWingR = new THREE.BoxGeometry(0.13, 0.028, 0.22); gWingR.translate(-0.065, 0, 0);
    var gEye = new THREE.SphereGeometry(0.019, 6, 6);
    var cols = [
      ['#9aa4b8', '#c9d1de'], ['#7f8798', '#aab3c4'], ['#d8dbe4', '#f2f4f8'],
      ['#8c7f78', '#b6a89f'], ['#a8b0c0', '#d6dbe6'], ['#6f7686', '#b7bfd0']
    ];
    for (var i = 0; i < 14; i++) {
      var col = pick(cols);
      var mg = new THREE.Group();
      var bMat = M(col[0], { rough: 0.88 });
      var wMat = M(col[1], { rough: 0.88 });
      var body = new THREE.Mesh(gBody, bMat);
      body.scale.set(0.85, 0.82, 1.3);
      body.castShadow = true;
      mg.add(body);
      var head = new THREE.Mesh(gHead, bMat);
      head.position.set(0, 0.15, 0.19);
      head.castShadow = true;
      mg.add(head);
      var beak = new THREE.Mesh(gBeak, M('#e8a04a', { rough: 0.6 }));
      beak.rotation.x = Math.PI / 2;
      beak.position.set(0, 0.135, 0.28);
      mg.add(beak);
      var tail = new THREE.Mesh(gTail, wMat);
      tail.position.set(0, 0.025, -0.26);
      tail.rotation.x = -0.2;
      mg.add(tail);
      var wl = new THREE.Mesh(gWingL, wMat);
      wl.position.set(-0.1, 0.035, 0.03);
      mg.add(wl);
      var wr = new THREE.Mesh(gWingR, wMat);
      wr.position.set(0.1, 0.035, 0.03);
      mg.add(wr);
      [-1, 1].forEach(function (s) {
        var e = new THREE.Mesh(gEye, M('#2a2a33', { rough: 0.4 }));
        e.position.set(s * 0.06, 0.17, 0.245);
        mg.add(e);
      });
      mg.scale.setScalar(1.25);
      mg.visible = false;
      world.add(mg);
      pigeons.push({
        group: mg, wingL: wl, wingR: wr, head: head, state: 'off', t: 0, phase: rnd(0, 6),
        speedFly: rnd(4.6, 6.6), target: new THREE.Vector3(), perchC: null, perchT: 0,
        human: null, eatBread: null, eatT: 0, groundY: SY + 0.16, mode: null
      });
    }
  }

  function pickBreadSpot() {
    var cand = [];
    breads.forEach(function (b) { if (!b.taken) cand.push(b); });
    return cand.length ? pick(cand) : null;
  }

  function launchPigeonFlock(x, z) {
    var busy = 0;
    pigeons.forEach(function (pg) { if (pg.state !== 'off') busy++; });
    var list = [];
    pigeons.forEach(function (pg) { if (pg.state === 'off') list.push(pg); });
    var cnt = Math.min(12 - busy, list.length, 12);
    for (var i = 0; i < cnt; i++) {
      var pg = list[i];
      var b = pickBreadSpot();
      pg.state = 'fly'; pg.t = 0; pg.mode = 'bread'; pg.perchC = null; pg.human = null;
      pg.eatBread = b;
      pg.group.visible = true;
      pg.wingL.rotation.z = -0.5; pg.wingR.rotation.z = 0.5;
      if (Math.random() < 0.5) {
        pg.group.position.set(x + rnd(-8, 8), rnd(8.5, 12), z + rnd(-7, 1));
      } else {
        pg.group.position.set(x + (Math.random() < 0.5 ? -1 : 1) * rnd(9, 14), rnd(6, 10), z + rnd(-4, 4));
      }
      pg.group.rotation.y = rnd(0, Math.PI * 2);
      if (b) {
        pg.groundY = b.mesh.position.y + 0.02;
        pg.target.set(b.mesh.position.x, SY + 0.17, b.mesh.position.z);
      } else {
        pg.target.set(x + rnd(-1.2, 1.2), SY + 0.17, z + rnd(-1.2, 1.2));
      }
    }
    Sfx.flap();
    setTimeout(function () { Sfx.flap(); }, 230);
  }

  function countPigeonsOn(c) {
    var n = 0;
    pigeons.forEach(function (pg) { if (pg.state === 'perch' && pg.perchC === c) n++; });
    return n;
  }

  function panicCitizen(c) {
    if (c.state === 'grabbed' || c.state === 'abduct' || c.state === 'hole' || c.state === 'trash' || c.state === 'tornado') return;
    if (c.state === 'sit') { c.y = 0; c.group.position.y = SY; }
    c.panicT = 2.6;
    c.state = 'walk';
    c.t = 0;
    c.target.set(clamp(c.group.position.x + rnd(-5, 5), -5.5, 5.5), 0, clamp(c.group.position.z + rnd(-3, 6), 1, 8));
    setFace(c, 'surprise', 2.4);
    sayBubble(c.group, pick(['으악 비둘기!!', '내 머리!!', '비둘기가 왜!!']), 1.9);
    Sfx.squeak();
  }

  function pigeonPerch(pg, c) {
    if (!c || countPigeonsOn(c) >= 2) { pigeonScare(pg, true); return; }
    pg.state = 'perch'; pg.t = 0; pg.perchC = c; pg.perchT = rnd(2.4, 5.0);
    pg.mode = 'perch'; pg.human = null;
    pg.group.rotation.y = c.group.rotation.y + Math.PI;
    Sfx.coo();
    panicCitizen(c);
  }

  function pigeonScare(pg, quiet) {
    if (pg.state === 'off' || pg.state === 'leave') return;
    pg.state = 'leave'; pg.t = 0;
    pg.perchC = null; pg.human = null; pg.eatBread = null;
    pg.target.set(pg.group.position.x + rnd(-5, 5), 15 + rnd(0, 4), pg.group.position.z + rnd(-4, 4));
    pg.group.visible = true;
    if (!quiet) Sfx.flap();
  }

  function scarePigeonsNear(x, z, r) {
    var n = 0;
    pigeons.forEach(function (pg) {
      if (pg.state === 'off' || pg.state === 'leave') return;
      if (Math.hypot(pg.group.position.x - x, pg.group.position.z - z) < r) { pigeonScare(pg, n > 0); n++; }
    });
    if (n) Sfx.flap();
  }
  function scarePigeonsOn(c) {
    var n = 0;
    pigeons.forEach(function (pg) {
      if (pg.state === 'off' || pg.state === 'leave') return;
      if (pg.perchC === c) { pigeonScare(pg, n > 0); n++; }
    });
    if (n) Sfx.flap();
  }

  function pickNextPigeonTarget(pg) {
    pg.mode = null; pg.human = null;
    var best = null, bd = 10;
    citizens.forEach(function (c) {
      if (c.state !== 'walk' && c.state !== 'idle' && c.state !== 'sit') return;
      if (countPigeonsOn(c) >= 2) return;
      var d = Math.hypot(c.group.position.x - pg.group.position.x, c.group.position.z - pg.group.position.z);
      if (d < bd) { bd = d; best = c; }
    });
    if (best && Math.random() < 0.8) {
      pg.human = best;
      pg.mode = 'human';
      pg.state = 'fly'; pg.t = 0;
      pg.target.set(best.group.position.x, best.group.position.y + 2.14 * (best.scaleNow || 1), best.group.position.z);
      Sfx.flap();
      return;
    }
    var b = pickBreadSpot();
    if (b) {
      pg.mode = 'bread';
      pg.eatBread = b;
      pg.groundY = b.mesh.position.y + 0.02;
      pg.target.set(b.mesh.position.x, SY + 0.17, b.mesh.position.z);
      pg.state = 'fly'; pg.t = 0;
      return;
    }
    pigeonScare(pg, true);
  }

  function updatePigeons(dt, t) {
    cooCD -= dt;
    var quiet = false;
    for (var i = 0; i < pigeons.length; i++) {
      var pg = pigeons[i];
      if (pg.state === 'off') continue;
      var g = pg.group;
      pg.t += dt;
      var flying = (pg.state === 'fly' || pg.state === 'leave');
      if (flying) {
        var fl = Math.sin(t * 24 + pg.phase);
        pg.wingL.rotation.z = -0.55 - fl * 0.8;
        pg.wingR.rotation.z = 0.55 + fl * 0.8;
        g.rotation.x = 0;
      } else {
        pg.wingL.rotation.z = damp(pg.wingL.rotation.z, -0.12, 8, dt);
        pg.wingR.rotation.z = damp(pg.wingR.rotation.z, 0.12, 8, dt);
      }

      if (pg.state === 'fly') {
        if (pg.mode === 'human') {
          var hc = pg.human;
          if (!hc || (hc.state !== 'walk' && hc.state !== 'idle' && hc.state !== 'sit')) { pigeonScare(pg, true); continue; }
          pg.target.set(hc.group.position.x, hc.group.position.y + 2.14 * (hc.scaleNow || 1), hc.group.position.z);
        }
        var dv = pg.target.clone().sub(g.position);
        var dist = dv.length();
        if (dist < 0.42) {
          if (pg.mode === 'bread') {
            pg.state = 'eat'; pg.t = 0; pg.eatT = rnd(1.4, 2.8);
            g.position.y = SY + 0.17;
            if (!pg.eatBread || pg.eatBread.taken) { var nb = pickBreadSpot(); if (nb) pg.eatBread = nb; }
          } else {
            pigeonPerch(pg, pg.human);
          }
        } else {
          dv.multiplyScalar(Math.min(dist, pg.speedFly * dt) / dist);
          g.position.add(dv);
          g.rotation.y = Math.atan2(dv.x, dv.z);
        }
      } else if (pg.state === 'eat') {
        g.position.y = (pg.groundY || SY + 0.16) + Math.abs(Math.sin(t * 9 + pg.phase)) * 0.02;
        pg.head.rotation.x = Math.sin(t * 11 + pg.phase) > 0.2 ? 0.75 : -0.15;
        if (Math.random() < dt * 2.4) {
          spawnPart(g.position.x + rnd(-0.25, 0.25), SY + 0.12, g.position.z + rnd(-0.25, 0.25),
            rnd(-0.7, 0.7), rnd(0.3, 1.2), rnd(-0.7, 0.7), 'smoke', rnd(0.12, 0.22), 0.5);
        }
        if (pg.t > pg.eatT) {
          if (pg.eatBread) { pg.eatBread.taken = true; pg.eatBread = null; }
          pg.head.rotation.x = 0;
          pickNextPigeonTarget(pg);
        }
      } else if (pg.state === 'perch') {
        var c = pg.perchC;
        if (!c || (c.state !== 'walk' && c.state !== 'idle' && c.state !== 'sit')) { pigeonScare(pg, true); continue; }
        var s = c.scaleNow || 1;
        g.position.set(c.group.position.x, c.group.position.y + 2.26 * s + Math.sin(t * 3 + pg.phase) * 0.012, c.group.position.z);
        g.rotation.y = c.group.rotation.y + Math.PI;
        pg.perchT -= dt;
        quiet = true;
        if (pg.perchT <= 0) pigeonScare(pg);
      } else if (pg.state === 'leave') {
        var dl = pg.target.clone().sub(g.position);
        var dd = dl.length();
        if (dd < 0.6 || g.position.y > 17) { pg.state = 'off'; g.visible = false; continue; }
        dl.multiplyScalar(Math.min(dd, 7.5 * dt) / dd);
        g.position.add(dl);
        g.rotation.y = Math.atan2(dl.x, dl.z);
      }
    }
    if (quiet && cooCD <= 0) { cooCD = rnd(1.8, 3.6); Sfx.coo(); }
  }

  function updateBreads(dt, t) {
    for (var i = breads.length - 1; i >= 0; i--) {
      var b = breads[i];
      if (b.taken) {
        b.shrink -= dt * 3.6;
        if (b.shrink <= 0.02) { world.remove(b.mesh); breads.splice(i, 1); continue; }
        b.mesh.scale.setScalar(Math.max(0.02, b.shrink));
        b.mesh.position.y += dt * 0.45;
        continue;
      }
      b.life += dt;
      if (b.mesh.position.y > b.ground + 0.005 || b.vy !== 0) {
        b.vy -= 20 * dt;
        b.mesh.position.y += b.vy * dt;
        b.mesh.position.x += b.vx * dt;
        b.mesh.position.z += b.vz * dt;
        b.mesh.rotation.z += b.spin * dt * 0.35;
        if (b.mesh.position.y <= b.ground) {
          b.mesh.position.y = b.ground;
          if (Math.abs(b.vy) > 1.8) { b.vy = -b.vy * 0.38; b.vx *= 0.7; b.vz *= 0.7; }
          else { b.vy = 0; b.vx = 0; b.vz = 0; b.mesh.rotation.z = 0; }
        }
      }
      if (b.life > 26) b.taken = true;
    }
  }

  /* =========================================================
     시민 (3D 인물)
     ========================================================= */
  var SKINS = ['#ffdcc2', '#f8c9a4', '#eab189', '#dda079', '#ffd3b3', '#c98f66'];
  var SHIRTS = ['#ff8c8c', '#ffb457', '#ffd93d', '#8de08a', '#63c8f2', '#9b8cff', '#ff9ecd', '#7de0d3', '#fafafa', '#5b74e8', '#ff7043', '#b0e57c'];
  var PANTS = ['#3f4a63', '#5a4a7a', '#2f6f8f', '#7a5230', '#43484f', '#c96a8a', '#2d3a5a', '#8a6a4a'];
  var HAIRC = ['#2b2430', '#4a3428', '#6b4a2c', '#1f1f2b', '#8a5a3a', '#c9a063', '#3c2f4a', '#a85a3a'];
  var SHOEC = ['#2d2b33', '#f4f4f4', '#e05a5a', '#3a7bbf', '#f0c24b'];

  var citizens = [];
  var citizenId = 0;

  function makeCitizen(opt) {
    opt = opt || {};
    var root = new THREE.Group();
    var body = new THREE.Group();
    root.add(body);

    var skin = opt.skin || pick(SKINS);
    var shirt = opt.shirt || pick(SHIRTS);
    var pants = opt.pants || pick(PANTS);
    var hair = opt.hair || pick(HAIRC);
    var shoe = pick(SHOEC);
    var style = opt.style || pick(['bob', 'short', 'pony', 'bun', 'cap', 'beanie', 'afro', 'long']);
    var outfit = opt.outfit || pick(['hoodie', 'jacket', 'dress', 'tee']);
    var scale = opt.scale || 1;

    var skinMat = new THREE.MeshStandardMaterial({ color: skin, roughness: 0.7 });
    var headMat = new THREE.MeshStandardMaterial({ color: skin, roughness: 0.68 });
    var hairMat = new THREE.MeshStandardMaterial({ color: hair, roughness: 0.72 });
    var shirtMat = new THREE.MeshStandardMaterial({ color: shirt, roughness: 0.88 });
    var pantsMat = new THREE.MeshStandardMaterial({ color: pants, roughness: 0.9 });

    /* --- 다리 --- */
    function makeLeg(sx) {
      var pivot = new THREE.Group();
      pivot.position.set(sx, 0.73, 0);
      var leg = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.078, 0.6, 10), pantsMat);
      leg.position.y = -0.31;
      leg.castShadow = true;
      pivot.add(leg);
      var shoeM = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.26), new THREE.MeshStandardMaterial({ color: shoe, roughness: 0.75 }));
      shoeM.position.set(0, -0.68, 0.05);
      shoeM.castShadow = true;
      pivot.add(shoeM);
      body.add(pivot);
      return pivot;
    }
    var legL = makeLeg(-0.12), legR = makeLeg(0.12);

    /* --- 몸통 --- */
    var torso = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 14), shirtMat);
    torso.scale.set(0.29, 0.35, 0.21);
    torso.position.y = 1.14;
    torso.castShadow = true;
    body.add(torso);
    /* 허리 */
    var hips = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), pantsMat);
    hips.scale.set(0.24, 0.16, 0.19);
    hips.position.y = 0.82;
    hips.castShadow = true;
    body.add(hips);

    /* 옷 디테일 */
    if (outfit === 'hoodie') {
      var hood = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.055, 8, 14, Math.PI * 1.25), shirtMat);
      hood.position.set(0, 1.35, -0.1);
      hood.rotation.x = Math.PI / 2;
      hood.rotation.z = Math.PI * 0.38;
      hood.castShadow = true;
      body.add(hood);
      var pocket = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.12, 0.04), M(shade(shirt, -12), { rough: 0.9 }));
      pocket.position.set(0, 1.0, 0.19);
      body.add(pocket);
      [-1, 1].forEach(function (s) {
        var str = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.16, 5), M('#f7f1e6'));
        str.position.set(s * 0.06, 1.24, 0.2);
        body.add(str);
      });
    } else if (outfit === 'jacket') {
      var collar = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.04, 6, 12), M(shade(shirt, 14), { rough: 0.8 }));
      collar.position.set(0, 1.38, 0.02);
      collar.rotation.x = Math.PI / 2;
      body.add(collar);
      var zip = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.42, 0.03), M('#e8e2d4', { rough: 0.5, metal: 0.3 }));
      zip.position.set(0, 1.10, 0.205);
      body.add(zip);
      var hem = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.34), M(shade(shirt, -16), { rough: 0.9 }));
      hem.position.set(0, 0.88, 0);
      hem.scale.x = 0.95;
      body.add(hem);
    } else if (outfit === 'dress') {
      var skirt = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.42, 14), shirtMat);
      skirt.position.set(0, 0.86, 0);
      skirt.castShadow = true;
      body.add(skirt);
      var col = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.035, 6, 12), M('#fdf7ee', { rough: 0.8 }));
      col.position.set(0, 1.4, 0.01);
      col.rotation.x = Math.PI / 2;
      body.add(col);
    } else {
      var cuffL = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.09, 0.09, 8), M(shade(shirt, -12)));
      cuffL.position.set(-0.28, 1.22, 0); cuffL.rotation.z = 0.4; body.add(cuffL);
      var cuffR = cuffL.clone(); cuffR.position.x = 0.28; cuffR.rotation.z = -0.4; body.add(cuffR);
    }

    /* --- 팔 --- */
    function makeArm(sx) {
      var pivot = new THREE.Group();
      pivot.position.set(sx * 0.285, 1.33, 0);
      var arm = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.05, 0.5, 9), shirtMat);
      arm.position.y = -0.25;
      arm.castShadow = true;
      pivot.add(arm);
      var hand = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), headMat);
      hand.position.y = -0.52;
      hand.castShadow = true;
      pivot.add(hand);
      pivot.rotation.z = sx * 0.12;
      body.add(pivot);
      return pivot;
    }
    var armL = makeArm(-1), armR = makeArm(1);

    /* --- 머리 --- */
    var headG = new THREE.Group();
    headG.position.y = 1.76;
    body.add(headG);
    var head = new THREE.Mesh(new THREE.SphereGeometry(0.44, 22, 18), headMat);
    head.scale.set(1, 1.02, 0.97);
    head.castShadow = true;
    headG.add(head);

    /* 목 */
    var neck = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.12, 10), skinMat);
    neck.position.y = -0.45;
    headG.add(neck);

    /* --- 헤어 스타일 --- */
    var hairParts = [];
    function hairCap(r, theta) {
      var m = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14, 0, Math.PI * 2, 0, theta), hairMat);
      m.castShadow = true;
      headG.add(m);
      hairParts.push(m);
      return m;
    }
    function addHair(m) { headG.add(m); hairParts.push(m); return m; }
    var cap = hairCap(0.452, Math.PI * 0.52);

    function backHair(theta) {
      var m = new THREE.Mesh(new THREE.SphereGeometry(0.465, 18, 14, Math.PI, Math.PI, 0, theta || Math.PI * 0.82), hairMat);
      m.castShadow = true;
      headG.add(m);
      hairParts.push(m);
      return m;
    }
    if (style === 'bob') {
      backHair(Math.PI * 0.86);
      [-1, 1].forEach(function (s) {
        var side = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), hairMat);
        side.scale.set(0.75, 1.7, 0.95);
        side.position.set(s * 0.38, -0.2, 0.05);
        addHair(side);
      });
      cap.scale.set(1.04, 1.02, 1.02);
      var fr = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 10), hairMat);
      fr.scale.set(1.18, 0.3, 0.45);
      fr.position.set(0, 0.26, 0.3);
      addHair(fr);
    } else if (style === 'pony') {
      var pTail = new THREE.Mesh(THREE.CapsuleGeometry ? new THREE.CapsuleGeometry(0.1, 0.4, 6, 10) : new THREE.CylinderGeometry(0.1, 0.06, 0.5, 8), hairMat);
      pTail.position.set(0, -0.1, -0.42);
      pTail.rotation.x = -0.5;
      addHair(pTail);
      var band = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.03, 6, 12), M('#ff6f96'));
      band.position.set(0, 0.12, -0.36);
      band.rotation.x = 1.1;
      addHair(band);
      backHair(Math.PI * 0.7);
      var fringe2 = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), hairMat);
      fringe2.scale.set(1.15, 0.34, 0.42);
      fringe2.position.set(0, 0.25, 0.29);
      addHair(fringe2);
    } else if (style === 'short') {
      var sp = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.22, 8), hairMat);
      sp.position.set(0.05, 0.44, -0.05);
      sp.rotation.z = -0.3;
      addHair(sp);
      var fringe3 = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 10), hairMat);
      fringe3.scale.set(1.3, 0.4, 0.5);
      fringe3.position.set(-0.05, 0.24, 0.25);
      addHair(fringe3);
    } else if (style === 'bun') {
      var bun = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), hairMat);
      bun.position.set(0, 0.36, -0.26);
      addHair(bun);
      var fringe4 = new THREE.Mesh(new THREE.SphereGeometry(0.27, 14, 10), hairMat);
      fringe4.scale.set(1.3, 0.42, 0.55);
      fringe4.position.set(0, 0.22, 0.26);
      addHair(fringe4);
    } else if (style === 'cap') {
      cap.visible = false;
      var capTop = new THREE.Mesh(new THREE.SphereGeometry(0.47, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.46), M(opt.capColor || '#4a7fd0', { rough: 0.8 }));
      capTop.castShadow = true;
      headG.add(capTop);
      var brim = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.05, 16, 1, false, -Math.PI * 0.5, Math.PI), M(opt.capColor || '#4a7fd0', { rough: 0.8 }));
      brim.position.set(0, 0.2, 0.3);
      brim.rotation.x = 0.06;
      headG.add(brim);
      var fringe5 = new THREE.Mesh(new THREE.SphereGeometry(0.4, 16, 12), hairMat);
      fringe5.scale.set(1.02, 0.5, 0.6);
      fringe5.position.set(0, -0.12, -0.08);
      addHair(fringe5);
    } else if (style === 'beanie') {
      cap.visible = false;
      var bn = new THREE.Mesh(new THREE.CylinderGeometry(0.435, 0.465, 0.32, 18), M(opt.capColor || '#e05a7a', { rough: 0.9 }));
      bn.position.y = 0.36;
      bn.castShadow = true;
      headG.add(bn);
      var bnTop = new THREE.Mesh(new THREE.SphereGeometry(0.44, 18, 10), M(opt.capColor || '#e05a7a', { rough: 0.9 }));
      bnTop.scale.set(1, 0.42, 1);
      bnTop.position.y = 0.52;
      headG.add(bnTop);
      var pom = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), M('#fdf7ee', { rough: 0.95 }));
      pom.position.y = 0.72;
      headG.add(pom);
      var bnRim = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.05, 8, 20), M(shade(opt.capColor || '#e05a7a', -10), { rough: 0.95 }));
      bnRim.position.y = 0.2;
      bnRim.rotation.x = Math.PI / 2;
      headG.add(bnRim);
    } else if (style === 'afro') {
      var afo = new THREE.Group();
      for (var ao = 0; ao < 7; ao++) {
        var ang = (ao / 7) * Math.PI * 2;
        var puff = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), hairMat);
        puff.position.set(Math.cos(ang) * 0.28, 0.22 + (ao % 2) * 0.1, Math.sin(ang) * 0.24 - 0.06);
        puff.castShadow = true;
        afo.add(puff);
      }
      var top = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 12), hairMat);
      top.position.set(0, 0.36, -0.02);
      afo.add(top);
      headG.add(afo);
      hairParts.push(afo);
    } else if (style === 'long') {
      var longBack = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.34, 0.9, 14, 1, true), hairMat);
      longBack.position.set(0, -0.3, -0.16);
      addHair(longBack);
      var fringe6 = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 10), hairMat);
      fringe6.scale.set(1.32, 0.46, 0.55);
      fringe6.position.set(0, 0.23, 0.26);
      addHair(fringe6);
    }

    /* --- 얼굴 --- */
    var face = new THREE.Group();
    face.position.set(0, -0.02, 0);
    headG.add(face);

    var eyeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 });
    var pupilMat = new THREE.MeshStandardMaterial({ color: 0x2b2233, roughness: 0.4 });
    var mouthMat = new THREE.MeshStandardMaterial({ color: 0x9c3a42, roughness: 0.6 });

    function eye(sx) {
      var e = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 10), eyeMat);
      e.scale.set(0.085, 0.105, 0.055);
      e.position.set(sx * 0.145, 0.02, 0.395);
      face.add(e);
      return e;
    }
    var eyeL = eye(-1), eyeR = eye(1);
    function pupil(sx) {
      var p = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), pupilMat);
      p.scale.set(0.048, 0.052, 0.03);
      p.position.set(sx * 0.145, 0.015, 0.432);
      face.add(p);
      return p;
    }
    var pupilL = pupil(-1), pupilR = pupil(1);
    var glintL = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 5), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    glintL.position.set(-0.128, 0.045, 0.452); face.add(glintL);
    var glintR = glintL.clone(); glintR.position.x = 0.162; face.add(glintR);

    function brow(sx) {
      var b = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.026, 0.025), hairMat);
      b.position.set(sx * 0.15, 0.135, 0.4);
      b.rotation.z = -sx * 0.12;
      face.add(b);
      return b;
    }
    var browL = brow(-1), browR = brow(1);

    var nose = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), headMat);
    nose.position.set(0, -0.035, 0.435);
    face.add(nose);

    var mouthSmile = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.017, 6, 12, Math.PI), mouthMat);
    mouthSmile.position.set(0, -0.135, 0.412);
    mouthSmile.rotation.z = Math.PI;
    face.add(mouthSmile);
    var mouthO = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), mouthMat);
    mouthO.scale.set(0.055, 0.07, 0.035);
    mouthO.position.set(0, -0.155, 0.412);
    mouthO.visible = false;
    face.add(mouthO);
    var mouthFlat = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.022, 0.02), mouthMat);
    mouthFlat.position.set(0, -0.145, 0.415);
    mouthFlat.visible = false;
    face.add(mouthFlat);
    var mouthSad = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.016, 6, 12, Math.PI), mouthMat);
    mouthSad.position.set(0, -0.19, 0.412);
    mouthSad.visible = false;
    face.add(mouthSad);
    var mouthBig = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 10), mouthMat);
    mouthBig.scale.set(0.085, 0.06, 0.03);
    mouthBig.position.set(0, -0.15, 0.412);
    mouthBig.visible = false;
    face.add(mouthBig);

    var blushMat = new THREE.MeshBasicMaterial({ color: 0xff8fa0, transparent: true, opacity: 0.55 });
    var blushL = new THREE.Mesh(new THREE.CircleGeometry(0.07, 12), blushMat);
    blushL.position.set(-0.235, -0.075, 0.35);
    blushL.rotation.y = -0.3;
    blushL.visible = false;
    face.add(blushL);
    var blushR = blushL.clone(); blushR.position.x = 0.235; blushR.rotation.y = 0.3; face.add(blushR);

    /* X 눈 */
    function xEye(sx) {
      var g2 = new THREE.Group();
      g2.position.set(sx * 0.145, 0.02, 0.425);
      [-1, 1].forEach(function (d) {
        var bar = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.02, 0.02), mouthMat);
        bar.rotation.z = d * 0.8;
        g2.add(bar);
      });
      g2.visible = false;
      face.add(g2);
      return g2;
    }
    var xL = xEye(-1), xR = xEye(1);

    /* ₩ 눈 */
    function wonEye(sx) {
      var s = icon('won', 0.17);
      s.position.set(sx * 0.15, 0.03, 0.44);
      s.visible = false;
      face.add(s);
      return s;
    }
    var wonL = wonEye(-1), wonR = wonEye(1);

    /* 안경 · 선글라스 */
    if (opt.glasses) {
      [-1, 1].forEach(function (s) {
        var frame = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.014, 6, 14), M('#2b2b33', { rough: 0.5, metal: 0.4 }));
        frame.position.set(s * 0.15, 0.02, 0.435);
        face.add(frame);
      });
      var bridge = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.014, 0.014), M('#2b2b33'));
      bridge.position.set(0, 0.03, 0.44);
      face.add(bridge);
    }
    if (opt.shades) {
      [-1, 1].forEach(function (s) {
        var lens = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.11, 0.035), M('#20212a', { rough: 0.2, metal: 0.5 }));
        lens.position.set(s * 0.15, 0.025, 0.43);
        face.add(lens);
      });
      var br = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.02, 0.03), M('#20212a'));
      br.position.set(0, 0.04, 0.43);
      face.add(br);
    }

    /* 머리 위 아이콘 */
    var moodIcon = icon('star', 0.4);
    moodIcon.position.set(0, 0.72, 0);
    moodIcon.visible = false;
    headG.add(moodIcon);

    /* 가방 · 헤드폰 · 목도리 */
    if (opt.bag) {
      var bagM = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.36, 0.16), M(opt.bag, { rough: 0.8 }));
      bagM.position.set(0, 1.08, -0.24);
      bagM.castShadow = true;
      body.add(bagM);
      var strap = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.52, 0.025), M(opt.bag, { rough: 0.8 }));
      strap.position.set(-0.16, 1.2, 0.1);
      strap.rotation.z = 0.32;
      body.add(strap);
    }
    if (opt.phones) {
      var band = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.035, 6, 16, Math.PI), M('#3a3f4a', { rough: 0.5 }));
      band.position.set(0, 0.06, -0.02);
      band.rotation.z = 0;
      headG.add(band);
      [-1, 1].forEach(function (s) {
        var cupM = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.07, 12), M('#4a505c', { rough: 0.6 }));
        cupM.rotation.z = Math.PI / 2;
        cupM.position.set(s * 0.45, -0.02, 0);
        headG.add(cupM);
      });
    }
    if (opt.scarf) {
      var scarf = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.06, 8, 16), M(opt.scarf, { rough: 0.95 }));
      scarf.position.set(0, -0.42, 0);
      scarf.rotation.x = Math.PI / 2;
      headG.add(scarf);
      var tail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.3, 0.06), M(opt.scarf, { rough: 0.95 }));
      tail.position.set(0.1, -0.58, 0.12);
      headG.add(tail);
    }

    /* 크기는 group.scale 로만 제어 (baseScale) */

    var c = {
      id: ++citizenId,
      group: root, body: body, headG: headG, torso: torso,
      headMat: headMat, hairMat: hairMat, shirtMat: shirtMat, pantsMat: pantsMat,
      skin: skin, shirt: shirt, hairColor: hair,
      legL: legL, legR: legR, armL: armL, armR: armR,
      f: {
        eyeL: eyeL, eyeR: eyeR, pupilL: pupilL, pupilR: pupilR, glintL: glintL, glintR: glintR,
        browL: browL, browR: browR, mouthSmile: mouthSmile, mouthO: mouthO, mouthFlat: mouthFlat,
        mouthSad: mouthSad, mouthBig: mouthBig, blushL: blushL, blushR: blushR, xL: xL, xR: xR,
        wonL: wonL, wonR: wonR, icon: moodIcon
      },
      style: style, outfit: outfit, baseScale: scale, scaleNow: scale, sizeMode: 0,
      state: 'walk', t: rnd(0, 3), phase: rnd(0, 6), face: 'idle', faceT: 0,
      vy: 0, y: 0, vel: new THREE.Vector3(), walkSpeed: rnd(0.9, 1.7),
      target: new THREE.Vector3(rnd(-5, 5), 0, rnd(2, 5)),
      grabT: 0, spin: 0, coffeeT: 0, spicyT: 0, shockT: 0, dizzyT: 0, wetT: 0, sitT: 0,
      tumble: 0, cool: 0, abY: 0, abDelay: 0, abFall: false, panicT: 0, alienT: 0, alienG: null
    };
    root.position.set(opt.x === undefined ? rnd(-4, 4) : opt.x, SY, opt.z === undefined ? rnd(2, 5) : opt.z);
    root.rotation.y = rnd(-Math.PI, Math.PI);
    world.add(root);
    root.traverse(function (o) {
      if (o.isMesh) {
        o.userData.citizen = c;
        pickables.push(o);
        if (o.geometry && o.geometry.type === 'SphereGeometry') o.castShadow = true;
      }
    });
    face.traverse(function (o) { if (o.isMesh && o.castShadow) o.castShadow = false; });
    citizens.push(c);
    return c;
  }

  /* 표정 */
  function setFace(c, name, dur) {
    c.face = name;
    c.faceT = dur === undefined ? 0 : dur;
    var f = c.f;
    f.mouthSmile.visible = false; f.mouthO.visible = false; f.mouthFlat.visible = false;
    f.mouthSad.visible = false; f.mouthBig.visible = false;
    f.blushL.visible = false; f.blushR.visible = false;
    f.xL.visible = false; f.xR.visible = false;
    f.wonL.visible = false; f.wonR.visible = false;
    f.eyeL.visible = true; f.eyeR.visible = true;
    f.pupilL.visible = true; f.pupilR.visible = true;
    f.glintL.visible = true; f.glintR.visible = true;
    f.icon.visible = false;
    f.eyeL.scale.set(0.085, 0.105, 0.055); f.eyeR.scale.set(0.085, 0.105, 0.055);
    f.eyeL.position.y = 0.02; f.eyeR.position.y = 0.02;
    f.browL.position.y = 0.135; f.browR.position.y = 0.135;
    f.browL.rotation.z = 0.12; f.browR.rotation.z = -0.12;
    c.headMat.color.set(c.skin);
    c.hairMat.color.set(c.hairColor);

    if (name === 'idle') {
      f.mouthSmile.visible = true;
      f.mouthSmile.scale.set(1, 1, 1);
      f.mouthSmile.position.y = -0.135;
    } else if (name === 'happy') {
      f.mouthSmile.visible = true;
      f.mouthSmile.scale.set(1.4, 1.5, 1);
      f.mouthSmile.position.y = -0.125;
      f.eyeL.scale.set(0.085, 0.045, 0.05); f.eyeR.scale.set(0.085, 0.045, 0.05);
      f.pupilL.visible = false; f.pupilR.visible = false;
      f.glintL.visible = false; f.glintR.visible = false;
      f.blushL.visible = true; f.blushR.visible = true;
    } else if (name === 'grin') {
      f.mouthBig.visible = true;
      f.eyeL.scale.set(0.09, 0.06, 0.05); f.eyeR.scale.set(0.09, 0.06, 0.05);
      f.blushL.visible = true; f.blushR.visible = true;
    } else if (name === 'surprise') {
      f.eyeL.scale.set(0.11, 0.135, 0.06); f.eyeR.scale.set(0.11, 0.135, 0.06);
      f.pupilL.scale.set(0.038, 0.04, 0.03); f.pupilR.scale.set(0.038, 0.04, 0.03);
      f.mouthO.visible = true;
      f.browL.position.y = 0.175; f.browR.position.y = 0.175;
    } else if (name === 'sad') {
      f.mouthSad.visible = true;
      f.browL.position.y = 0.145; f.browR.position.y = 0.145;
      f.browL.rotation.z = -0.3; f.browR.rotation.z = 0.3;
    } else if (name === 'won') {
      f.wonL.visible = true; f.wonR.visible = true;
      f.eyeL.visible = false; f.eyeR.visible = false;
      f.pupilL.visible = false; f.pupilR.visible = false;
      f.glintL.visible = false; f.glintR.visible = false;
      f.mouthO.visible = true;
    } else if (name === 'spicy') {
      f.mouthO.visible = true;
      f.eyeL.scale.set(0.1, 0.12, 0.06); f.eyeR.scale.set(0.1, 0.12, 0.06);
      f.browL.rotation.z = -0.4; f.browR.rotation.z = 0.4;
      f.blushL.visible = true; f.blushR.visible = true;
      c.headMat.color.set('#f4796a');
    } else if (name === 'shock') {
      f.xL.visible = true; f.xR.visible = true;
      f.eyeL.visible = false; f.eyeR.visible = false;
      f.pupilL.visible = false; f.pupilR.visible = false;
      f.glintL.visible = false; f.glintR.visible = false;
      f.mouthO.visible = true;
      c.headMat.color.set('#6b5a4a');
      c.hairMat.color.set('#2b2119');
    } else if (name === 'dizzy') {
      f.xL.visible = true; f.xR.visible = true;
      f.eyeL.visible = false; f.eyeR.visible = false;
      f.pupilL.visible = false; f.pupilR.visible = false;
      f.glintL.visible = false; f.glintR.visible = false;
      f.mouthFlat.visible = true;
      f.icon.material = new THREE.SpriteMaterial({ map: iconTex('star'), transparent: true, depthWrite: false });
      f.icon.visible = true;
    } else if (name === 'sleep') {
      f.mouthFlat.visible = true;
      f.eyeL.scale.set(0.085, 0.018, 0.05); f.eyeR.scale.set(0.085, 0.018, 0.05);
      f.pupilL.visible = false; f.pupilR.visible = false;
      f.glintL.visible = false; f.glintR.visible = false;
      f.icon.material = new THREE.SpriteMaterial({ map: iconTex('zzz'), transparent: true, depthWrite: false });
      f.icon.visible = true;
    } else if (name === 'wet') {
      f.eyeL.scale.set(0.09, 0.05, 0.05); f.eyeR.scale.set(0.09, 0.05, 0.05);
      f.mouthFlat.visible = true;
    }
  }

  function spawnCitizen(x, z, opt) {
    var c = makeCitizen(opt || {});
    c.group.position.set(x === undefined ? rnd(-4, 4) : x, SY, z === undefined ? rnd(2.5, 5) : z);
    c.group.scale.setScalar(0.01);
    c.pop = 1;
    setFace(c, 'happy', 1.6);
    Sfx.pop();
    for (var i = 0; i < 10; i++) {
      spawnPart(c.group.position.x, SY + 1.2, c.group.position.z, rnd(-2, 2), rnd(2, 5), rnd(-2, 2), 'sparkle', rnd(0.25, 0.5), 0.7);
    }
    return c;
  }

  /* ---------- 상태 효과 ---------- */
  function citizensNear(x, z, r, fn) {
    citizens.forEach(function (c) {
      var dx = c.group.position.x - x, dz = c.group.position.z - z;
      if (dx * dx + dz * dz < r * r) fn(c);
    });
  }

  function wetCitizen(c) {
    c.wetT = 3.5; c.shockT = 0;
    setFace(c, 'wet', 3.2);
    for (var i = 0; i < 10; i++) {
      spawnPart(c.group.position.x + rnd(-0.4, 0.4), SY + c.y + rnd(0.4, 2), c.group.position.z + rnd(-0.3, 0.3),
        rnd(-1.6, 1.6), rnd(-1, 2), rnd(-1.6, 1.6), 'drop', rnd(0.14, 0.26), 0.9);
    }
    Sfx.splash();
  }

  function drinkCoffee(c) {
    c.coffeeT = 7; c.spicyT = 0;
    setFace(c, 'happy', 7);
    var p = c.group.position;
    var cup = icon('cup', 0.6);
    cup.position.set(0, 2.3, 0.3);
    c.headG.add(cup);
    setTimeout(function () { c.headG.remove(cup); }, 1400);
    Sfx.sip();
    for (var i = 0; i < 8; i++) {
      spawnPart(p.x + rnd(-0.5, 0.5), SY + 1.9 + rnd(0, 0.5), p.z + rnd(-0.3, 0.3),
        rnd(-0.4, 0.4), rnd(1.4, 2.6), rnd(-0.4, 0.4), 'smoke', rnd(0.3, 0.6), 1.1);
    }
    toast('☕ 커피 파워! 3배속 질주!');
  }

  function eatTteok(c) {
    c.spicyT = 7; c.coffeeT = 0;
    setFace(c, 'spicy', 7);
    Sfx.fire();
    var p = c.group.position;
    for (var i = 0; i < 12; i++) {
      spawnPart(p.x + rnd(-0.2, 0.2), SY + 1.5, p.z + 0.45, rnd(-0.6, 0.6), rnd(1.5, 3), rnd(0.6, 2.4), 'fire', rnd(0.22, 0.4), 0.8);
    }
    toast('🌶️ 매워! 입에서 불이 나와요!');
  }

  function shockCitizen(c) {
    if (c.shockT > 0) return;
    scarePigeonsOn(c);
    c.shockT = 2.6;
    setFace(c, 'shock', 2.6);
    Sfx.zap();
    spit(c, 'spark', 2.4);
    c.vy = Math.max(c.vy, 2.2);
    c.state = 'air';
  }

  function dizzyCitizen(c, dur) {
    c.dizzyT = dur || 2.6;
    setFace(c, 'dizzy', c.dizzyT);
    Sfx.squeak();
  }

  function sitOnBench(c) {
    if (c.state === 'sit') { c.state = 'walk'; return true; }
    c.state = 'sit'; c.t = 0;
    c.group.position.set(bench.group.position.x + rnd(-0.6, 0.6), SY + 0.72, bench.group.position.z + 0.05);
    c.group.rotation.y = 0;
    setFace(c, 'sleep', 6);
    toast('🪑 벤치에서 스르르… 잠이 들어요');
    return true;
  }

  function swallowManhole(c) {
    c.state = 'hole'; c.t = 0;
    c.group.position.set(manhole.group.position.x, SY + 0.05, manhole.group.position.z);
    Sfx.plop();
    toast('🕳️ 풍덩! 하수구로 쏙 빨려 들어갔어요');
    for (var i = 0; i < 10; i++) {
      spawnPart(c.group.position.x, SY + 0.3, c.group.position.z, rnd(-1, 1), rnd(1, 2.5), rnd(-1, 1), 'splash', 0.22, 0.6);
    }
  }

  function spit(c, kind, size) {
    var sz = (size || 1) * 0.3;
    for (var i = 0; i < 3; i++) {
      spawnPart(c.group.position.x + rnd(-0.3, 0.3), SY + c.y + 2.3, c.group.position.z + rnd(-0.2, 0.2),
        rnd(-1.2, 1.2), rnd(1.5, 3), rnd(-1.2, 1.2), kind, sz, 0.9);
    }
  }

  /* ---------- 말풍선 (머리 위 짧은 대사) ---------- */
  var bubbles = [], bubbleCache = {};
  function bubbleTex(text) {
    if (bubbleCache[text]) return bubbleCache[text];
    var fs = 34, pad = 20;
    var mc = document.createElement('canvas').getContext('2d');
    mc.font = '800 ' + fs + 'px "Noto Sans KR", "Malgun Gothic", Arial, sans-serif';
    var tw = Math.ceil(mc.measureText(text).width);
    var w = Math.max(96, tw + pad * 2), h = fs + 22;
    var info = {};
    var t = canvasTex(w, h + 18, function (x) {
      x.clearRect(0, 0, w, h + 18);
      var r = 14;
      x.beginPath();
      x.moveTo(r + 3, 3); x.lineTo(w - r - 3, 3);
      x.quadraticCurveTo(w - 3, 3, w - 3, r + 3);
      x.lineTo(w - 3, h - r - 3);
      x.quadraticCurveTo(w - 3, h - 3, w - r - 3, h - 3);
      x.lineTo(w / 2 + 9, h - 3);
      x.lineTo(w / 2, h + 11);
      x.lineTo(w / 2 - 9, h - 3);
      x.lineTo(r + 3, h - 3);
      x.quadraticCurveTo(3, h - 3, 3, h - r - 3);
      x.lineTo(3, r + 3);
      x.quadraticCurveTo(3, 3, r + 3, 3);
      x.closePath();
      x.fillStyle = 'rgba(255,255,255,0.95)';
      x.fill();
      x.strokeStyle = 'rgba(70,58,110,0.38)';
      x.lineWidth = 3;
      x.stroke();
      x.fillStyle = '#2f2a46';
      x.font = '800 ' + fs + 'px "Noto Sans KR", "Malgun Gothic", Arial, sans-serif';
      x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText(text, w / 2, h / 2);
    });
    info.tex = t; info.w = w; info.h = h + 18;
    bubbleCache[text] = info;
    return info;
  }
  function sayBubble(parent, text, dur, y) {
    if (!parent) return null;
    var info = bubbleTex(text);
    var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: info.tex, transparent: true, depthWrite: false, depthTest: false }));
    var base = 0.6;
    sp.scale.set(base * info.w / info.h, base, 1);
    sp.position.set(0, y === undefined ? 2.75 : y, 0);
    sp.renderOrder = 8;
    parent.add(sp);
    bubbles.push({ sp: sp, parent: parent, t: 0, life: dur || 1.7, y0: y === undefined ? 2.75 : y });
    return sp;
  }

  /* 외계인 더듬이 · 녹색 피부 (납치됐다 돌아온 시민) */
  function giveAlienLook(c, dur) {
    if (c.alienT > 0) return;
    c.alienT = dur || 10;
    var g = new THREE.Group();
    var stalk = M('#4fae5c', { rough: 0.6 });
    [-1, 1].forEach(function (s) {
      var st = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.022, 0.32, 5), stalk);
      st.position.set(s * 0.13, 0.5, 0);
      st.rotation.z = -s * 0.34;
      g.add(st);
      var ball = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 6),
        new THREE.MeshStandardMaterial({ color: 0xa8ff8a, emissive: new THREE.Color(0x6cff3d), emissiveIntensity: 1.3, roughness: 0.5 }));
      ball.position.set(s * 0.18, 0.66, 0);
      g.add(ball);
    });
    c.headG.add(g);
    c.alienG = g;
    c.headMat.color.set('#9fe08a');
    c.hairMat.color.set('#5fbf6a');
  }

  /* ---------- 파티클 ---------- */
  var parts = [], partPool = [];
  var GRAV = { drop: 16, spark: 7, star: 1, heart: -1.6, fire: -2.4, smoke: -1.2, splash: 12, coin: 15, sparkle: -0.6, sweat: 12, smoke2: -1 };
  function spawnPart(x, y, z, vx, vy, vz, kind, size, life) {
    if (parts.length > 150) return;
    var s = partPool.pop();
    if (!s) {
      s = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false }));
      s.renderOrder = 5;
    }
    s.material.map = iconTex(kind);
    s.material.opacity = 1;
    s.material.blending = (kind === 'fire' || kind === 'spark' || kind === 'sparkle' || kind === 'star') ? THREE.AdditiveBlending : THREE.NormalBlending;
    s.material.needsUpdate = true;
    s.position.set(x, y, z);
    var sz = size || 0.4;
    s.scale.set(sz, sz, 1);
    s.visible = true;
    scene.add(s);
    parts.push({ s: s, vx: vx, vy: vy, vz: vz, g: GRAV[kind] === undefined ? 8 : GRAV[kind], t: 0, life: life || 0.9, size: sz, kind: kind });
  }

  function updateParts(dt) {
    for (var i = parts.length - 1; i >= 0; i--) {
      var p = parts[i];
      p.t += dt;
      if (p.t >= p.life) {
        scene.remove(p.s);
        p.s.visible = false;
        partPool.push(p.s);
        parts.splice(i, 1);
        continue;
      }
      p.vy -= p.g * dt;
      p.s.position.x += p.vx * dt;
      p.s.position.y += p.vy * dt;
      p.s.position.z += p.vz * dt;
      var k = p.t / p.life;
      p.s.material.opacity = k > 0.65 ? 1 - (k - 0.65) / 0.35 : 1;
      var sc = p.size * (1 + k * 0.35);
      p.s.scale.set(sc, sc, 1);
    }
  }

  /* =========================================================
     효과음 (Web Audio)
     ========================================================= */
  var Sfx = (function () {
    var ctx = null, master = null, muted = false;
    function ensure() {
      if (ctx) return true;
      try {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return false;
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = 0.5;
        master.connect(ctx.destination);
      } catch (e) { return false; }
      return true;
    }
    function tone(o) {
      if (!ensure()) return;
      var t0 = ctx.currentTime + (o.delay || 0);
      var osc = ctx.createOscillator();
      var g = ctx.createGain();
      osc.type = o.type || 'sine';
      osc.frequency.setValueAtTime(o.freq, t0);
      if (o.to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.to), t0 + o.dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(o.gain || 0.1, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + o.dur);
      osc.connect(g); g.connect(master);
      osc.start(t0); osc.stop(t0 + o.dur + 0.02);
    }
    var noiseBuf = null;
    function noise(o) {
      if (!ensure()) return;
      if (!noiseBuf) {
        noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 1.2, ctx.sampleRate);
        var d = noiseBuf.getChannelData(0);
        for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      var t0 = ctx.currentTime + (o.delay || 0);
      var src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      var flt = ctx.createBiquadFilter();
      flt.type = o.type || 'lowpass';
      flt.frequency.setValueAtTime(o.freq || 1200, t0);
      if (o.sweepTo) flt.frequency.exponentialRampToValueAtTime(Math.max(60, o.sweepTo), t0 + o.dur);
      flt.Q.value = o.q || 1;
      var g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(o.gain || 0.12, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + o.dur);
      src.connect(flt); flt.connect(g); g.connect(master);
      src.start(t0); src.stop(t0 + o.dur + 0.05);
    }
    return {
      unlock: function () { if (ensure() && ctx.state === 'suspended') ctx.resume(); },
      setMuted: function (m) { muted = m; if (master) master.gain.value = m ? 0 : 0.5; },
      isMuted: function () { return muted; },
      lift: function () { tone({ freq: 380, to: 880, dur: 0.16, type: 'triangle', gain: 0.13 }); },
      throwS: function () { noise({ dur: 0.28, gain: 0.09, freq: 2600, sweepTo: 500, type: 'bandpass', q: 0.9 }); },
      bounce: function () { tone({ freq: 300, to: 120, dur: 0.11, type: 'sine', gain: 0.12 }); },
      thud: function () { tone({ freq: 120, to: 58, dur: 0.16, type: 'sine', gain: 0.22 }); noise({ dur: 0.1, gain: 0.07, freq: 500 }); },
      pop: function () { tone({ freq: 620, to: 1180, dur: 0.09, type: 'square', gain: 0.06 }); },
      heart: function () { tone({ freq: 880, dur: 0.15, type: 'sine', gain: 0.08 }); tone({ freq: 1320, dur: 0.22, type: 'sine', gain: 0.06, delay: 0.07 }); },
      thunder: function () { noise({ dur: 0.55, gain: 0.22, freq: 1800, sweepTo: 110, q: 0.6 }); tone({ freq: 78, to: 36, dur: 0.5, type: 'sine', gain: 0.22 }); },
      zap: function () { tone({ freq: 1900, to: 170, dur: 0.11, type: 'sawtooth', gain: 0.055 }); noise({ dur: 0.18, gain: 0.05, freq: 4000, type: 'highpass' }); },
      coin: function () { tone({ freq: 1046, dur: 0.08, type: 'square', gain: 0.05 }); tone({ freq: 1568, dur: 0.14, type: 'square', gain: 0.04, delay: 0.05 }); },
      boom: function () { noise({ dur: 0.9, gain: 0.3, freq: 1000, sweepTo: 55, q: 0.5 }); tone({ freq: 62, to: 26, dur: 0.75, type: 'sine', gain: 0.3 }); },
      whoosh: function () { noise({ dur: 0.8, gain: 0.1, freq: 480, sweepTo: 1900, type: 'bandpass', q: 1.3 }); },
      squish: function () { tone({ freq: 540, to: 180, dur: 0.16, type: 'triangle', gain: 0.13 }); },
      grow: function () { tone({ freq: 180, to: 760, dur: 0.34, type: 'sawtooth', gain: 0.06 }); tone({ freq: 90, to: 380, dur: 0.34, type: 'sine', gain: 0.11 }); },
      shrink: function () { tone({ freq: 760, to: 200, dur: 0.3, type: 'sawtooth', gain: 0.06 }); },
      step: function () { tone({ freq: 92, to: 46, dur: 0.16, type: 'sine', gain: 0.16 }); noise({ dur: 0.1, gain: 0.04, freq: 380 }); },
      squeak: function () { tone({ freq: 1250, to: 1950, dur: 0.09, type: 'square', gain: 0.035 }); },
      water: function () { noise({ dur: 1.1, gain: 0.16, freq: 2400, sweepTo: 700, type: 'bandpass', q: 0.7 }); tone({ freq: 220, to: 90, dur: 0.9, type: 'sine', gain: 0.06 }); },
      splash: function () { noise({ dur: 0.3, gain: 0.12, freq: 1800, sweepTo: 300, type: 'bandpass', q: 0.8 }); },
      clank: function () { tone({ freq: 720, to: 240, dur: 0.18, type: 'square', gain: 0.06 }); noise({ dur: 0.14, gain: 0.07, freq: 2600, type: 'bandpass', q: 2 }); },
      beep: function (f) { tone({ freq: f || 660, dur: 0.12, type: 'square', gain: 0.05 }); tone({ freq: (f || 660) * 1.25, dur: 0.12, type: 'square', gain: 0.04, delay: 0.13 }); },
      honk: function () { tone({ freq: 392, dur: 0.16, type: 'square', gain: 0.09 }); tone({ freq: 494, dur: 0.16, type: 'square', gain: 0.08 }); tone({ freq: 392, dur: 0.2, type: 'square', gain: 0.09, delay: 0.2 }); },
      plop: function () { tone({ freq: 620, to: 90, dur: 0.28, type: 'sine', gain: 0.2 }); noise({ dur: 0.3, gain: 0.1, freq: 900, sweepTo: 200 }); },
      fire: function () { noise({ dur: 0.7, gain: 0.12, freq: 900, sweepTo: 3000, type: 'bandpass', q: 1.1 }); },
      sip: function () { noise({ dur: 0.3, gain: 0.07, freq: 2400, type: 'bandpass', q: 3 }); },
      rustle: function () { noise({ dur: 0.45, gain: 0.09, freq: 5000, type: 'highpass' }); },
      scream: function () { tone({ freq: 900, to: 1500, dur: 0.4, type: 'sawtooth', gain: 0.05 }); tone({ freq: 1400, to: 700, dur: 0.5, type: 'triangle', gain: 0.04, delay: 0.15 }); },
      sparkle: function () { tone({ freq: 1568, dur: 0.1, type: 'sine', gain: 0.05 }); tone({ freq: 2093, dur: 0.16, type: 'sine', gain: 0.04, delay: 0.08 }); },
      ufo: function () {
        tone({ freq: 150, to: 340, dur: 1.0, type: 'sine', gain: 0.1 });
        tone({ freq: 430, to: 300, dur: 1.0, type: 'triangle', gain: 0.045, delay: 0.08 });
        tone({ freq: 1180, to: 620, dur: 0.55, type: 'sine', gain: 0.03, delay: 0.4 });
        noise({ dur: 0.9, gain: 0.05, freq: 900, sweepTo: 2400, type: 'bandpass', q: 1.6 });
      },
      beam: function () {
        tone({ freq: 140, to: 960, dur: 0.9, type: 'sawtooth', gain: 0.07 });
        noise({ dur: 1.0, gain: 0.09, freq: 600, sweepTo: 4200, type: 'bandpass', q: 1.4 });
        tone({ freq: 2200, dur: 0.16, type: 'square', gain: 0.03, delay: 0.25 });
      },
      beamOff: function () {
        tone({ freq: 900, to: 110, dur: 0.55, type: 'sawtooth', gain: 0.06 });
        noise({ dur: 0.45, gain: 0.06, freq: 2200, sweepTo: 320, type: 'bandpass', q: 0.8 });
      },
      flap: function () {
        noise({ dur: 0.2, gain: 0.1, freq: 2800, type: 'bandpass', q: 0.6 });
        noise({ dur: 0.2, gain: 0.075, freq: 2300, type: 'bandpass', q: 0.6, delay: 0.16 });
        noise({ dur: 0.18, gain: 0.055, freq: 1900, type: 'bandpass', q: 0.6, delay: 0.31 });
      },
      coo: function () {
        tone({ freq: 470, to: 340, dur: 0.16, type: 'sine', gain: 0.042 });
        tone({ freq: 380, to: 290, dur: 0.24, type: 'sine', gain: 0.032, delay: 0.2 });
      },
      bread: function () {
        tone({ freq: 540, to: 300, dur: 0.08, type: 'triangle', gain: 0.055 });
        noise({ dur: 0.14, gain: 0.05, freq: 3200, type: 'highpass' });
      }
    };
  })();

  /* =========================================================
     카메라 · 입력
     ========================================================= */
  var W = window.innerWidth, H = window.innerHeight;
  var cam = { yaw: 0, el: 0.285, dist: 21.4, yawT: 0, elT: 0.285, distT: 21.4, target: new THREE.Vector3(0, 3.9, 2.9) };
  var shake = 0, flash = 0, night = 0, nightT = 0;
  var flashes = [];

  function resize() {
    W = window.innerWidth; H = window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, DPR_CAP));
    renderer.setSize(W, H, false);
    var aspect = W / H;
    camera.aspect = aspect;
    camera.fov = aspect < 0.62 ? 58 : 50;
    camera.updateProjectionMatrix();
    var tanV = Math.tan((camera.fov * Math.PI / 180) / 2);
    var byHeight = 19.5 / (2 * tanV);
    var byWidth = 11.8 / (2 * tanV * aspect);
    cam.distT = clamp(Math.max(byHeight, byWidth), 13, 44);
    if (!cam.touched) { cam.dist = cam.distT; }
    updateCamera(0.016);
  }
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', function () { setTimeout(resize, 260); });

  function updateCamera(dt) {
    cam.yaw = damp(cam.yaw, cam.yawT, 9, dt);
    cam.el = damp(cam.el, cam.elT, 9, dt);
    cam.dist = damp(cam.dist, cam.distT, 7, dt);
    var ce = Math.cos(cam.el), se = Math.sin(cam.el);
    camera.position.set(
      cam.target.x + Math.sin(cam.yaw) * cam.dist * ce,
      cam.target.y + se * cam.dist,
      cam.target.z + Math.cos(cam.yaw) * cam.dist * ce
    );
    camera.lookAt(cam.target);
    if (shake > 0.001) {
      camera.position.x += rnd(-1, 1) * shake;
      camera.position.y += rnd(-1, 1) * shake * 0.7;
      camera.position.z += rnd(-1, 1) * shake * 0.6;
      shake = Math.max(0, shake - dt * 2.2);
    }
  }

  var raycaster = new THREE.Raycaster();
  var ndc = new THREE.Vector2();
  var tool = 'hand';
  var drag = null;
  var held = null;
  var pointers = {};

  function setRay(clientX, clientY) {
    var r = canvas.getBoundingClientRect();
    ndc.x = ((clientX - r.left) / r.width) * 2 - 1;
    ndc.y = -((clientY - r.top) / r.height) * 2 + 1;
    raycaster.setFromCamera(ndc, camera);
  }
  function pickAt(clientX, clientY) {
    setRay(clientX, clientY);
    var hits = raycaster.intersectObjects(pickables, false);
    for (var i = 0; i < hits.length; i++) {
      var o = hits[i].object;
      if (!o.visible) continue;
      return hits[i];
    }
    return null;
  }
  function planePoint(clientX, clientY, planeY) {
    setRay(clientX, clientY);
    var pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), -planeY);
    var out = new THREE.Vector3();
    return raycaster.ray.intersectPlane(pl, out) ? out : null;
  }

  function grabCitizen(c, clientX, clientY) {
    scarePigeonsOn(c);
    c.state = 'grabbed';
    c.vy = 0; c.vel.set(0, 0, 0);
    c.grabT = 0;
    c.face = 'surprise'; setFace(c, 'surprise', 0);
    if (c.sitT) c.sitT = 0;
    Sfx.lift();
    held = { kind: 'citizen', obj: c, hist: [], sx: clientX, sy: clientY, moved: 0 };
    c.y = 2.1;
    c.group.position.y = SY + c.y;
  }
  function grabProp(p, clientX, clientY) {
    held = { kind: 'prop', obj: p, hist: [], sx: clientX, sy: clientY, moved: 0, home: p.pos.clone() };
    Sfx.lift();
    var g = planePoint(clientX, clientY, 0.02);
    if (g) { p.group.position.set(g.x, SY + 1.25, g.z); p.pos.set(g.x, SY + 1.25, g.z); }
  }
  function grabCar(car, clientX, clientY) {
    car.held = true;
    held = { kind: 'car', obj: car, hist: [], sx: clientX, sy: clientY, moved: 0 };
    Sfx.lift();
    car.y = 0.6;
    var g = planePoint(clientX, clientY, 0.02);
    if (g) { car.x = g.x; car.group.position.x = g.x; car.group.position.z = g.z; }
  }

  function releaseHeld(clientX, clientY) {
    if (!held) return;
    var h = held;
    held = null;
    if (h.kind === 'citizen') {
      var c = h.obj;
      if (h.moved < 9) {
        var nearP = propNearScreen(clientX, clientY, 34);
        if (nearP) {
          c.state = 'air'; c.vy = 1.6; c.vel.set(0, 0, 0);
          if (nearP.tap) nearP.tap();
          return;
        }
        setFace(c, 'happy', 1.6);
        Sfx.heart();
        for (var i = 0; i < 4; i++) spawnPart(c.group.position.x + rnd(-0.2, 0.2), SY + 2.4, c.group.position.z + rnd(-0.2, 0.2), rnd(-0.8, 0.8), rnd(1.2, 2.4), rnd(-0.8, 0.8), 'heart', 0.4, 1);
        c.state = 'air'; c.vy = 2.2;
        return;
      }
      var vx = 0, vz = 0;
      if (h.hist.length > 1) {
        var a = h.hist[0], b = h.hist[h.hist.length - 1];
        var dtt = Math.max(0.05, b.t - a.t);
        vx = (b.x - a.x) / dtt; vz = (b.z - a.z) / dtt;
      }
      var sp = Math.hypot(vx, vz);
      var cap = 16;
      if (sp > cap) { vx *= cap / sp; vz *= cap / sp; sp = cap; }
      c.vel.set(vx * 0.85, 0, vz * 0.85);
      c.vy = clamp(2.5 + sp * 0.55, 2.5, 13);
      c.state = 'air';
      c.tumble = 0;
      Sfx.throwS();
      /* 던져서 소품에 넣기 */
      if (tryDropTargets(c, clientX, clientY)) return;
      c.group.position.y = SY + Math.max(0, c.y);
    } else if (h.kind === 'prop') {
      var p2 = h.obj;
      var gx = p2.group.position.x, gz = p2.group.position.z;
      var target = h.moved > 9 ? citizenNearScreen(clientX, clientY, 80) : null;
      if (!target) {
        var bd2 = 1.9;
        citizens.forEach(function (c2) {
          var d = Math.hypot(c2.group.position.x - gx, c2.group.position.z - gz);
          if (d < bd2 && c2.state !== 'grabbed') { bd2 = d; target = c2; }
        });
      }
      if (target && h.moved > 9) {
        if (p2.name === 'cup') drinkCoffee(target);
        else if (p2.name === 'bowl') eatTteok(target);
        else { setFace(target, 'happy', 2); Sfx.sip(); toast('🥤 꿀꺽! 시원해요'); }
        var home = p2.home || p2.pos;
        p2.group.position.set(home.x, SY + 0.12, home.z);
        p2.pos.set(home.x, SY + 0.12, home.z);
        Sfx.pop();
      } else {
        var py = SY + 0.12;
        p2.group.position.set(gx, py, gz);
        p2.pos.set(gx, py, gz);
      }
    } else if (h.kind === 'car') {
      var car = h.obj;
      car.held = false;
      car.vy = 0;
      car.resumeT = 1.4;
      Sfx.thud();
      spawnDust(car.x, car.group.position.z, 5);
    }
  }

  function citizenNearScreen(cx, cy, px) {
    var best = null, bd = px;
    citizens.forEach(function (c) {
      if (c.state === 'trash' || c.state === 'hole' || c.state === 'grabbed') return;
      var v = new THREE.Vector3(c.group.position.x, c.group.position.y + c.scaleNow, c.group.position.z).project(camera);
      if (v.z > 1) return;
      var x = (v.x * 0.5 + 0.5) * W;
      var y = (-v.y * 0.5 + 0.5) * H;
      var d = Math.hypot(x - cx, y - cy);
      if (d < bd) { bd = d; best = c; }
    });
    return best;
  }

  function propNearScreen(cx, cy, px) {
    var best = null, bd = px;
    for (var i = 0; i < props.length; i++) {
      var p = props[i];
      if (p.noTag || (!p.tap && !p.drop)) continue;
      var v = new THREE.Vector3(p.pos.x, p.pos.y + 0.5, p.pos.z).project(camera);
      if (v.z > 1) continue;
      var x = (v.x * 0.5 + 0.5) * window.innerWidth;
      var y = (-v.y * 0.5 + 0.5) * window.innerHeight;
      var d = Math.hypot(x - cx, y - cy);
      if (d < bd) { bd = d; best = p; }
    }
    return best;
  }

  function tryDropTargets(c, cx, cy) {
    var best = null, bestD = 1e9;
    props.forEach(function (p) {
      if (!p.drop) return;
      var wd = Math.hypot(c.group.position.x - p.pos.x, c.group.position.z - p.pos.z);
      if (wd > p.radius + 2.6) return;
      var sd = wd * 30;
      if (cx !== undefined) {
        var v = new THREE.Vector3(p.pos.x, p.pos.y + 0.45, p.pos.z).project(camera);
        if (v.z < 1) {
          var sx = (v.x * 0.5 + 0.5) * W, sy = (-v.y * 0.5 + 0.5) * H;
          sd = Math.hypot(sx - cx, sy - cy);
        }
      }
      var rad = p.name === 'bench' ? 95 : 48;
      if (sd < rad && sd < bestD) { bestD = sd; best = p; }
    });
    if (!best) {
      props.forEach(function (p) {
        if (!p.drop) return;
        var wd = Math.hypot(c.group.position.x - p.pos.x, c.group.position.z - p.pos.z);
        if (wd < p.radius + 0.9 && wd < bestD) { bestD = wd; best = p; }
      });
    }
    if (best) { best.drop(c); return true; }
    return false;
  }

  function spawnDust(x, z, n) {
    for (var i = 0; i < n; i++) {
      spawnPart(x + rnd(-0.7, 0.7), rnd(0.1, 0.4), z + rnd(-0.5, 0.5), rnd(-1.2, 1.2), rnd(0.4, 1.4), rnd(-0.6, 0.6), 'smoke', rnd(0.3, 0.55), 0.55);
    }
  }

  /* ---------- 포인터 ---------- */
  function onDown(e) {
    Sfx.unlock();
    pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
    if (Object.keys(pointers).length > 1) return;
    if (drag) return;
    var hit = pickAt(e.clientX, e.clientY);
    var base = { sx: e.clientX, sy: e.clientY, lx: e.clientX, ly: e.clientY, moved: 0, hist: [], pointerId: e.pointerId };

    if (tool === 'hand') {
      if (hit) {
        var ud = hit.object.userData;
        if (ud.citizen) {
          drag = Object.assign(base, { mode: 'citizen', c: ud.citizen });
          grabCitizen(ud.citizen, e.clientX, e.clientY);
          return;
        }
        if (ud.car) {
          drag = Object.assign(base, { mode: 'car', car: ud.car });
          grabCar(ud.car, e.clientX, e.clientY);
          return;
        }
        if (ud.prop && ud.prop.grabbable) {
          drag = Object.assign(base, { mode: 'grabbable', p: ud.prop });
          grabProp(ud.prop, e.clientX, e.clientY);
          return;
        }
        if (ud.prop) {
          drag = Object.assign(base, { mode: 'propTap', p: ud.prop });
          return;
        }
      }
      drag = Object.assign(base, { mode: 'orbit' });
      return;
    }
    if (tool === 'tornado') {
      var gp = planePoint(e.clientX, e.clientY, 0.1);
      if (gp) startTornado(gp.x, gp.z);
      drag = Object.assign(base, { mode: 'tornado' });
      return;
    }
    drag = Object.assign(base, { mode: 'tool', hit: hit });
    window.__lastMode = 'tool';
  }

  function onMove(e) {
    if (pointers[e.pointerId]) { pointers[e.pointerId].x = e.clientX; pointers[e.pointerId].y = e.clientY; }
    if (!drag || drag.pointerId !== e.pointerId) return;
    var dx = e.clientX - drag.lx, dy = e.clientY - drag.ly;
    drag.lx = e.clientX; drag.ly = e.clientY;
    drag.moved += Math.abs(dx) + Math.abs(dy);
    if (held) { held.moved = drag.moved; held.hist = drag.hist; }

    if (drag.mode === 'orbit') {
      cam.yawT = clamp(cam.yawT - dx * 0.0042, -0.62, 0.62);
      cam.elT = clamp(cam.elT + dy * 0.0026, 0.2, 0.62);
      cam.touched = true;
      return;
    }
    if (drag.mode === 'citizen') {
      var c = drag.c;
      var p = planePoint(e.clientX, e.clientY, 0.02);
      if (p) {
        c.group.position.x = clamp(p.x, -13, 13);
        c.group.position.z = clamp(p.z, -11, 10);
        c.group.position.y = SY + c.y;
        drag.hist.push({ t: T(), x: c.group.position.x, z: c.group.position.z });
        if (drag.hist.length > 8) drag.hist.shift();
      }
      return;
    }
    if (drag.mode === 'grabbable') {
      var p2 = drag.p;
      var g = planePoint(e.clientX, e.clientY, 0.02);
      if (g) {
        p2.group.position.set(clamp(g.x, -13, 13), SY + 1.3, clamp(g.z, -11, 10));
        p2.pos.set(p2.group.position.x, p2.group.position.y, p2.group.position.z);
      }
      return;
    }
    if (drag.mode === 'car') {
      var car = drag.car;
      var gc = planePoint(e.clientX, e.clientY, 0.02);
      if (gc) {
        car.x = clamp(gc.x, -20, 20);
        car.group.position.x = car.x;
        car.group.position.z = clamp(gc.z, -11, 8);
        car.laneZ = car.group.position.z;
      }
      return;
    }
    if (drag.mode === 'tornado') {
      var gt = planePoint(e.clientX, e.clientY, 0.1);
      if (gt) moveTornado(gt.x, gt.z);
      return;
    }
  }

  function onUp(e) {
    delete pointers[e.pointerId];
    if (!drag || drag.pointerId !== e.pointerId) {
      if (held) releaseHeld(e.clientX, e.clientY);
      drag = null;
      return;
    }
    var d = drag;
    drag = null;
    if (held) { held.moved = d.moved; held.hist = d.hist; }

    if (d.mode === 'citizen' || d.mode === 'grabbable' || d.mode === 'car') {
      releaseHeld(e.clientX, e.clientY);
      return;
    }
    if (d.mode === 'propTap') {
      if (d.moved < 12 && d.p.tap) d.p.tap();
      return;
    }
    if (d.mode === 'tornado') {
      endTornado();
      return;
    }
    if (d.mode === 'tool') {
      if (d.moved > 16) return;
      useTool(e.clientX, e.clientY, d.hit);
      return;
    }
  }

  canvas.addEventListener('pointerdown', onDown, { passive: true });
  canvas.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('pointerup', onUp, { passive: true });
  window.addEventListener('pointercancel', function (e) { if (held) releaseHeld(e.clientX, e.clientY); drag = null; delete pointers[e.pointerId]; }, { passive: true });
  canvas.addEventListener('wheel', function (e) {
    e.preventDefault();
    cam.touched = true;
    cam.distT = clamp(cam.distT + Math.sign(e.deltaY) * 2.2, 13, 44);
  }, { passive: false });
  document.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  /* ---------- 도구 ---------- */
  function useTool(clientX, clientY, hit) {
    window.__lastUse = { tool: tool, x: clientX, y: clientY };
    var gp = planePoint(clientX, clientY, 0.05);
    var x = gp ? gp.x : 0, z = gp ? gp.z : 0;
    if (tool === 'bolt') {
      strikeBolt(x, z);
    } else if (tool === 'money') {
      rainMoney(x, z);
    } else if (tool === 'grow') {
      var c = hit && hit.object.userData.citizen;
      if (!c) {
        /* 가장 가까운 시민 */
        var best = null, bd = 3;
        citizens.forEach(function (cc) {
          var d = Math.hypot(cc.group.position.x - x, cc.group.position.z - z);
          if (d < bd) { bd = d; best = cc; }
        });
        c = best;
      }
      if (c) growCitizen(c);
      else toast('시민을 콕 집어 주세요');
    } else if (tool === 'meteor') {
      dropMeteor(x, z);
    } else if (tool === 'ufo') {
      launchUfo(x, z);
    } else if (tool === 'pigeon') {
      var hitC = hit && hit.object.userData.citizen;
      dropBungeoppang(hitC ? hitC.group.position.x : x, hitC ? hitC.group.position.z : z);
    }
  }

  /* ---------- 신의 능력들 ---------- */
  var bolts = [], meteors = [], rings = [], scorches = [];

  function strikeBolt(x, z) {
    var pts = [];
    var topY = 27;
    for (var i = 0; i <= 9; i++) {
      var t = i / 9;
      var jx = (i === 0 || i === 9) ? 0 : rnd(-1.2, 1.2);
      var jz = (i === 0 || i === 9) ? 0 : rnd(-0.9, 0.9);
      pts.push(new THREE.Vector3(x + jx, topY * (1 - t) + 0.2, z + jz));
    }
    var curve = new THREE.CatmullRomCurve3(pts);
    var geo = new THREE.TubeGeometry(curve, 26, 0.11, 5, false);
    var mat = new THREE.MeshBasicMaterial({ color: 0xe8fbff, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false });
    var m = new THREE.Mesh(geo, mat);
    scene.add(m);
    bolts.push({ mesh: m, t: 0, life: 0.32 });
    var gl = makeGlow(0xbfe9ff, 12, null, 1);
    gl.position.set(x, 2, z);
    scene.add(gl);
    flashes.push({ obj: gl, t: 0.5 });
    flashScreen(0.45);
    shakeScreen(0.5);
    Sfx.thunder();
    citizensNear(x, z, 2.8, function (c) { shockCitizen(c); });
    scarePigeonsNear(x, z, 6);
    /* 그을음 */
    addScorch(x, z, 0.9);
    for (var i2 = 0; i2 < 14; i2++) {
      spawnPart(x + rnd(-1, 1), rnd(0.2, 1.4), z + rnd(-1, 1), rnd(-3, 3), rnd(2, 6), rnd(-3, 3), 'spark', rnd(0.3, 0.6), 0.7);
    }
  }

  function rainMoney(x, z) {
    Sfx.coin();
    for (var i = 0; i < 18; i++) {
      spawnPart(x + rnd(-2.4, 2.4), 16 + rnd(0, 5), z + rnd(-2, 2), rnd(-0.8, 0.8), rnd(-1, 0.4), rnd(-0.8, 0.8), 'coin', rnd(0.32, 0.5), 3.4);
    }
    citizensNear(x, z, 3.4, function (c) {
      setFace(c, 'won', 2.2);
      c.vy = Math.max(c.vy, 2.4);
      c.state = 'air';
      setTimeout(function () { if (c.state !== 'grabbed') setFace(c, 'happy', 1.4); }, 2200);
    });
    toast('💸 돈벼락! 눈이 ₩₩ 해졌어요');
  }

  function addScorch(x, z, r) {
    var m = new THREE.Mesh(new THREE.CircleGeometry(r, 20), new THREE.MeshBasicMaterial({ color: 0x1a1620, transparent: true, opacity: 0.55, depthWrite: false }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.245, z);
    world.add(m);
    scorches.push({ m: m, t: 0, life: 12 });
  }

  function dropMeteor(x, z) {
    var g = new THREE.Group();
    var rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.8, 0), M('#6b4a3a', { rough: 0.9, flat: true }));
    rock.castShadow = true;
    g.add(rock);
    var gl = makeGlow(0xff8a3d, 6.5, null, 0.95);
    g.add(gl);
    var start = new THREE.Vector3(x + rnd(-5, 5), 36, z + 16);
    g.position.copy(start);
    scene.add(g);
    meteors.push({ g: g, t: 0, dur: 0.8, from: start, to: new THREE.Vector3(x, 0.6, z), sx: x, sz: z });
    Sfx.whoosh();
  }

  function meteorImpact(m) {
    var x = m.sx, z = m.sz;
    scene.remove(m.g);
    Sfx.boom();
    flashScreen(0.7);
    shakeScreen(1.3);
    addScorch(x, z, 2.0);
    var ring = new THREE.Mesh(new THREE.RingGeometry(0.6, 1.1, 32), new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, 0.4, z);
    scene.add(ring);
    rings.push({ m: ring, t: 0, life: 0.8, max: 7 });
    for (var i = 0; i < 26; i++) {
      spawnPart(x + rnd(-1, 1), rnd(0.3, 2), z + rnd(-1, 1), rnd(-6, 6), rnd(3, 10), rnd(-6, 6), 'fire', rnd(0.28, 0.5), rnd(0.5, 1));
      spawnPart(x + rnd(-2, 2), rnd(0.3, 2), z + rnd(-2, 2), rnd(-5, 5), rnd(2, 8), rnd(-5, 5), 'smoke', rnd(0.6, 1.2), 1.2);
    }
    citizensNear(x, z, 7, function (c) {
      var d = Math.max(0.4, Math.hypot(c.group.position.x - x, c.group.position.z - z));
      var f = 1 - d / 7;
      c.vy = 5 + f * 12;
      var ang = Math.atan2(c.group.position.z - z, c.group.position.x - x);
      c.vel.set(Math.cos(ang) * (2 + f * 7), 0, Math.sin(ang) * (2 + f * 7));
      c.state = 'air';
      c.face = 'surprise'; setFace(c, 'surprise', 2);
      spit(c, 'sweat', 1.4);
    });
  }

  function growCitizen(c) {
    c.sizeMode = (c.sizeMode + 1) % 3;
    var target = c.sizeMode === 1 ? 2.6 : (c.sizeMode === 2 ? 0.42 : 1);
    c.baseScale = target;
    if (c.sizeMode === 1) { Sfx.grow(); toast('🍄 거대화! 세 배로 커졌어요'); }
    else if (c.sizeMode === 2) { Sfx.shrink(); toast('🐜 개미만 해졌어요'); }
    else { Sfx.pop(); toast('원래 크기로 돌아왔어요'); }
    for (var i = 0; i < 10; i++) {
      spawnPart(c.group.position.x + rnd(-0.5, 0.5), SY + c.y + rnd(0.3, 2), c.group.position.z + rnd(-0.5, 0.5),
        rnd(-2, 2), rnd(1, 4), rnd(-2, 2), 'sparkle', rnd(0.3, 0.6), 0.7);
    }
  }

  /* ---------- 회오리 ---------- */
  var tornado = { on: false, x: 0, z: 0, t: 0, group: null, caught: [] };
  function startTornado(x, z) {
    if (tornado.on) { moveTornado(x, z); return; }
    tornado.on = true; tornado.x = x; tornado.z = z; tornado.t = 0; tornado.caught = [];
    var g = new THREE.Group();
    for (var i = 0; i < 9; i++) {
      var r = 0.45 + i * 0.3;
      var ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.14, 6, 24),
        new THREE.MeshStandardMaterial({ color: 0xeef3fa, roughness: 0.85, transparent: true, opacity: 0.85, emissive: new THREE.Color(0xcfe0f0), emissiveIntensity: 0.35 }));
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.2 + i * 0.48;
      g.add(ring);
    }
    var dust = makeGlow(0xe8e0d4, 5, null, 0.45);
    dust.position.y = 0.7; g.add(dust);
    var top = makeGlow(0xf2f6ff, 4, null, 0.35);
    top.position.y = 3.6; g.add(top);
    g.position.set(x, 0, z);
    scene.add(g);
    tornado.group = g;
    Sfx.whoosh();
    toast('🌪️ 회오리! 시민들이 빙글빙글 날아올라요');
  }
  function moveTornado(x, z) {
    tornado.x = clamp(x, -14, 14); tornado.z = clamp(z, -11, 10);
    if (tornado.group) tornado.group.position.set(tornado.x, 0, tornado.z);
  }
  function endTornado() {
    if (!tornado.on) return;
    tornado.on = false;
    if (tornado.group) {
      scene.remove(tornado.group);
      tornado.group = null;
    }
    tornado.caught.forEach(function (c) {
      var ang = Math.atan2(c.group.position.z - tornado.z, c.group.position.x - tornado.x);
      c.state = 'air';
      c.vy = rnd(6, 10);
      c.vel.set(Math.cos(ang) * rnd(3, 6), 0, Math.sin(ang) * rnd(3, 6));
      c.tumble = 0;
      c.face = 'surprise'; setFace(c, 'surprise', 1.6);
    });
    tornado.caught = [];
    Sfx.throwS();
  }

  /* ---------- UFO 납치 광선 ---------- */
  var UFO_Y = 11.4, UFO_BEAM_LEN = 11.0;
  var ufo = {
    on: false, t: 0, x: 0, z: 0, model: null, beam: null, core: null,
    ring: null, glow: null, lights: [], pick: [], beamOn: false, beamTex: null
  };
  var ufoLight = new THREE.PointLight(0x8bffe4, 0, 22, 2);
  ufoLight.position.set(0, 7, 0);
  scene.add(ufoLight);

  function buildUfoModel() {
    var g = new THREE.Group();
    var hull = new THREE.MeshStandardMaterial({ color: 0xc3cde4, metalness: 0.88, roughness: 0.26, emissive: new THREE.Color(0x25365c), emissiveIntensity: 0.5 });
    var dark = new THREE.MeshStandardMaterial({ color: 0x5d6784, metalness: 0.85, roughness: 0.32 });
    var glass = new THREE.MeshStandardMaterial({ color: 0xa8ffe8, metalness: 0.2, roughness: 0.06, transparent: true, opacity: 0.5, emissive: new THREE.Color(0x2fe6c0), emissiveIntensity: 0.7 });
    var belly = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 0.8, 0.36, 26), hull);
    belly.castShadow = true; g.add(belly);
    var under = new THREE.Mesh(new THREE.ConeGeometry(0.8, 0.55, 22), dark);
    under.rotation.x = Math.PI; under.position.y = -0.44; g.add(under);
    var top = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.5, 0.28, 26), hull);
    top.position.y = 0.3; g.add(top);
    var rim = new THREE.Mesh(new THREE.TorusGeometry(1.52, 0.1, 8, 32), dark);
    rim.rotation.x = Math.PI / 2; rim.position.y = 0.12; g.add(rim);
    var dome = new THREE.Mesh(new THREE.SphereGeometry(0.66, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.6), glass);
    dome.position.y = 0.42; g.add(dome);
    var pilot = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), new THREE.MeshStandardMaterial({ color: 0x9ae87f, roughness: 0.55, emissive: new THREE.Color(0x3f8a2a), emissiveIntensity: 0.4 }));
    pilot.scale.set(1, 1.1, 0.9); pilot.position.set(0, 0.52, 0); g.add(pilot);
    var ant = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.2, 4), new THREE.MeshStandardMaterial({ color: 0x7fd36a }));
    ant.position.set(0.07, 0.73, 0); ant.rotation.z = -0.3; g.add(ant);
    var ant2 = ant.clone(); ant2.position.x = -0.07; ant2.rotation.z = 0.3; g.add(ant2);
    [-1, 1].forEach(function (s) {
      var eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), new THREE.MeshBasicMaterial({ color: 0x101014 }));
      eye.position.set(s * 0.06, 0.55, 0.17); g.add(eye);
    });

    ufo.lights = [];
    for (var i = 0; i < 12; i++) {
      var a = (i / 12) * Math.PI * 2;
      var mat = new THREE.MeshStandardMaterial({ color: 0x0d2a24, emissive: new THREE.Color(i % 2 ? 0x36ffd6 : 0xffd166), emissiveIntensity: 0.25, roughness: 0.4 });
      var bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), mat);
      bulb.position.set(Math.cos(a) * 1.42, 0.14, Math.sin(a) * 1.42);
      g.add(bulb);
      ufo.lights.push({ mat: mat, bulb: bulb });
    }
    var em = makeGlow(0x7cffe4, 4.2, null, 0.55);
    em.position.y = -0.5; g.add(em);
    g.visible = false;
    scene.add(g);

    /* 트랙터 빔 */
    var bTex = canvasTex(128, 256, function (x, w, h) {
      x.clearRect(0, 0, w, h);
      var grd = x.createLinearGradient(0, 0, 0, h);
      grd.addColorStop(0, 'rgba(255,255,255,0.10)');
      grd.addColorStop(0.35, 'rgba(255,255,255,0.35)');
      grd.addColorStop(1, 'rgba(255,255,255,0.85)');
      x.fillStyle = grd; x.fillRect(0, 0, w, h);
      for (var i2 = 0; i2 < 26; i2++) {
        var sx = rnd(0, w), sw = rnd(2, 9);
        var lg = x.createLinearGradient(0, 0, 0, h);
        lg.addColorStop(0, 'rgba(255,255,255,0)');
        lg.addColorStop(rnd(0.2, 0.6), 'rgba(255,255,255,' + rnd(0.1, 0.35).toFixed(2) + ')');
        lg.addColorStop(1, 'rgba(255,255,255,0.15)');
        x.fillStyle = lg; x.fillRect(sx, 0, sw, h);
      }
      for (var j2 = 0; j2 < 90; j2++) {
        x.fillStyle = 'rgba(255,255,255,' + rnd(0.15, 0.75).toFixed(2) + ')';
        x.beginPath(); x.arc(rnd(0, w), rnd(0, h), rnd(0.8, 2.4), 0, 7); x.fill();
      }
    });
    bTex.wrapS = bTex.wrapT = THREE.RepeatWrapping;
    bTex.repeat.set(3, 1);
    ufo.beamTex = bTex;
    var bGeo = new THREE.CylinderGeometry(0.5, 2.15, 1, 28, 1, true);
    bGeo.translate(0, -0.5, 0);
    var beam = new THREE.Mesh(bGeo, new THREE.MeshBasicMaterial({
      map: bTex, color: 0x2fe0b4, transparent: true, opacity: 0.5,
      depthWrite: false, side: THREE.FrontSide, fog: false
    }));
    beam.position.y = -0.42;
    beam.scale.set(0.001, 0.001, 0.001);
    beam.visible = false;
    g.add(beam);
    ufo.beam = beam;

    var cGeo = new THREE.CylinderGeometry(0.22, 1.05, 1, 22, 1, true);
    cGeo.translate(0, -0.5, 0);
    var core = new THREE.Mesh(cGeo, new THREE.MeshBasicMaterial({
      color: 0xbfffe8, transparent: true, opacity: 0.16,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.FrontSide, fog: false
    }));
    core.position.y = -0.42;
    core.scale.set(0.001, 0.001, 0.001);
    core.visible = false;
    g.add(core);
    ufo.core = core;

    var ring = new THREE.Mesh(new THREE.RingGeometry(1.1, 2.1, 40), new THREE.MeshBasicMaterial({
      color: 0x8bffe0, transparent: true, opacity: 0, side: THREE.DoubleSide,
      depthWrite: false, blending: THREE.AdditiveBlending
    }));
    ring.rotation.x = -Math.PI / 2;
    scene.add(ring);
    ufo.ring = ring;

    var glow = makeGlow(0x9dffe8, 4.5, null, 0);
    glow.position.y = 0.5;
    scene.add(glow);
    ufo.glow = glow;

    return g;
  }

  function launchUfo(x, z) {
    if (ufo.on) { toast('🛸 아직 UFO가 납치 중이에요'); return; }
    if (!ufo.model) ufo.model = buildUfoModel();
    ufo.on = true; ufo.t = 0; ufo.beamOn = false; ufo.pick = [];
    ufo.x = clamp(x, -12, 12); ufo.z = clamp(z, -8, 9);
    var g = ufo.model;
    g.visible = true;
    g.position.set(ufo.x + 20, UFO_Y + 15, ufo.z - 16);
    g.rotation.set(0, 0, 0);
    ufo.beam.visible = false; ufo.core.visible = false;
    ufo.beam.scale.set(0.001, 0.001, 0.001);
    ufo.core.scale.set(0.001, 0.001, 0.001);
    ufo.ring.position.set(ufo.x, 0.3, ufo.z);
    ufo.ring.material.opacity = 0;
    ufo.ring.scale.setScalar(1);
    ufo.glow.position.set(ufo.x, 0.9, ufo.z);
    ufo.glow.material.opacity = 0;
    ufoLight.position.set(ufo.x, 7, ufo.z);
    ufoLight.intensity = 0;
    ufoLight.distance = 14;
    Sfx.ufo();
    toast('🛸 UFO가 날아옵니다…');
  }

  function startAbduction() {
    ufo.beamOn = true;
    ufo.pick = [];
    Sfx.beam();
    shakeScreen(0.12);
    citizens.forEach(function (c) {
      if (c.state === 'trash' || c.state === 'hole' || c.state === 'grabbed') return;
      if (Math.hypot(c.group.position.x - ufo.x, c.group.position.z - ufo.z) < 3.0 && ufo.pick.length < 5) {
        ufo.pick.push({ kind: 'c', o: c });
      }
    });
    carList.forEach(function (car) {
      if (car.held || car.abduct) return;
      if (Math.hypot(car.x - ufo.x, car.group.position.z - ufo.z) < 3.6 && ufo.pick.length < 6) {
        ufo.pick.push({ kind: 'car', o: car });
      }
    });
    ufo.pick.forEach(function (p) {
      if (p.kind === 'c') {
        var c = p.o;
        c.state = 'abduct';
        c.abY = 7.2 + rnd(-0.5, 0.9);
        c.abDelay = rnd(0, 0.45);
        c.abFall = false;
        c.vy = 0; c.vel.set(0, 0, 0);
        c.group.rotation.x = 0; c.group.rotation.z = 0;
        setFace(c, 'surprise', 0);
        sayBubble(c.group, pick(['살려줘!!', '어디 가!!', '으아아악!', '내가 왜!!']), 1.7, 2.55 + rnd(0, 0.75));
        Sfx.scream();
      } else {
        var car = p.o;
        car.abduct = true;
        car.abY = 6.2 + rnd(0, 0.9);
        car.speed = 0;
        car.vy = 0;
        sayBubble(car.group, pick(['어디 가!!', '차가 날아가!!']), 1.6, 3.2);
        Sfx.scream();
      }
    });
    if (!ufo.pick.length) toast('🛸 광선을 쐈지만 아무도 없네요…');
  }

  function pullAbduction(dt, t) {
    ufo.pick.forEach(function (p) {
      if (p.kind === 'c') {
        var c = p.o;
        if (c.state !== 'abduct') return;
        c.group.position.x = damp(c.group.position.x, ufo.x + Math.sin(t * 2 + c.id) * 0.35, 1.6, dt);
        c.group.position.z = damp(c.group.position.z, ufo.z + Math.cos(t * 1.8 + c.id) * 0.35, 1.6, dt);
      } else {
        var car = p.o;
        car.x = damp(car.x, ufo.x + Math.sin(t * 1.5) * 0.3, 1.2, dt);
        car.group.position.x = car.x;
        car.group.position.z = damp(car.group.position.z, ufo.z, 1.2, dt);
      }
    });
  }

  function releaseAbduction() {
    ufo.pick.forEach(function (p) {
      if (p.kind === 'c') {
        var c = p.o;
        if (c.state !== 'abduct') return;
        c.state = 'air';
        c.vy = 0.4;
        c.tumble = 0;
        c.vel.set(rnd(-0.9, 0.9), 0, rnd(-0.9, 0.9));
        c.abFall = true;
        setFace(c, 'surprise', 1.6);
        spit(c, 'sweat', 1.4);
      } else {
        var car = p.o;
        car.abduct = false;
        car.vy = 0;
        car.resumeT = 1.6;
        car.group.rotation.y = car.dir > 0 ? 0 : Math.PI;
        car.group.rotation.z = 0;
      }
    });
    ufo.pick = [];
    Sfx.thud();
  }

  function endUfo() {
    ufo.on = false;
    if (ufo.model) ufo.model.visible = false;
    if (ufo.beam) ufo.beam.visible = false;
    if (ufo.core) ufo.core.visible = false;
    if (ufo.ring) ufo.ring.material.opacity = 0;
    if (ufo.glow) ufo.glow.material.opacity = 0;
    ufoLight.intensity = 0;
  }

  function updateUfo(dt, t) {
    if (!ufo.on) return;
    ufo.t += dt;
    var g = ufo.model;
    if (ufo.t < 1.0) {
      var kin = ufo.t / 1.0;
      kin = 1 - Math.pow(1 - kin, 2.4);
      g.position.x = lerp(ufo.x + 20, ufo.x, kin);
      g.position.z = lerp(ufo.z - 16, ufo.z, kin);
      g.position.y = lerp(UFO_Y + 15, UFO_Y, kin);
      g.rotation.y += dt * 3.5;
      g.rotation.z = Math.sin(kin * Math.PI) * 0.18;
      for (var li = 0; li < ufo.lights.length; li++) {
        ufo.lights[li].mat.emissiveIntensity = 0.5 + Math.sin(t * 10 + li) * 0.4;
      }
    } else if (ufo.t < 4.4) {
      g.rotation.z = damp(g.rotation.z, Math.sin(t * 1.3) * 0.04, 4, dt);
      g.rotation.y += dt * 1.4;
      g.position.x = ufo.x + Math.sin(t * 0.85) * 0.14;
      g.position.z = ufo.z + Math.cos(t * 0.75) * 0.14;
      g.position.y = UFO_Y + Math.sin(t * 1.9) * 0.18;
      for (var lj = 0; lj < ufo.lights.length; lj++) {
        ufo.lights[lj].mat.emissiveIntensity = 1.1 + Math.sin(t * 12 - lj * 0.9) * 0.9;
      }
      var bt = ufo.t - 1.0;
      if (bt < 2.9) {
        if (!ufo.beamOn) startAbduction();
        var open = Math.min(1, bt * 5);
        ufo.beam.visible = true;
        ufo.core.visible = true;
        ufo.beam.scale.set(open, UFO_BEAM_LEN, open);
        ufo.core.scale.set(open, UFO_BEAM_LEN * 0.96, open);
        if (ufo.beamTex) ufo.beamTex.offset.y -= dt * 1.4;
        ufo.ring.material.opacity = 0.22 + Math.sin(t * 9) * 0.08;
        ufo.ring.scale.setScalar(1 + Math.sin(t * 5) * 0.06);
        ufo.glow.material.opacity = 0.1 + Math.sin(t * 7) * 0.03;
        ufoLight.intensity = 0.5 + Math.sin(t * 12) * 0.15;
        pullAbduction(dt, t);
        if (Math.random() < dt * 70) {
          var ang = rnd(0, Math.PI * 2), rr = rnd(0.2, 2.2);
          spawnPart(ufo.x + Math.cos(ang) * rr, rnd(0.2, 5.5), ufo.z + Math.sin(ang) * rr,
            -Math.cos(ang) * 1.2, rnd(2.2, 4.5), -Math.sin(ang) * 1.2, 'sparkle', rnd(0.18, 0.36), 0.9);
        }
      } else if (ufo.beamOn) {
        ufo.beamOn = false;
        ufo.beam.visible = false;
        ufo.core.visible = false;
        ufo.ring.material.opacity = 0;
        ufo.glow.material.opacity = 0;
        ufoLight.intensity = 0;
        Sfx.beamOff();
        releaseAbduction();
      }
    } else if (ufo.t < 5.6) {
      var kout = (ufo.t - 4.4) / 1.2;
      g.position.x = ufo.x + kout * 18;
      g.position.z = ufo.z - kout * 4;
      g.position.y = UFO_Y + kout * kout * 16;
      g.rotation.y += dt * 4.5;
    } else {
      endUfo();
    }
  }

  /* =========================================================
     밤낮 · 도시 상태
     ========================================================= */
  var skyDayTop = new THREE.Color(0x4aa8e8), skyNightTop = new THREE.Color(0x090e26);
  var skyDayBot = new THREE.Color(0xdff3ff), skyNightBot = new THREE.Color(0x2b3468);
  var fogDay = new THREE.Color(0xcfe9ff), fogNight = new THREE.Color(0x101830);
  var sunDay = new THREE.Color(0xfff3da), sunNight = new THREE.Color(0x9fb4e8);
  var hemiDay = new THREE.Color(0xe8f6ff), hemiNight = new THREE.Color(0x2a3766);
  var headNight = new THREE.Color(0xfff0b0);

  function toggleNight() {
    nightT = nightT > 0.5 ? 0 : 1;
    var b = document.getElementById('skyBtn');
    if (nightT > 0.5) { b.classList.add('night'); toast('🌙 밤이 되었어요 — 창문 불빛과 가로등이 켜져요'); }
    else { b.classList.remove('night'); toast('☀️ 아침이 밝았어요'); }
  }

  function updateNight(dt) {
    night = damp(night, nightT, 2.2, dt);
    var n = night;
    skyUniforms.topC.value.copy(skyDayTop).lerp(skyNightTop, n);
    skyUniforms.botC.value.copy(skyDayBot).lerp(skyNightBot, n);
    skyUniforms.sunAmt.value = lerp(0.55, 0.06, n);
    scene.fog.color.copy(fogDay).lerp(fogNight, n);
    sunLight.intensity = lerp(0.95, 0.2, n);
    sunLight.color.copy(sunDay).lerp(sunNight, n);
    hemi.intensity = lerp(0.52, 0.32, n);
    hemi.color.copy(hemiDay).lerp(hemiNight, n);
    ambient.intensity = lerp(0.13, 0.15, n);
    stars.material.opacity = Math.max(0, (n - 0.35) / 0.65);
    sunGroup.visible = n < 0.6;
    moonGroup.visible = n > 0.4;
    sunGroup.position.y = lerp(46, 30, n);
    litMats.forEach(function (m) { m.emissiveIntensity = n * 1.15; });
    shopGlows.forEach(function (m) { m.emissiveIntensity = lerp(0.08, 1.0, n); });
    lamps.forEach(function (l) {
      l.mat.emissiveIntensity = lerp(0.1, 1.0, n);
      l.glow.material.opacity = n * 0.85;
      l.light.intensity = n * 2.4;
    });
    carList.forEach(function (c) {
      c.group.traverse(function (o) { });
    });
    /* 정적 빛 번짐 */
    cloudGroup.children.forEach(function (cl) {
      cl.traverse(function (o) { if (o.isMesh && o.material && o.material.emissive) o.material.emissiveIntensity = lerp(0.25, 0.05, n); });
    });
  }

  /* 구름 */
  var cloudGroup = new THREE.Group();
  (function () {
    var cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, emissive: new THREE.Color(0xdff0ff), emissiveIntensity: 0.25, transparent: true, opacity: 0.95 });
    for (var i = 0; i < 5; i++) {
      var c = new THREE.Group();
      for (var k = 0; k < 4; k++) {
        var s = new THREE.Mesh(new THREE.SphereGeometry(rnd(1.6, 2.8), 12, 10), cloudMat);
        s.position.set(k * 1.7 - 2.4, rnd(-0.4, 0.5), rnd(-0.8, 0.8));
        s.scale.y = 0.72;
        c.add(s);
      }
      c.position.set(rnd(-60, 60), rnd(22, 34), rnd(-70, -35));
      cloudGroup.add(c);
    }
    scene.add(cloudGroup);
  })();

  /* =========================================================
     시민 업데이트
     ========================================================= */
  function dampAngle(a, b, l, dt) {
    var d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
    return a + d * (1 - Math.exp(-l * dt));
  }

  function pickNewTarget(c) {
    c.target.set(rnd(-4.6, 4.6), 0, rnd(1.0, 5.8));
    c.t = 0;
    c.state = 'walk';
  }

  function landCitizen(c) {
    c.y = 0;
    c.state = 'idle';
    c.t = rnd(0.6, 2.2);
    c.group.rotation.set(0, c.group.rotation.y, 0);
    c.body.rotation.z = 0;
    if (c.abFall) {
      c.abFall = false;
      dizzyCitizen(c, 2.6);
      if (Math.random() < 0.45) giveAlienLook(c, 10);
      sayBubble(c.group, pick(['어질어질…', '방금 UFO였어?!', '하늘에서 떨어졌다!']), 1.8);
      toast('🛸 툭! 바닥에 떨어져 어질어질해요');
    }
    if (c.shockT <= 0 && c.spicyT <= 0 && c.dizzyT <= 0) setFace(c, 'idle', 0);
    spawnDust(c.group.position.x, c.group.position.z, 5);
    Sfx.thud();
    if (manhole.open && Math.abs(c.group.position.x - manhole.pos.x) < 1.0 && Math.abs(c.group.position.z - manhole.pos.z) < 1.0) {
      swallowManhole(c);
    }
  }

  function updateCitizen(c, dt, t) {
    var p = c.group.position;
    c.scaleNow = damp(c.scaleNow, c.baseScale, 7, dt);
    if (c.state !== 'trash' && c.state !== 'hole') c.group.scale.setScalar(c.scaleNow);

    if (c.cool > 0) c.cool -= dt;
    if (c.panicT > 0) c.panicT -= dt;
    if (c.alienT > 0) {
      c.alienT -= dt;
      if (c.alienT <= 0 && c.alienG) {
        c.headG.remove(c.alienG);
        c.alienG = null;
        if (c.state !== 'grabbed') setFace(c, c.face === 'dizzy' ? c.face : 'idle', 0);
      }
    }

    /* 타이머 · 표정 */
    if (c.coffeeT > 0) {
      c.coffeeT -= dt;
      if (Math.random() < dt * 4) spawnPart(p.x + rnd(-0.3, 0.3), SY + c.y + 2.3, p.z + rnd(-0.2, 0.2), rnd(-0.5, 0.5), rnd(0.8, 1.6), rnd(-0.5, 0.5), 'sparkle', rnd(0.2, 0.4), 0.7);
      if (c.coffeeT <= 0) setFace(c, 'idle', 0);
    }
    if (c.spicyT > 0) {
      c.spicyT -= dt;
      if (Math.random() < dt * 12) spawnPart(p.x + rnd(-0.15, 0.15), SY + c.y + 1.5, p.z + 0.4, rnd(-0.7, 0.7), rnd(1.2, 2.6), rnd(0.8, 2.2), 'fire', rnd(0.18, 0.34), 0.6);
      if (c.spicyT <= 0) setFace(c, 'idle', 0);
    }
    if (c.wetT > 0) {
      c.wetT -= dt;
      if (Math.random() < dt * 6) spawnPart(p.x + rnd(-0.3, 0.3), SY + c.y + rnd(0.3, 1.7), p.z + rnd(-0.2, 0.3), rnd(-0.6, 0.6), rnd(-1.6, -0.4), rnd(-0.6, 0.6), 'drop', rnd(0.15, 0.26), 0.7);
      if (c.wetT <= 0 && c.shockT <= 0) setFace(c, 'idle', 0);
    }
    if (c.shockT > 0) {
      c.shockT -= dt;
      p.x += rnd(-0.02, 0.02);
      if (Math.random() < dt * 8) spawnPart(p.x, SY + c.y + rnd(1, 2), p.z, rnd(-1.5, 1.5), rnd(0.4, 2), rnd(-1.5, 1.5), 'spark', 0.3, 0.4);
      if (c.shockT <= 0) setFace(c, 'idle', 0);
    }
    if (c.dizzyT > 0) {
      c.dizzyT -= dt;
      c.f.icon.material.rotation = t * 5;
      if (c.dizzyT <= 0) setFace(c, 'idle', 0);
    }
    if (c.faceT > 0) {
      c.faceT -= dt;
      if (c.faceT <= 0) {
        if (c.state === 'sit') setFace(c, 'sleep', 0);
        else if (c.shockT <= 0 && c.spicyT <= 0 && c.dizzyT <= 0) setFace(c, 'idle', 0);
      }
    }

    /* 상태 */
    if (c.state === 'grabbed') {
      c.y = damp(c.y, 2.1, 12, dt);
      p.y = SY + c.y;
      var sw = Math.sin(t * 7 + c.id);
      c.legL.rotation.x = sw * 0.32;
      c.legR.rotation.x = -sw * 0.32;
      c.armL.rotation.z = damp(c.armL.rotation.z, -2.15, 10, dt);
      c.armR.rotation.z = damp(c.armR.rotation.z, 2.15, 10, dt);
      c.body.rotation.z = Math.sin(t * 3) * 0.07;
      c.group.rotation.x = damp(c.group.rotation.x, 0, 10, dt);
      return;
    }

    if (c.state === 'abduct') {
      if (c.abDelay > 0) c.abDelay -= dt;
      c.y = damp(c.y, c.abY || 7.2, (c.abDelay > 0 ? 0.5 : 2.3), dt);
      p.y = SY + c.y;
      c.spin += dt * (6 + (c.id % 3));
      c.group.rotation.y = c.spin;
      c.group.rotation.x = Math.sin(t * 3.2 + c.id) * 0.18;
      c.group.rotation.z = Math.cos(t * 2.7 + c.id) * 0.18;
      c.armL.rotation.z = -2.7 + Math.sin(t * 15) * 0.35;
      c.armR.rotation.z = 2.7 - Math.sin(t * 15) * 0.35;
      c.legL.rotation.x = Math.sin(t * 12) * 0.7;
      c.legR.rotation.x = -Math.sin(t * 12) * 0.7;
      if (Math.random() < dt * 5) {
        spawnPart(p.x + rnd(-0.4, 0.4), p.y + rnd(0.6, 2), p.z + rnd(-0.4, 0.4),
          rnd(-1, 1), rnd(1.5, 3.5), rnd(-1, 1), 'sparkle', rnd(0.2, 0.36), 0.6);
      }
      return;
    }

    if (c.state === 'air' || c.state === 'jump') {
      c.vy -= 26 * dt;
      c.y += c.vy * dt;
      p.x += c.vel.x * dt;
      p.z += c.vel.z * dt;
      p.x = clamp(p.x, -13, 13);
      p.z = clamp(p.z, -11, 9.5);
      p.y = SY + c.y;
      c.tumble += dt * (5 + Math.abs(c.vy) * 0.7);
      c.group.rotation.x = Math.sin(c.tumble) * 0.55;
      c.group.rotation.z = Math.cos(c.tumble * 0.8) * 0.3;
      c.legL.rotation.x = -0.35 + Math.sin(t * 9) * 0.3;
      c.legR.rotation.x = -0.35 - Math.sin(t * 9) * 0.3;
      c.armL.rotation.z = -1.6 + Math.sin(t * 10) * 0.4;
      c.armR.rotation.z = 1.6 - Math.sin(t * 10) * 0.4;
      if (c.y <= 0) {
        if (c.vy < -6.5) {
          c.y = 0.02;
          c.vy = -c.vy * 0.32;
          Sfx.bounce();
          spawnDust(p.x, p.z, 4);
          if (c.vy < 3) { c.vy = 0; landCitizen(c); }
        } else {
          landCitizen(c);
        }
      }
      return;
    }

    if (c.state === 'hole') {
      c.t += dt;
      var k = Math.min(1, c.t / 0.35);
      c.group.scale.setScalar(c.scaleNow * (1 - k * 0.92));
      c.group.rotation.y += dt * 12;
      if (c.t > 1.25) {
        p.set(manhole.pos.x + rnd(-1.4, 1.4), SY, manhole.pos.z + rnd(1.0, 2.0));
        c.group.scale.setScalar(c.scaleNow);
        c.state = 'air'; c.vy = 9.5; c.vel.set(rnd(-1.5, 1.5), 0, rnd(0.5, 2));
        setFace(c, 'surprise', 2);
        Sfx.scream(); Sfx.splash();
        for (var i = 0; i < 12; i++) {
          spawnPart(p.x, SY + 0.2, p.z, rnd(-2.5, 2.5), rnd(3, 7), rnd(-2.5, 2.5), 'splash', rnd(0.18, 0.32), 0.8);
        }
        shakeScreen(0.2);
      }
      return;
    }

    if (c.state === 'trash') {
      c.t += dt;
      c.group.scale.setScalar(0.02);
      if (c.t > 1.1) {
        p.set(trashcan.pos.x, SY + 0.9, trashcan.pos.z);
        c.group.scale.setScalar(c.scaleNow);
        c.state = 'air'; c.vy = 8; c.vel.set(rnd(-2, 2), 0, rnd(0.5, 2));
        setFace(c, 'dizzy', 2);
        Sfx.pop();
        toast('🗑️ 덜컹덜컹… 시민이 튀어나왔어요!');
      }
      return;
    }

    if (c.state === 'sit') {
      c.t += dt;
      c.legL.rotation.x = damp(c.legL.rotation.x, -1.42, 8, dt);
      c.legR.rotation.x = damp(c.legR.rotation.x, -1.38, 8, dt);
      c.armL.rotation.x = damp(c.armL.rotation.x, 0.15, 6, dt);
      c.armR.rotation.x = damp(c.armR.rotation.x, 0.15, 6, dt);
      c.armL.rotation.z = damp(c.armL.rotation.z, -0.1, 6, dt);
      c.armR.rotation.z = damp(c.armR.rotation.z, 0.1, 6, dt);
      c.body.rotation.z = Math.sin(t * 1.4) * 0.03;
      c.headG.rotation.z = Math.sin(t * 1.2) * 0.12;
      c.f.icon.material.rotation = 0;
      return;
    }

    if (c.state === 'tornado') {
      c.armL.rotation.z = -2.4 + Math.sin(t * 12) * 0.5;
      c.armR.rotation.z = 2.4 - Math.sin(t * 12) * 0.5;
      c.legL.rotation.x = Math.sin(t * 13) * 0.7;
      c.legR.rotation.x = -Math.sin(t * 13) * 0.7;
      c.group.rotation.y += dt * 10;
      return;
    }

    /* 걷기 · 서기 */
    c.group.rotation.x = damp(c.group.rotation.x, 0, 10, dt);
    c.group.rotation.z = damp(c.group.rotation.z, 0, 10, dt);
    c.body.rotation.z = damp(c.body.rotation.z, 0, 8, dt);
    c.headG.rotation.z = damp(c.headG.rotation.z, 0, 6, dt);
    c.armL.rotation.z = damp(c.armL.rotation.z, -0.12, 8, dt);
    c.armR.rotation.z = damp(c.armR.rotation.z, 0.12, 8, dt);
    p.y = SY + c.y;

    if (c.state === 'idle') {
      c.t -= dt;
      var toCam = Math.atan2(cam.target.x - p.x, cam.target.z - p.z);
      c.group.rotation.y = dampAngle(c.group.rotation.y, toCam + Math.sin(c.id) * 0.3, 2.2, dt);
      var br = Math.sin(t * 2 + c.id) * 0.012;
      c.group.scale.setScalar(c.scaleNow * (1 + br));
      c.legL.rotation.x = damp(c.legL.rotation.x, 0, 8, dt);
      c.legR.rotation.x = damp(c.legR.rotation.x, 0, 8, dt);
      c.armL.rotation.x = damp(c.armL.rotation.x, 0, 8, dt);
      c.armR.rotation.x = damp(c.armR.rotation.x, 0, 8, dt);
      c.body.position.y = Math.abs(Math.sin(t * 2 + c.id)) * 0.02;
      if (c.t <= 0) pickNewTarget(c);
      return;
    }

    /* walk */
    var spd = c.walkSpeed * (c.coffeeT > 0 ? 3.2 : 1) * (c.spicyT > 0 ? 2.2 : 1) * (c.sizeMode === 2 ? 1.5 : 1) * (c.panicT > 0 ? 2.3 : 1);
    var dx = c.target.x - p.x, dz = c.target.z - p.z;
    var dd = Math.hypot(dx, dz);
    c.t += dt;
    if (dd < 0.32 || c.t > 8) {
      if (Math.random() < 0.45) { c.state = 'idle'; c.t = rnd(0.5, 2.4); }
      else pickNewTarget(c);
    } else {
      p.x += (dx / dd) * spd * dt;
      p.z += (dz / dd) * spd * dt;
      c.group.rotation.y = dampAngle(c.group.rotation.y, Math.atan2(dx, dz), 7, dt);
    }
    c.phase += dt * (4.5 + spd * 3.2);
    var sw2 = Math.sin(c.phase);
    var amp = c.coffeeT > 0 ? 0.95 : 0.55;
    c.legL.rotation.x = sw2 * amp;
    c.legR.rotation.x = -sw2 * amp;
    c.armL.rotation.x = -sw2 * amp * 0.85;
    c.armR.rotation.x = sw2 * amp * 0.85;
    c.body.position.y = Math.abs(sw2) * 0.035;
    if (c.panicT > 0) {
      c.armL.rotation.z = -1.9 + Math.sin(t * 18) * 0.5;
      c.armR.rotation.z = 1.9 - Math.sin(t * 18) * 0.5;
      c.headG.rotation.z = Math.sin(t * 14) * 0.12;
    }
  }

  /* =========================================================
     자동차 · 소품 업데이트
     ========================================================= */
  function updateCars(dt, t) {
    carList.forEach(function (car) {
      var g = car.group;
      if (car.abduct) {
        g.position.y = damp(g.position.y, car.abY || 6.2, 2.1, dt);
        car.y = g.position.y;
        g.rotation.y += dt * 5.2;
        g.rotation.z = Math.sin(t * 3) * 0.12;
        return;
      }
      if (car.held) {
        g.position.y = damp(g.position.y, 1.4, 8, dt);
        g.rotation.z = Math.sin(t * 2) * 0.06;
        return;
      }
      g.rotation.z = damp(g.rotation.z, 0, 6, dt);
      if (car.y > 0.001 || Math.abs(car.vy) > 0.01) {
        car.vy -= 30 * dt;
        car.y += car.vy * dt;
        g.position.z = damp(g.position.z, car.laneZ, 3.5, dt);
        if (car.y <= 0) {
          car.y = 0;
          if (car.vy < -4.5) { car.vy = -car.vy * 0.32; Sfx.thud(); spawnDust(car.x, g.position.z, 6); }
          else { car.vy = 0; }
        }
        g.position.y = car.y;
        return;
      }
      g.position.y = damp(g.position.y, 0, 12, dt);
      if (car.resumeT > 0) {
        car.resumeT -= dt;
        if (car.resumeT <= 0) { car.speed = car.base * 0.5; Sfx.honk(); }
        return;
      }
      var targetSpeed = car.base;
      if (traffic.red) {
        if (car.dir < 0 && car.x > 6.5 && car.x < 13) targetSpeed = 0;
        if (car.dir > 0 && car.x < 0.4 && car.x > -6) targetSpeed = 0;
      }
      car.speed = damp(car.speed, targetSpeed, 4.5, dt);
      car.x += car.dir * car.speed * dt;
      if (car.x > 47) car.x = -47;
      if (car.x < -47) car.x = 47;
      g.position.x = car.x;
      /* 시민 치기 */
      if (car.speed > 1.6) {
        citizens.forEach(function (c) {
          if (c.cool > 0) return;
          if (c.state !== 'walk' && c.state !== 'idle') return;
          if (Math.abs(c.group.position.z - g.position.z) > 1.25) return;
          if (Math.abs(c.group.position.x - car.x) > (car.kind === 'bus' ? 3.5 : 2.1)) return;
          c.cool = 1.4;
          c.state = 'air';
          c.vy = 8.5;
          c.vel.set(car.dir * 4.5, 0, rnd(-2, 2));
          c.tumble = 0;
          setFace(c, 'surprise', 2.2);
          Sfx.honk();
          spit(c, 'star', 1.5);
          shakeScreen(0.25);
          for (var i = 0; i < 6; i++) {
            spawnPart(c.group.position.x, SY + 1, c.group.position.z, rnd(-2, 2), rnd(1, 3), rnd(-2, 2), 'spark', 0.4, 0.5);
          }
          Sfx.thud();
        });
      }
    });
  }

  function updateProps(dt, t) {
    /* 소화전 */
    if (hydrant.active) {
      hydrant.t += dt;
      var on = hydrant.t < 2.6;
      hydrant.jet.visible = true;
      hydrant.jet.scale.y = damp(hydrant.jet.scale.y, on ? 5.6 : 0.001, on ? 16 : 6, dt);
      hydrant.foam.material.opacity = on ? 0.55 : 0;
      hydrant.foam.position.y = 1.0 + hydrant.jet.scale.y * 0.92;
      hydrant.foam.scale.setScalar(1.6 + hydrant.jet.scale.y * 0.45);
      hydrant.lid.position.y = 1.14 + (on ? Math.min(0.9, hydrant.t * 6) : Math.max(0, hydrant.lid.position.y - 1.14 - dt * 2));
      hydrant.lid.rotation.z += dt * (on ? 7 : 0);
      if (on) {
        if (Math.random() < dt * 22) {
          spawnPart(hydrant.pos.x + rnd(-0.2, 0.2), SY + 5.6, hydrant.pos.z + rnd(-0.2, 0.2),
            rnd(-2.6, 2.6), rnd(-1, 1.4), rnd(-2.6, 2.6), 'drop', rnd(0.12, 0.22), 1.1);
        }
        citizensNear(hydrant.pos.x, hydrant.pos.z, 4.4, function (c) {
          if (c.state === 'grabbed' || c.state === 'trash' || c.state === 'hole') return;
          if (c.wetT <= 0) wetCitizen(c);
        });
      } else {
        hydrant.active = false;
        hydrant.jet.visible = false;
        hydrant.lid.position.y = 1.14;
        hydrant.lid.rotation.z = 0;
      }
    }

    /* 맨홀 */
    var lidTargetX = manhole.open ? -0.95 : 0;
    var lidTargetRot = manhole.open ? -0.12 : 0;
    manhole.lid.position.x = damp(manhole.lid.position.x, lidTargetX, 6, dt);
    manhole.lid.rotation.z = damp(manhole.lid.rotation.z, lidTargetRot, 6, dt);
    manhole.lid.position.y = damp(manhole.lid.position.y, manhole.open ? (Math.abs(manhole.lid.position.x) > 0.2 ? 0.16 : 0) : 0, 8, dt);

    /* 쓰레기통 */
    if (trashcan.openT > 0) {
      trashcan.openT -= dt;
      trashcan.hinge.rotation.x = damp(trashcan.hinge.rotation.x, -1.15, 12, dt);
      if (trashcan.openT <= 0) { }
    } else {
      trashcan.hinge.rotation.x = damp(trashcan.hinge.rotation.x, 0, 8, dt);
    }
    if (trashcan.shake > 0) {
      trashcan.shake -= dt * 1.6;
      trashcan.group.rotation.z = Math.sin(t * 30) * 0.07 * trashcan.shake;
      trashcan.group.position.x = trashcan.pos.x + Math.sin(t * 26) * 0.05 * trashcan.shake;
    } else {
      trashcan.group.rotation.z = damp(trashcan.group.rotation.z, 0, 8, dt);
      trashcan.group.position.x = damp(trashcan.group.position.x, trashcan.pos.x, 8, dt);
    }

    /* 나무 흔들림 */
    treeData.forEach(function (tr) {
      if (tr.shake > 0) {
        tr.shake -= dt;
        tr.crown.rotation.z = Math.sin(t * 26) * 0.09 * Math.max(0, tr.shake);
        tr.crown.rotation.x = Math.cos(t * 22) * 0.05 * Math.max(0, tr.shake);
      } else {
        tr.crown.rotation.z = damp(tr.crown.rotation.z, Math.sin(t * 1.2) * 0.012, 4, dt);
      }
    });

    /* 떡볶이 김 */
    tteokCart.t += dt;
    tteokCart.steam.forEach(function (sp, i) {
      var ph = (t * 0.6 + i * 0.33) % 1;
      sp.position.y = 2.05 + ph * 1.1;
      sp.material.opacity = 0.35 * (1 - ph) * (1 - ph);
      sp.scale.setScalar(0.5 + ph * 0.9);
    });

    /* 붕어빵 노점 김 */
    breadStand.t += dt;
    breadStand.steam.forEach(function (sp, i) {
      var ph = (t * 0.5 + i * 0.33) % 1;
      sp.position.y = 1.36 + ph * 0.95;
      sp.material.opacity = 0.3 * (1 - ph) * (1 - ph);
      sp.scale.setScalar(0.55 + ph * 0.8);
    });

    /* 사과 물리 */
    for (var i = apples.length - 1; i >= 0; i--) {
      var a = apples[i];
      a.vy -= 22 * dt;
      a.y += a.vy * dt;
      a.mesh.position.y = a.y;
      a.mesh.position.x += a.vx * dt;
      a.mesh.position.z += a.vz * dt;
      a.mesh.rotation.z += dt * 4;
      if (a.y <= SY + 0.2) {
        a.y = SY + 0.2;
        a.mesh.position.y = a.y;
        if (Math.abs(a.vy) > 2.2) { a.vy = -a.vy * 0.42; }
        else { a.vy = 0; a.vx *= 0.8; a.vz *= 0.8; }
        a.life = (a.life || 0) + dt;
        if (a.life > 5 && !a.used) { a.used = true; world.remove(a.mesh); apples.splice(i, 1); continue; }
      }
      if (!a.used) {
        for (var ci = 0; ci < citizens.length; ci++) {
          var c = citizens[ci];
          if (c.state !== 'walk' && c.state !== 'idle') continue;
          if (Math.abs(c.group.position.x - a.mesh.position.x) < 0.55 &&
            Math.abs(c.group.position.z - a.mesh.position.z) < 0.55 &&
            a.y > SY + 1.4 && a.y < SY + 2.4) {
            a.used = true;
            world.remove(a.mesh);
            apples.splice(i, 1);
            dizzyCitizen(c, 2.4);
            spit(c, 'star', 1.3);
            Sfx.thud();
            toast('🍎 사과가 머리에! 시민이 멍해졌어요');
            break;
          }
        }
      }
    }
  }

  /* ---------- 효과 업데이트 ---------- */
  function updateEffects(dt, t) {
    for (var i = bolts.length - 1; i >= 0; i--) {
      var b = bolts[i];
      b.t += dt;
      b.mesh.material.opacity = Math.max(0, 1 - b.t / b.life);
      if (b.t > b.life) { scene.remove(b.mesh); bolts.splice(i, 1); }
    }
    for (var j = flashes.length - 1; j >= 0; j--) {
      var f = flashes[j];
      f.t -= dt;
      f.obj.material.opacity = Math.max(0, f.t * 2);
      if (f.t <= 0) { scene.remove(f.obj); flashes.splice(j, 1); }
    }
    for (var k = meteors.length - 1; k >= 0; k--) {
      var m = meteors[k];
      m.t += dt;
      var p = Math.min(1, m.t / m.dur);
      var e = p * p;
      m.g.position.lerpVectors(m.from, m.to, e);
      m.g.rotation.x += dt * 6;
      m.g.rotation.y += dt * 4;
      if (Math.random() < dt * 40) {
        spawnPart(m.g.position.x + rnd(-0.6, 0.6), m.g.position.y + rnd(-0.6, 0.6), m.g.position.z + rnd(-0.6, 0.6),
          rnd(-1, 1), rnd(-1, 1), rnd(-1, 1), 'fire', rnd(0.25, 0.42), 0.5);
      }
      if (p >= 1) { meteorImpact(m); meteors.splice(k, 1); }
    }
    for (var q = rings.length - 1; q >= 0; q--) {
      var r = rings[q];
      r.t += dt;
      var kk = r.t / r.life;
      var s = 1 + kk * r.max;
      r.m.scale.set(s, s, s);
      r.m.material.opacity = Math.max(0, 0.9 * (1 - kk));
      if (r.t > r.life) { scene.remove(r.m); rings.splice(q, 1); }
    }
    for (var s2 = scorches.length - 1; s2 >= 0; s2--) {
      var sc2 = scorches[s2];
      sc2.t += dt;
      sc2.m.material.opacity = Math.max(0, 0.55 * (1 - sc2.t / sc2.life));
      if (sc2.t > sc2.life) { world.remove(sc2.m); scorches.splice(s2, 1); }
    }
    /* 말풍선 */
    for (var bi = bubbles.length - 1; bi >= 0; bi--) {
      var bb = bubbles[bi];
      bb.t += dt;
      var bk = bb.t / bb.life;
      bb.sp.material.opacity = bk < 0.12 ? bk / 0.12 : Math.max(0, 1 - Math.max(0, bk - 0.62) / 0.38);
      bb.sp.position.y = bb.y0 + bk * 0.35 + Math.sin(bb.t * 4) * 0.03;
      if (bb.t >= bb.life) {
        if (bb.sp.parent) bb.sp.parent.remove(bb.sp);
        bb.sp.material.dispose();
        bubbles.splice(bi, 1);
      }
    }
    /* 회오리 */
    if (tornado.on) {
      tornado.t += dt;
      if (tornado.group) {
        tornado.group.rotation.y += dt * 7;
        tornado.group.children.forEach(function (ch, idx) {
          if (ch.geometry && ch.geometry.type === 'TorusGeometry') {
            ch.rotation.z = t * (2 + idx * 0.5);
            var sc3 = 1 + Math.sin(t * 3 + idx) * 0.06;
            ch.scale.set(sc3, 1, sc3);
          }
        });
      }
      citizens.forEach(function (c) {
        var dx = c.group.position.x - tornado.x, dz = c.group.position.z - tornado.z;
        var d = Math.hypot(dx, dz);
        if (d < 3.4 && c.state !== 'grabbed' && c.state !== 'trash' && c.state !== 'hole') {
          if (c.state !== 'tornado') {
            c.state = 'tornado';
            c.tAng = Math.atan2(dz, dx);
            if (tornado.caught.indexOf(c) < 0) tornado.caught.push(c);
            setFace(c, 'surprise', 3);
            Sfx.squeak();
          }
          c.tAng += dt * (3.2 + 2 / Math.max(0.6, d));
          c.radius = damp(c.radius === undefined ? d : c.radius, 1.1 + (c.id % 5) * 0.28, 2, dt);
          c.group.position.x = tornado.x + Math.cos(c.tAng) * c.radius;
          c.group.position.z = tornado.z + Math.sin(c.tAng) * c.radius;
          c.y = 0.5 + (c.radius - 1.0) * 1.2 + Math.abs(Math.sin(t * 4 + c.id)) * 2.4;
          c.group.position.y = SY + c.y;
        } else if (c.state === 'tornado') {
          c.state = 'air';
          c.vy = 4;
          c.vel.set(rnd(-3, 3), 0, rnd(-3, 3));
        }
      });
      if (Math.random() < dt * 30) {
        spawnPart(tornado.x + rnd(-1, 1), rnd(0.2, 3.5), tornado.z + rnd(-1, 1), rnd(-2, 2), rnd(1, 3), rnd(-2, 2), 'smoke', rnd(0.3, 0.6), 0.6);
      }
    }
  }

  /* =========================================================
     UI · 힌트 라벨
     ========================================================= */
  var hintEl = document.getElementById('hint');
  var toastEl = document.getElementById('toast');
  var toastTimer = null;
  var hintsOn = true;

  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 2500);
  }
  function showHint(msg, ms) {
    hintEl.textContent = msg;
    hintEl.classList.add('show');
    clearTimeout(showHint._t);
    showHint._t = setTimeout(function () { hintEl.classList.remove('show'); }, ms || 4200);
  }
  var flashEl = document.createElement('div');
  flashEl.style.cssText = 'position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none;z-index:9;';
  document.getElementById('app').appendChild(flashEl);
  function flashScreen(a) {
    flashEl.style.transition = 'none';
    flashEl.style.opacity = a;
    requestAnimationFrame(function () {
      flashEl.style.transition = 'opacity .4s ease';
      flashEl.style.opacity = 0;
    });
  }
  function shakeScreen(a) { shake = Math.max(shake, a); }

  function setTool(t) {
    tool = t;
    document.querySelectorAll('.tool').forEach(function (b) {
      if (b.dataset.tool === 'sky' || b.dataset.tool === 'add') return;
      b.classList.toggle('on', b.dataset.tool === t);
    });
    var tips = {
      hand: '손 — 시민·차·컵을 잡아 끌고 던져요',
      bolt: '번개 — 찍은 곳에 벼락!',
      money: '돈벼락 — 찍은 곳에 돈이 쏟아져요',
      grow: '크기 — 시민을 콕 집으면 거대/개미',
      tornado: '회오리 — 누르고 있으면 시민이 빙글빙글',
      meteor: '운석 — 찍은 곳에 운석 낙하!',
      ufo: '🛸 UFO — 톡 친 곳에 납치 광선이 내려와요',
      pigeon: '🐟 붕어빵 — 바닥을 톡 치면 비둘기 떼가 몰려와요'
    };
    showHint(tips[t] || '', 2600);
  }

  function addCitizen() {
    var c = spawnCitizen(rnd(-5, 5), rnd(2, 5.4));
    toast('➕ 새 시민이 나타났어요!');
    return c;
  }

  (function wireUI() {
    document.querySelectorAll('.tool').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var t = btn.dataset.tool;
        if (t === 'sky') { toggleNight(); return; }
        if (t === 'add') { addCitizen(); return; }
        setTool(t);
      });
    });
    var muteBtn = document.getElementById('mute');
    muteBtn.addEventListener('click', function () {
      var m = !Sfx.isMuted();
      Sfx.setMuted(m);
      muteBtn.classList.toggle('off', m);
    });
    var hintBtn = document.getElementById('btnHint');
    hintBtn.addEventListener('click', function () {
      hintsOn = !hintsOn;
      hintBtn.classList.toggle('on', hintsOn);
      tagsEl.classList.toggle('off', !hintsOn);
      toast(hintsOn ? '💡 거리 소품 힌트를 켰어요' : '힌트를 껐어요');
    });
    document.getElementById('camReset').addEventListener('click', function () {
      cam.yawT = 0; cam.elT = 0.29; cam.touched = false;
      var tanV = Math.tan((camera.fov * Math.PI / 180) / 2);
      cam.distT = clamp(Math.max(19.5 / (2 * tanV), 11.8 / (2 * tanV * camera.aspect)), 13, 44);
      toast('시점을 원래대로');
    });
    document.getElementById('camUp').addEventListener('click', function () {
      cam.touched = true;
      cam.distT = clamp(cam.distT + 3, 13, 44);
    });
    document.getElementById('camDn').addEventListener('click', function () {
      cam.touched = true;
      cam.distT = clamp(cam.distT - 3, 13, 44);
    });
    window.addEventListener('keydown', function (e) {
      if (e.key === 'n' || e.key === 'N') toggleNight();
      if (e.key === 'h' || e.key === 'H') document.getElementById('btnHint').click();
    });
  })();

  /* 힌트 라벨 위치 갱신 */
  var tagsOnScreen = [];
  var shownNames = {};
  function updateTags(t) {
    var v = new THREE.Vector3();
    for (var k in shownNames) shownNames[k] = 0;
    tags.forEach(function (tg) {
      var p = tg.p;
      if (!hintsOn || p.noTag) { tg.el.classList.remove('show'); return; }
      /* 같은 이름은 한 번만 */
      if (shownNames[p.name]) { tg.el.classList.remove('show'); return; }
      v.set(p.pos.x, p.pos.y + p.tagY, p.pos.z);
      v.project(camera);
      if (v.z > 1 || v.x < -0.86 || v.x > 0.86 || v.y < -0.86 || v.y > 0.86) {
        tg.el.classList.remove('show');
        return;
      }
      var x = (v.x * 0.5 + 0.5) * W;
      var y = (-v.y * 0.5 + 0.5) * H;
      var half = Math.min(64, 22 + p.label.length * 5.2);
      if (x < half || x > W - half * 0.5 || y < 96) {
        tg.el.classList.remove('show');
        return;
      }
      shownNames[p.name] = 1;
      tg.el.style.transform = 'translate(-50%,-100%) translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)';
      tg.el.classList.add('show');
    });
  }

  /* =========================================================
     초기 시민 · 시작
     ========================================================= */
  var PRESETS = [
    { style: 'bob', outfit: 'dress', x: -2.6, z: 3.2, shirt: '#ff9ecd', pants: '#5a4a7a', hair: '#2b2430' },
    { style: 'short', outfit: 'hoodie', x: -0.3, z: 4.4, shirt: '#63c8f2', pants: '#3f4a63', hair: '#1f1f2b', bag: '#e8563f' },
    { style: 'pony', outfit: 'tee', x: 2.4, z: 2.6, shirt: '#ffd93d', pants: '#2f6f8f', hair: '#6b4a2c', shades: true },
    { style: 'bun', outfit: 'jacket', x: -4.1, z: 4.6, shirt: '#8de08a', pants: '#43484f', hair: '#4a3428', glasses: true },
    { style: 'cap', outfit: 'hoodie', x: 4.2, z: 4.6, shirt: '#ff8c8c', pants: '#7a5230', hair: '#2b2430', capColor: '#4a7fd0', scale: 0.78 },
    { style: 'beanie', outfit: 'jacket', x: -1.4, z: 5.4, shirt: '#9b8cff', pants: '#2d3a5a', hair: '#c9a063', scarf: '#e8563f', capColor: '#7bc47f' },
    { style: 'afro', outfit: 'tee', x: 0.9, z: 5.7, shirt: '#ff7043', pants: '#3f4a63', hair: '#2b2430' },
    { style: 'long', outfit: 'dress', x: 3.6, z: 3.6, shirt: '#7de0d3', pants: '#5a4a7a', hair: '#4a3428', bag: '#c9a24a' },
    { style: 'short', outfit: 'jacket', x: -3.4, z: 1.8, shirt: '#fafafa', pants: '#5a4a7a', hair: '#8a5a3a', glasses: true },
    { style: 'bob', outfit: 'tee', x: 1.9, z: 4.6, shirt: '#5b74e8', pants: '#43484f', hair: '#3c2f4a', phones: true, scale: 0.8 },
    { style: 'pony', outfit: 'hoodie', x: -0.9, z: 2.2, shirt: '#b0e57c', pants: '#2f6f8f', hair: '#1f1f2b', bag: '#5b74e8' }
  ];
  PRESETS.forEach(function (o) {
    var c = makeCitizen(o);
    c.group.position.set(o.x, SY, o.z);
    c.target.set(rnd(-6, 6), 0, rnd(1, 6));
  });

  /* ---------- 렌더 루프 ---------- */
  var lastT = T();
  var lastTags = 0;
  var running = true;
  /* 적응형 품질: 느린 기기에서는 해상도·그림자를 낮춘다 */
  var perf = { t: 0, frames: 0, checked: 0, level: 0 };
  var stepT = 0.6;
  function checkPerf(dt) {
    if (perf.checked >= 2) return;
    perf.t += dt; perf.frames++;
    if (perf.t < 2.5) return;
    var fps = perf.frames / perf.t;
    perf.t = 0; perf.frames = 0; perf.checked++;
    if (fps < 24 && perf.level === 0) {
      perf.level = 1;
      DPR_CAP = 1;
      renderer.setPixelRatio(1);
      renderer.setSize(W, H, false);
      sunLight.castShadow = false;
      renderer.shadowMap.enabled = false;
    }
  }

  function frame() {
    if (!running) return;
    requestAnimationFrame(frame);
    var t = T();
    var dt = Math.min(0.05, Math.max(0.001, t - lastT));
    lastT = t;

    checkPerf(dt);
    updateNight(dt);
    updateCamera(dt);
    updateTags(t);

    for (var i = 0; i < citizens.length; i++) updateCitizen(citizens[i], dt, t);
    updateCars(dt, t);
    updateProps(dt, t);
    updateEffects(dt, t);
    updateUfo(dt, t);
    updatePigeons(dt, t);
    updateBreads(dt, t);
    updateParts(dt);

    /* 구름 이동 */
    cloudGroup.children.forEach(function (cl, idx) {
      cl.position.x += dt * (0.6 + idx * 0.12);
      if (cl.position.x > 70) cl.position.x = -70;
    });
    sunGroup.position.x = -42 + Math.sin(t * 0.02) * 2;

    /* 발소리 (가까운 시민이 걸을 때만, 아주 작게) */
    stepT -= dt;
    if (stepT <= 0) {
      stepT = rnd(0.42, 0.75);
      for (var si2 = 0; si2 < citizens.length; si2++) {
        var cw = citizens[si2];
        if (cw.state === 'walk' && Math.abs(cw.group.position.x) < 6 && cw.group.position.z < 7) { Sfx.step(); break; }
      }
    }

    /* 힌트 반짝임 */
    if (hintsOn && Math.random() < dt * 1.6) {
      var pr = props[Math.floor(Math.random() * props.length)];
      spawnPart(pr.pos.x + rnd(-0.4, 0.4), pr.pos.y + rnd(0.6, 1.4), pr.pos.z + rnd(-0.3, 0.3),
        0, rnd(0.3, 0.9), 0, 'glint', rnd(0.35, 0.6), 0.9);
    }

    renderer.render(scene, camera);
  }

  resize();
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
  setTimeout(function () { loadEl.classList.add('hide'); }, 220);
  setTimeout(function () {
    showHint('🖐 시민을 손가락으로 집어 던져 보세요!\n소화전·맨홀·커피·떡볶이도 직접 만질 수 있어요\n🛸 UFO · 🐟 붕어빵 버튼도 있어요', 8000);
  }, 700);

  /* 테스트 · 디버그용 (일반 사용에는 영향 없음) */
  window.__PCG = {
    ready: true,
    version: '3d-2',
    citizens: citizens,
    props: props,
    cars: carList,
    state: function () {
      var perching = 0, flying = 0, breads0 = 0;
      pigeons.forEach(function (pg) {
        if (pg.state === 'perch') perching++;
        if (pg.state !== 'off') flying++;
      });
      breads.forEach(function (b) { if (!b.taken) breads0++; });
      return {
        citizens: citizens.length,
        cars: carList.length,
        night: night,
        tool: tool,
        hydrant: hydrant.active,
        manhole: manhole.open,
        lights: traffic.red ? 'red' : 'green',
        apples: apples.length,
        bolts: bolts.length,
        meteors: meteors.length,
        parts: parts.length,
        tornado: tornado.on,
        ufo: ufo.on,
        ufoT: +ufo.t.toFixed(2),
        ufoBeam: ufo.beamOn,
        ufoPick: ufo.pick.length,
        pigeons: flying,
        perching: perching,
        breads: breads0,
        bubbles: bubbles.length,
        states: citizens.map(function (c) { return c.state; }),
        info: citizens.map(function (c) {
          return {
            state: c.state, face: c.face,
            coffee: c.coffeeT > 0, spicy: c.spicyT > 0, wet: c.wetT > 0,
            shock: c.shockT > 0, dizzy: c.dizzyT > 0, size: c.sizeMode,
            alien: c.alienT > 0,
            x: +c.group.position.x.toFixed(2), y: +c.group.position.y.toFixed(2), z: +c.group.position.z.toFixed(2)
          };
        })
      };
    },
    ufo: function (x, z) { launchUfo(x === undefined ? 1.5 : x, z === undefined ? 3 : z); return true; },
    ufoObj: function () { return ufo; },
    pigeons: function (x, z) { dropBungeoppang(x === undefined ? 1.5 : x, z === undefined ? 3.5 : z); return true; },
    pigeonList: pigeons,
    breadList: breads,
    pigeonInfo: function () {
      return pigeons.map(function (pg) {
        return { state: pg.state, mode: pg.mode, y: +pg.group.position.y.toFixed(2), perch: pg.perchC };
      });
    },
    pick: function (cx, cy) {
      var h = pickAt(cx, cy);
      if (!h) return null;
      var u = h.object.userData;
      return {
        dist: +h.distance.toFixed(2),
        citizen: u.citizen ? u.citizen.id : null,
        prop: u.prop ? u.prop.name : null,
        car: u.car ? u.car.kind : null,
        geo: h.object.geometry ? h.object.geometry.type : null,
        point: h.point.toArray().map(function (v) { return +v.toFixed(2); })
      };
    },
    texStats: function () {
      var m = litMats[0];
      if (!m || !m.emissiveMap || !m.emissiveMap.image) return null;
      var img = m.emissiveMap.image;
      var c = document.createElement('canvas');
      c.width = img.width; c.height = img.height;
      var x = c.getContext('2d');
      x.drawImage(img, 0, 0);
      var d = x.getImageData(0, 0, c.width, c.height).data;
      var lit = 0, total = 0;
      for (var i = 0; i < d.length; i += 4) {
        total++;
        if (d[i] > 20 || d[i + 1] > 20 || d[i + 2] > 20) lit++;
      }
      var mapImg = m.map && m.map.image;
      return { w: c.width, h: c.height, lit: lit, total: total, hasMapImage: !!mapImg };
    },
    debugMats: function () {
      return {
        lit: litMats.length,
        ei: litMats.map(function (m) { return +m.emissiveIntensity.toFixed(2); }).slice(0, 3),
        hasEmi: litMats.map(function (m) { return !!m.emissiveMap; }).slice(0, 3),
        emissive: litMats[0] ? litMats[0].emissive.getHexString() : null,
        sun: +sunLight.intensity.toFixed(2),
        hemi: +hemi.intensity.toFixed(2),
        amb: +ambient.intensity.toFixed(2),
        lamps: lamps.map(function (l) { return +l.light.intensity.toFixed(2); }),
        night: +night.toFixed(2)
      };
    },
    whatIsAt: function (x, y) {
      var hits = [];
      setRay(x, y);
      var all = [];
      scene.traverse(function (o) { if (o.isMesh) all.push(o); });
      var hs = raycaster.intersectObjects(all, false);
      for (var i = 0; i < Math.min(3, hs.length); i++) {
        var m = hs[i].object.material;
        var single = Array.isArray(m) ? m[hs[i].face && hs[i].face.materialIndex] : m;
        hits.push({
          geo: hs[i].object.geometry.type,
          matIndex: hs[i].face ? hs[i].face.materialIndex : null,
          color: single && single.color ? single.color.getHexString() : null,
          map: !!(single && single.map),
          emi: single && single.emissive ? single.emissive.getHexString() : null,
          emiInt: single ? single.emissiveIntensity : null,
          dist: +hs[i].distance.toFixed(1)
        });
      }
      return hits;
    },
    held: function () { return held ? { kind: held.kind, moved: held.moved, hist: held.hist.length } : null; },
    drag: function () { return drag ? { mode: drag.mode, moved: drag.moved } : null; },
    project: function (x, y, z) {
      var v = new THREE.Vector3(x, y, z).project(camera);
      return { x: (v.x * 0.5 + 0.5) * W, y: (-v.y * 0.5 + 0.5) * H, z: v.z };
    },
    citizenScreen: function (i) {
      var c = citizens[i || 0];
      return this.project(c.group.position.x, c.group.position.y + 1.2, c.group.position.z);
    },
    propScreen: function (name, dy) {
      var p = this.prop(name);
      return p ? this.project(p.pos.x, p.pos.y + (dy === undefined ? 0.35 : dy), p.pos.z) : null;
    },
    hydrantObj: function () { return hydrant; },
    face: function (index, name) {
      var c = citizens[index];
      if (!c) return false;
      setFace(c, name, 0);
      return true;
    },
    setQuality: function (on) {
      perf.checked = 3;
      if (on === false) {
        perf.level = 1; DPR_CAP = 1;
        renderer.setPixelRatio(1); renderer.setSize(W, H, false);
        renderer.shadowMap.enabled = false; sunLight.castShadow = false;
      } else {
        perf.level = 0;
        DPR_CAP = Math.min(window.devicePixelRatio || 1, 1.75);
        renderer.setPixelRatio(DPR_CAP); renderer.setSize(W, H, false);
        renderer.shadowMap.enabled = true; sunLight.castShadow = true;
        scene.traverse(function (o) { if (o.isMesh && o.material) { var ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach(function (m) { m.needsUpdate = true; }); } });
      }
      return { dpr: DPR_CAP, shadows: renderer.shadowMap.enabled };
    },
    prop: function (name) {
      for (var i = 0; i < props.length; i++) if (props[i].name === name) return props[i];
      return null;
    },
    tap: function (name) {
      var p = this.prop(name);
      if (p && p.tap) { p.tap(); return true; }
      return false;
    },
    dropOn: function (index, name) {
      var c = citizens[index || 0];
      var p = this.prop(name);
      if (!c || !p || !p.drop) return false;
      c.group.position.set(p.pos.x, SY, p.pos.z);
      c.state = 'walk';
      return p.drop(c);
    },
    grab: function (index) {
      var c = citizens[index || 0];
      if (c) { c.state = 'air'; c.vy = 9; c.vel.set(rnd(-2, 2), 0, rnd(-2, 2)); }
    },
    camera: cam
  };
})();
