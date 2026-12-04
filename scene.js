/* Berth 3D scene: an Indian station on a bright day, LHB rake, WAP-7-style engine,
   detailed AC 3-tier / sleeper / 2-tier interiors with a look-around seat view. */
window.BerthScene = function (X) {
  "use strict";
  if (!window.THREE) return null;
  var canvas = document.getElementById("gl"), renderer;
  var lite = X.q === "lite";
  try { renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: !lite, powerPreference: lite ? "default" : "high-performance" }); } catch (e) { return null; }
  if (!renderer.getContext()) return null;

  var api = { ok: true, onPick: null };
  var V = THREE.Vector3, PI = Math.PI, seed = X.seed, CLS = X.CLS, berthType = X.berthType, TYPE_NAME = X.TYPE_NAME, S = X.S;
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var small = Math.min(innerWidth, innerHeight) < 700;
  renderer.setPixelRatio(lite ? 1 : Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2));
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = !lite; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  var scene = new THREE.Scene();
  function col(h) { return new THREE.Color(h).convertSRGBToLinear(); }
  scene.fog = new THREE.FogExp2(col(0x1f1c2e), .0036);
  var camera = new THREE.PerspectiveCamera(38, innerWidth / innerHeight, .05, 3000);

  function std(c, r, m, o) { var p = { color: col(c), roughness: r == null ? .8 : r, metalness: m || 0 }; if (o) for (var k in o) p[k] = o[k]; return new THREE.MeshStandardMaterial(p); }
  function glow(c, k, o) { var p = { color: col(c).multiplyScalar(k || 1), toneMapped: false }; if (o) for (var q in o) p[q] = o[q]; return new THREE.MeshBasicMaterial(p); }
  function mesh(g, m, sh) { var x = new THREE.Mesh(g, m); if (sh) { x.castShadow = true; x.receiveShadow = true; } return x; }
  function at(parent, g, m, x, y, z, sh) { var o = mesh(g, m, sh); o.position.set(x, y, z); parent.add(o); return o; }
  function cv(w, h) { var c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
  function ctex(c, rx, ry) { var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); if (rx) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry || 1); } return t; }
  function noise(x, w, h, r, n, cols, sz) { for (var i = 0; i < n; i++) { x.fillStyle = cols[Math.floor(r() * cols.length)]; var s = (sz || 2) * (.5 + r()); x.fillRect(r() * w, r() * h, s, s); } }
  var BX = function (a, b, c) { return new THREE.BoxGeometry(a, b, c); };
  var CY = function (a, b, h, s) { return new THREE.CylinderGeometry(a, b, h, s || 10); };

  /* ---------- world constants ---------- */
  var L = 22, GAP = 1.0, SP = L + GAP, W = 3.15, Y0 = 1.3, SH = 2.75, FLOOR = 1.52, CEIL = 2.66,
      PH = 1.25, P1 = [1.72, 9.72], T2 = -5.3, P2 = [-15.02, -7.02], T3 = -16.74, PL = 540, TL = 1800, CAN = 250, CAP = 1.9;
  var P1Z = (P1[0] + P1[1]) / 2, P2Z = (P2[0] + P2[1]) / 2;

  /* ---------- sky ---------- */
  var sunDir = new V(-.55, .06, -.83).normalize();
  var skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false,
    uniforms: { top: { value: col(0x04061a) }, mid: { value: col(0x1c1b3e) }, hor: { value: col(0xb4583a) }, sd: { value: sunDir }, st: { value: 1 } },
    vertexShader: "varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: "uniform vec3 top,mid,hor,sd;uniform float st;varying vec3 vP;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}void main(){float y=vP.y;vec3 c=mix(hor,mid,smoothstep(-.03,.14,y));c=mix(c,top,smoothstep(.14,.6,y));float d=max(dot(vP,sd),0.);c+=hor*pow(d,9.)*.8*smoothstep(.3,0.,y);vec2 g=floor(vP.xz/(y+1.3)*260.);c+=step(.9965,h(g))*smoothstep(.12,.5,y)*.7*st;if(y<0.)c=mix(c,vec3(.03,.028,.04),smoothstep(0.,-.05,y));gl_FragColor=linearToOutputTexel(vec4(c,1.));}"
  });
  var skyGeo = new THREE.SphereGeometry(1400, 32, 16);
  scene.add(new THREE.Mesh(skyGeo, skyMat));

  /* environment reflections */
  (function () {
    var es = new THREE.Scene(); es.add(new THREE.Mesh(skyGeo, skyMat));
    var lm = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.6, 2.1) });
    for (var i = 0; i < 6; i++) { var b = new THREE.Mesh(BX(60, 2, 6), lm); b.position.set(-150 + i * 60, 40, 60); es.add(b); }
    var pm = new THREE.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(es, .02).texture;
  })();

  /* ---------- lights ---------- */
  var hemi = new THREE.HemisphereLight(col(0x6f74b8), col(0x2a1c14), .35); scene.add(hemi);
  var sun = new THREE.DirectionalLight(col(0xff9466), .7); sun.castShadow = true;
  var sm = small ? 1024 : 2048; sun.shadow.mapSize.set(sm, sm);
  var sc = sun.shadow.camera; sc.left = -50; sc.right = 50; sc.top = 50; sc.bottom = -50; sc.near = 1; sc.far = 300; sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
  scene.add(sun); scene.add(sun.target);
  var lamps = []; for (var li = 0; li < 6; li++) { var pl = new THREE.PointLight(col(0xfff1dc), 2.4, 24, 2); pl.position.set(0, 6.3, li < 3 ? P1Z : P2Z); scene.add(pl); lamps.push(pl); }
  var NIGHT = { top: col(0x04061a), mid: col(0x1c1b3e), hor: col(0xb4583a), hs: col(0x6f74b8), hg: col(0x2a1c14), hi: .35, sc: col(0xff9466), si: .7, fog: col(0x1f1c2e), fd: .0036, lamp: 2.4, exp: 1.15 },
    DAY = { top: col(0x3f8fdc), mid: col(0x8cc4ef), hor: col(0xeef4f2), hs: col(0xe2ecff), hg: col(0x8a7660), hi: 1.25, sc: col(0xfff4e0), si: 2.4, fog: col(0xcfe0ec), fd: .0018, lamp: .25, exp: .9 },
    DUSK = { top: col(0x1b2a5c), mid: col(0x5a5c96), hor: col(0xf08a4a), hs: col(0xa9a2d0), hg: col(0x4a3420), hi: .7, sc: col(0xffa66a), si: 1.4, fog: col(0x6a5a6e), fd: .0028, lamp: 1.4, exp: 1.0 }, dayK = 0, sunUp = .06, rainK = 0;
  function mixP(a, b, k, key) { return a[key].clone ? a[key].clone().lerp(b[key], k) : a[key] + (b[key] - a[key]) * k; }
  api.setTime = function (hm) { var h = typeof hm === "string" ? (+hm.split(":")[0] + hm.split(":")[1] / 60) : (hm == null ? 19.5 : hm);
    var el = Math.sin((h - 6.2) / 12.4 * PI), A, B, k; sunUp = Math.max(.04, el * .9);
    if (el <= -.12) { A = NIGHT; B = NIGHT; k = 0; } else if (el < .28) { var u = (el + .12) / .4; if (u < .5) { A = NIGHT; B = DUSK; k = u * 2; } else { A = DUSK; B = DAY; k = (u - .5) * 2; } } else { A = DAY; B = DAY; k = 0; }
    dayK = el <= -.12 ? 0 : el >= .28 ? 1 : (el + .12) / .4;
    var P = {}; ["top", "mid", "hor", "hs", "hg", "hi", "sc", "si", "fog", "fd", "lamp", "exp"].forEach(function (q) { P[q] = mixP(A, B, k, q); });
    if (rainK) { P.top.lerp(col(0x5a6470), .6 * dayK); P.mid.lerp(col(0x7d8792), .6 * dayK); P.hor.lerp(col(0x9aa2a8), .6 * dayK); P.si *= .35; P.fd *= 1.8; P.fog.lerp(col(0x7f8a94), .5 * dayK); }
    skyMat.uniforms.top.value.copy(P.top); skyMat.uniforms.mid.value.copy(P.mid); skyMat.uniforms.hor.value.copy(P.hor); skyMat.uniforms.st.value = 1 - Math.min(1, dayK * 1.6);
    sunDir.set(-.55, sunUp, -.83).normalize(); hemi.color.copy(P.hs); hemi.groundColor.copy(P.hg); hemi.intensity = P.hi; sun.color.copy(P.sc); sun.intensity = P.si;
    scene.fog.color.copy(P.fog); scene.fog.density = P.fd; lamps.forEach(function (l) { l.intensity = P.lamp; }); renderer.toneMappingExposure = P.exp; };
  /* rain */
  var rainG = new THREE.Group(), RN = lite ? 800 : small ? 1800 : 4000, rainPos = new Float32Array(RN * 6), rr0 = seed("rain");
  for (var ri = 0; ri < RN; ri++) { var rx = (rr0() - .5) * 56, ry = rr0() * 30, rz = (rr0() - .5) * 44; rainPos.set([rx, ry, rz, rx + .06, ry - 1.4, rz], ri * 6); }
  var rainGeo = new THREE.BufferGeometry(); rainGeo.setAttribute("position", new THREE.BufferAttribute(rainPos, 3));
  rainG.add(new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: col(0xdde7f2), transparent: true, opacity: .6, depthWrite: false, fog: true }))); rainG.visible = false; scene.add(rainG);
  var dropT = (function () { var c = cv(512, 512), x = c.getContext("2d"), r = seed("drops"); x.clearRect(0, 0, 512, 512);
    for (var i = 0; i < 260; i++) { var px = r() * 512, py = r() * 512, rad = 1.5 + r() * 4; x.fillStyle = "rgba(220,235,250," + (.25 + r() * .4) + ")"; x.beginPath(); x.arc(px, py, rad, 0, 7); x.fill(); if (r() < .25) { x.fillRect(px - .8, py, 1.6, 20 + r() * 50); } }
    var t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 1); return t; })();
  var platDry = { r: .82, c: col(0xffffff) };
  api.setRain = function (on) { rainK = on ? 1 : 0; rainG.visible = !!on; M.plat.roughness = on ? .22 : platDry.r; M.plat.color.copy(on ? col(0x9a9a9a) : platDry.c); M.plat.metalness = on ? .15 : 0;
    IM.glass.map = on ? dropT : null; IM.glass.opacity = on ? .35 : .14; IM.glass.needsUpdate = true; M.plat.needsUpdate = true; api.setTime(lastH); };
  /* bright theme: the station is always shown in daylight, whatever the departure time */
  var lastH = 10.5, _st = api.setTime; api.setTime = function () { lastH = 10.5; _st(10.5); }; api.setTime();
  var coachLights = []; for (var ci = 0; ci < 3; ci++) { var cl = new THREE.PointLight(col(0xfff4e2), 0, 7.5, 2); scene.add(cl); coachLights.push(cl); }
  var pickLight = new THREE.PointLight(col(0xff6a4a), 0, 4, 2); scene.add(pickLight);

  /* ---------- textures ---------- */
  var TX = {};
  TX.plat = (function () { var c = cv(512, 512), x = c.getContext("2d"), r = seed("plat"); x.fillStyle = "#8f897c"; x.fillRect(0, 0, 512, 512);
    noise(x, 512, 512, r, 9000, ["#7f7a6e", "#9a9487", "#857f73", "#a39d90"], 2);
    x.strokeStyle = "rgba(60,56,50,.55)"; x.lineWidth = 2; for (var i = 0; i <= 512; i += 128) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 512); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(512, i); x.stroke(); }
    x.fillStyle = "rgba(40,36,30,.18)"; for (var j = 0; j < 20; j++) { x.beginPath(); x.arc(r() * 512, r() * 512, 6 + r() * 26, 0, 7); x.fill(); }
    return ctex(c, PL / 6, 1.4); })();
  TX.ballast = (function () { var c = cv(256, 256), x = c.getContext("2d"), r = seed("bal"); x.fillStyle = "#4a4540"; x.fillRect(0, 0, 256, 256); noise(x, 256, 256, r, 6000, ["#5d574f", "#3a3631", "#6b645a", "#2e2b28", "#7a7366"], 4); return ctex(c, TL / 6, 1); })();
  TX.floor = (function () { var c = cv(256, 256), x = c.getContext("2d"), r = seed("fl"); x.fillStyle = "#6d6a66"; x.fillRect(0, 0, 256, 256); noise(x, 256, 256, r, 5000, ["#7c7975", "#5f5c58", "#8a8783", "#55524e"], 2); return ctex(c, 10, 2); })();
  TX.rexine = (function () { var c = cv(128, 128), x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, 128, 128); x.strokeStyle = "rgba(0,0,0,.18)"; x.lineWidth = 2; for (var i = 16; i < 128; i += 32) { x.beginPath(); x.moveTo(0, i); x.lineTo(128, i); x.stroke(); } return ctex(c, 1, 1); })();
  TX.curtain = (function () { var c = cv(128, 64), x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, 128, 64); for (var i = 0; i < 128; i += 16) { x.fillStyle = "rgba(0,0,0,.14)"; x.fillRect(i, 0, 6, 64); } x.fillStyle = "rgba(0,0,0,.25)"; x.fillRect(0, 54, 128, 4); return ctex(c, 3, 1); })();
  TX.door = (function () { var c = cv(128, 256), x = c.getContext("2d"); x.fillStyle = "#6c6f75"; x.fillRect(0, 0, 128, 256); x.fillStyle = "#4a4d52"; x.fillRect(6, 6, 116, 244);
    x.fillStyle = "#121520"; x.fillRect(30, 30, 68, 70); x.fillStyle = "rgba(255,220,160,.5)"; x.fillRect(34, 34, 60, 30); x.fillStyle = "#b8bcc2"; x.fillRect(96, 130, 14, 4); return ctex(c); })();
  TX.louvre = (function () { var c = cv(256, 64), x = c.getContext("2d"); x.fillStyle = "#c9c4b8"; x.fillRect(0, 0, 256, 64); for (var i = 0; i < 64; i += 5) { x.fillStyle = "#77736b"; x.fillRect(0, i, 256, 2); } return ctex(c, 1, 1); })();

  /* ---------- materials ---------- */
  var M = {
    ground: std(0x121116, .97), ballast: new THREE.MeshStandardMaterial({ map: TX.ballast, roughness: 1 }), sleeper: std(0x7a766e, .9), rail: std(0xc3c9cf, .28, .95),
    plat: new THREE.MeshStandardMaterial({ map: TX.plat, roughness: .82 }), platFace: std(0x6e6a62, .9), edge: std(0xF2B705, .55, 0, { emissive: col(0x2a1e00) }), white: std(0xe8e6e0, .6),
    roof: std(0x3a3f45, .55, .55), roofUnder: std(0x9a9a92, .7, .3), pillar: std(0x58635d, .5, .5), tube: glow(0xfff3dd, 3.2),
    red: std(0x9e2a22, .38, .35), band: std(0x585c63, .35, .5), cream: std(0xeae2cd, .5, .1), roofC: std(0x8b8f94, .5, .6), under: std(0x18191c, .75, .45), bogie: std(0x26282c, .6, .5),
    wheel: std(0x45474b, .3, .9), rubber: std(0x111214, .9), steel: std(0xb8bdc2, .25, .9), glassD: std(0x0b0f18, .08, .9), white2: std(0xf2efe6, .5),
    eng: std(0xe9e4d8, .4, .3), icf: std(0x1d3c78, .42, .3), vbW: std(0xf2f2ee, .32, .25), vbB: std(0x1e4fa3, .4, .3), vbO: std(0xe8742a, .45, .2), vbG: std(0x5e6268, .5, .4), icfBand: std(0xd9dde3, .5, .2), wap4: std(0xa8321f, .42, .3), wap4b: std(0xead9a6, .45, .2), engRed: std(0xb8261f, .4, .3), engBlue: std(0x1f2f5a, .45, .3),
    lamp: glow(0xfff6e0, 5), tail: glow(0xff1a08, 6), sigR: glow(0xff2010, 6), sigG: glow(0x30ff70, 6), sigOff: std(0x101010, .4),
    mast: std(0x4b5157, .55, .6), wire: std(0x2a2c2f, .4, .7), bld: std(0x0e0f15, .95), sand: std(0x8c4630, .85), stone: std(0xd8ccae, .8),
    bench: std(0x5b6670, .45, .7), stall: std(0x2f6b4f, .6, .2), people: new THREE.MeshStandardMaterial({ roughness: .9 }), skin: std(0x7a5236, .7), bag: new THREE.MeshStandardMaterial({ roughness: .7 })
  };

  /* ---------- ground + tracks ---------- */
  var ground = mesh(new THREE.PlaneGeometry(5000, 5000), M.ground); ground.rotation.x = -PI / 2; ground.receiveShadow = true; scene.add(ground);
  var m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), v1 = new V(), v2 = new V();
  function track(z) {
    var b = at(scene, BX(TL, .3, 4.2), M.ballast, 0, .15, z); b.receiveShadow = true;
    [-.76, .76].forEach(function (dz) { at(scene, BX(TL, .15, .08), M.rail, 0, .45, z + dz).receiveShadow = true; });
    var n = Math.floor(TL / .6), im = new THREE.InstancedMesh(BX(.24, .14, 2.6), M.sleeper, n);
    for (var i = 0; i < n; i++) { m4.makeTranslation(-TL / 2 + i * .6, .34, z); im.setMatrixAt(i, m4); } im.receiveShadow = true; scene.add(im);
    at(scene, BX(TL, .02, .02), M.wire, 0, 6.1, z); at(scene, BX(TL, .025, .025), M.wire, 0, 7.15, z);
  }
  track(0); track(T2); track(T3);
  (function () { var n = Math.floor(TL / 55), ms = new THREE.InstancedMesh(CY(.13, .17, 8, 8), M.mast, n * 2), ar = new THREE.InstancedMesh(BX(.1, .12, 6.8), M.mast, n * 2);
    for (var i = 0; i < n; i++) { var x = -TL / 2 + i * 55; m4.makeTranslation(x, 4, -2.65); ms.setMatrixAt(i, m4); m4.makeTranslation(x, 7.4, -2.65); ar.setMatrixAt(i, m4);
      m4.makeTranslation(x, 4, -19.5); ms.setMatrixAt(n + i, m4); m4.makeTranslation(x, 7.4, -17.5); ar.setMatrixAt(n + i, m4); }
    ms.castShadow = true; scene.add(ms); scene.add(ar); })();

  /* ---------- station ---------- */
  var tall = new THREE.Group(); scene.add(tall);   // things hidden in the cutaway (they'd block the overhead camera)
  function platform(z0, z1, island) {
    var w = z1 - z0, zc = (z0 + z1) / 2, p = at(scene, BX(PL, PH, w), M.plat, 0, PH / 2, zc); p.receiveShadow = true;
    p.material = [M.platFace, M.platFace, M.plat, M.platFace, M.platFace, M.platFace];
    var edges = island ? [z0 + .35, z1 - .35] : [z0 + .35];
    edges.forEach(function (ez) { at(scene, BX(PL, .015, .5), M.edge, 0, PH + .008, ez); at(scene, BX(PL, .015, .08), M.white, 0, PH + .01, ez + (ez < zc ? .55 : -.55)); });
  }
  platform(P1[0], P1[1], false); platform(P2[0], P2[1], true);

  function canopy(parent, zc, width) {
    var g = new THREE.Group(); parent.add(g);
    var rl = mesh(BX(CAN * 2, .08, width / 2 + .4), M.roof, true); rl.position.set(0, 7.25, zc - width / 4); rl.rotation.x = -.09; g.add(rl);
    var rr = mesh(BX(CAN * 2, .08, width / 2 + .4), M.roof, true); rr.position.set(0, 7.25, zc + width / 4); rr.rotation.x = .09; g.add(rr);
    var un = mesh(BX(CAN * 2, .02, width), M.roofUnder); un.position.set(0, 6.95, zc); g.add(un);
    var n = Math.floor(CAN * 2 / 12) + 1, pi = new THREE.InstancedMesh(CY(.16, .18, 7 - PH, 12), M.pillar, n), be = new THREE.InstancedMesh(BX(.18, .3, width - .6), M.pillar, n),
        tu = new THREE.InstancedMesh(BX(1.25, .05, .1), M.tube, n * 4);
    for (var i = 0; i < n; i++) { var x = -CAN + i * 12; m4.makeTranslation(x, PH + (7 - PH) / 2, zc); pi.setMatrixAt(i, m4); m4.makeTranslation(x, 6.82, zc); be.setMatrixAt(i, m4);
      [[3, -width / 2 + 1.2], [3, width / 2 - 1.2], [-3, -width / 2 + 1.2], [-3, width / 2 - 1.2]].forEach(function (q, k) { m4.makeTranslation(x + q[0], 6.88, zc + q[1]); tu.setMatrixAt(i * 4 + k, m4); }); }
    pi.castShadow = true; g.add(pi); g.add(be); g.add(tu);
    return g;
  }
  canopy(tall, P1Z, 8); canopy(scene, P2Z, 8);

  /* ceiling fans (spin) */
  var fans = []; var bladeIM, fanN = 0;
  (function () { [P1Z, P2Z].forEach(function (z) { for (var x = -CAN + 6; x < CAN; x += 12) fans.push([x, z + (z === P1Z ? -1.6 : 1.6)]); });
    fanN = fans.length; var rod = new THREE.InstancedMesh(CY(.02, .02, .55, 6), M.bench, fanN), hub = new THREE.InstancedMesh(CY(.13, .1, .12, 12), M.white2, fanN);
    bladeIM = new THREE.InstancedMesh(BX(.62, .012, .13), M.white2, fanN * 3);
    fans.forEach(function (f, i) { m4.makeTranslation(f[0], 6.6, f[1]); rod.setMatrixAt(i, m4); m4.makeTranslation(f[0], 6.3, f[1]); hub.setMatrixAt(i, m4); });
    tall.add(rod); tall.add(hub); tall.add(bladeIM); })();
  function spinFans(t) { for (var i = 0; i < fanN; i++) for (var k = 0; k < 3; k++) { qq.setFromAxisAngle(v1.set(0, 1, 0), t * 5 + i + k * 2.094); v2.set(.36, 0, 0).applyQuaternion(qq); m4.compose(new V(fans[i][0] + v2.x, 6.28, fans[i][1] + v2.z), qq, new V(1, 1, 1)); bladeIM.setMatrixAt(i * 3 + k, m4); } bladeIM.instanceMatrix.needsUpdate = true; }

  /* boards */
  function dblBoard(parent, tex, w, h, x, y, z, ry) {
    var g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ map: tex, roughness: .5, emissive: new THREE.Color(1, 1, 1), emissiveMap: tex, emissiveIntensity: .45 });
    var a = mesh(new THREE.PlaneGeometry(w, h), m); g.add(a); var b = a.clone(); b.rotation.y = PI; b.position.z = -.02; g.add(b);
    var f = mesh(BX(w + .12, h + .12, .015), M.rubber); f.position.z = -.01; g.add(f);
    g.position.set(x, y, z); g.rotation.y = ry || 0; parent.add(g); return g;
  }
  var nameC = cv(1024, 288), nameT = ctex(nameC);
  [-120, 0, 120].forEach(function (x) { var b = dblBoard(tall, nameT, 5.2, 1.46, x + 18, 5.4, 9.1); [-2.2, 2.2].forEach(function (px) { at(b, CY(.06, .06, 4.2, 8), M.bench, px, -2.15, -.03); }); });
  api.setBoard = function (st) { var x = nameC.getContext("2d"); x.fillStyle = "#F2B705"; x.fillRect(0, 0, 1024, 288); x.lineWidth = 16; x.strokeStyle = "#1d1a17"; x.strokeRect(8, 8, 1008, 272);
    x.fillStyle = "#1d1a17"; x.textAlign = "center";
    if (st[4]) { x.font = '700 56px "Noto Sans Malayalam", "Noto Sans Tamil", "Noto Sans Bengali", "Noto Sans Kannada", Manjari, Mukta, sans-serif'; x.fillText(st[4], 512, 70); x.font = '600 46px Mukta, "Noto Sans Devanagari", sans-serif'; x.fillText(st[2], 512, 128); }
    else { x.font = '600 64px Mukta, "Noto Sans Devanagari", sans-serif'; x.fillText(st[2], 512, 100); }
    var en = st[1].toUpperCase(), fs = 124; do { x.font = "700 " + fs + 'px "Archivo Narrow", "Arial Narrow", sans-serif'; fs -= 6; } while (x.measureText(en).width > 940 && fs > 48); x.fillText(en, 512, st[4] ? 246 : 238);
    x.font = '700 30px "Archivo Narrow", sans-serif'; x.textAlign = "right"; x.fillText(st[3] + " m", 990, 270); nameT.needsUpdate = true; };
  function pfTex(n) { var c = cv(512, 256), x = c.getContext("2d"); x.fillStyle = "#123a7a"; x.fillRect(0, 0, 512, 256); x.fillStyle = "#fff"; x.textAlign = "center";
    x.font = '600 52px Mukta, sans-serif'; x.fillText("प्लेटफ़ॉर्म", 170, 100); x.font = '700 56px "Archivo Narrow", sans-serif'; x.fillText("PLATFORM", 170, 190); x.font = '700 200px "Archivo Narrow", sans-serif'; x.fillText(n, 410, 200); return ctex(c); }
  var pf1 = pfTex("1"), pf2 = pfTex("2");
  [-60, 90, 200].forEach(function (x) { dblBoard(tall, pf1, 2.2, 1.1, x, 6.1, P1Z); dblBoard(scene, pf2, 2.2, 1.1, x, 6.1, P2Z); });
  var dirC = cv(1024, 160), dirT = ctex(dirC), dirC2 = cv(1024, 160), dirT2 = ctex(dirC2);
  dblBoard(tall, dirT, 4.6, .72, 228, 6.1, P1Z - 1.5, 0); dblBoard(tall, dirT2, 4.6, .72, -228, 6.1, P1Z - 1.5, 0);
  function arrowBoard(c, t, text, right) { var x = c.getContext("2d"); x.fillStyle = "#0f5a3a"; x.fillRect(0, 0, 1024, 160); x.fillStyle = "#fff"; x.font = '700 62px "Archivo Narrow", "Arial Narrow", sans-serif'; x.textAlign = "center"; x.fillText((right ? "" : "←  ") + text + (right ? "  →" : ""), 512, 100); t.needsUpdate = true; }
  api.setDir = function (from, to, d) { arrowBoard(dirC, dirT, d ? d.to : "Towards " + to[1], true); arrowBoard(dirC2, dirT2, d ? d.from : "Trains arrive from this end", false); };

  /* foot overbridge */
  (function () { var fx = 62, g = tall, z0 = T3 - 3, z1 = P1[1] + .5, len = z1 - z0, zc = (z0 + z1) / 2;
    at(g, BX(4, .35, len), M.roof, fx, 8.6, zc, true); [-1.9, 1.9].forEach(function (dx) { at(g, BX(.12, 1.1, len), M.sand, fx + dx, 9.3, zc, true); });
    at(g, BX(4.6, .12, len), M.roof, fx, 10.6, zc); for (var z = z0; z <= z1; z += 6) [-1.9, 1.9].forEach(function (dx) { at(g, CY(.06, .06, 1.3), M.pillar, fx + dx, 10, z); });
    [[P1Z + 2.2, 1], [P2Z, -1]].forEach(function (s) { var st = mesh(BX(10, .3, 2.2), M.plat, true); st.position.set(fx - 6, (PH + 8.6) / 2, s[0]); st.rotation.z = Math.atan2(8.6 - PH, 10); g.add(st);
      at(g, CY(.25, .25, 8.6 - PH, 10), M.pillar, fx, PH + (8.6 - PH) / 2, s[0]); });
    [P1Z, P2Z, T3 - 2].forEach(function (z) { at(g, CY(.3, .3, 8.6, 10), M.pillar, fx + 1.6, 4.3, z - 1.4); }); })();

  var heritage = new THREE.Group(); scene.add(heritage);
  /* station building with arches */
  (function () { var c = cv(512, 256), x = c.getContext("2d"); x.fillStyle = "#8c4630"; x.fillRect(0, 0, 512, 256);
    for (var i = 0; i < 2; i++) { var ax = 40 + i * 256; x.fillStyle = "#e2d4b2"; x.beginPath(); x.moveTo(ax - 8, 236); x.lineTo(ax - 8, 120); x.arc(ax + 88, 120, 96, PI, 0); x.lineTo(ax + 184, 236); x.fill();
      var g = x.createLinearGradient(0, 40, 0, 236); g.addColorStop(0, "#ffcf86"); g.addColorStop(1, "#b36a2a"); x.fillStyle = g; x.beginPath(); x.moveTo(ax + 6, 236); x.lineTo(ax + 6, 124); x.arc(ax + 88, 124, 82, PI, 0); x.lineTo(ax + 170, 236); x.fill();
      x.fillStyle = "rgba(40,20,10,.5)"; x.fillRect(ax + 6, 160, 164, 4); }
    x.fillStyle = "#e2d4b2"; x.fillRect(0, 8, 512, 10); x.fillRect(0, 240, 512, 16);
    var t = ctex(c, 18, 1), front = new THREE.MeshStandardMaterial({ map: t, roughness: .8, emissive: new THREE.Color(1, .85, .6), emissiveMap: t, emissiveIntensity: .18 });
    var b = mesh(BX(200, 11, 8), [M.sand, M.sand, M.sand, M.sand, M.sand, front]); b.position.set(-10, 5.5, P1[1] + 4.2); b.receiveShadow = true; heritage.add(b);
    for (var k = -9; k <= 9; k++) at(heritage, BX(1.4, 1.2, 1.4), M.stone, -10 + k * 10.5, 11.6, P1[1] + .6);
    var tw = mesh(BX(12, 22, 9), [M.sand, M.sand, M.sand, M.sand, M.sand, front]); tw.position.set(-10, 11, P1[1] + 5); heritage.add(tw);
    var dome = mesh(new THREE.SphereGeometry(4.2, 24, 12, 0, PI * 2, 0, PI / 2), M.stone); dome.position.set(-10, 22, P1[1] + 5); heritage.add(dome);
    var cc = cv(256, 256), cx = cc.getContext("2d"); cx.fillStyle = "#f4ecd6"; cx.beginPath(); cx.arc(128, 128, 120, 0, 7); cx.fill(); cx.strokeStyle = "#222"; cx.lineWidth = 8; cx.stroke();
    for (var h = 0; h < 12; h++) { var a = h / 12 * PI * 2; cx.fillRect(128 + Math.sin(a) * 100 - 3, 128 - Math.cos(a) * 100 - 3, 6, 6); }
    cx.lineWidth = 9; cx.beginPath(); cx.moveTo(128, 128); cx.lineTo(128 + Math.sin(-.9) * 60, 128 - Math.cos(-.9) * 60); cx.stroke(); cx.lineWidth = 6; cx.beginPath(); cx.moveTo(128, 128); cx.lineTo(128 + Math.sin(1.2) * 92, 128 - Math.cos(1.2) * 92); cx.stroke();
    var clk = mesh(new THREE.CircleGeometry(2.4, 40), glow(0xfff2d6, 1.3, { map: ctex(cc) })); clk.position.set(-10, 17.5, P1[1] + .48); clk.rotation.y = PI; heritage.add(clk); })();

  /* stalls, benches */
  function stall(x, z, label, colr) { var g = new THREE.Group(); g.position.set(x, PH, z); tall.add(g);
    at(g, BX(4, 2.4, 2.2), M.stall.clone(), 0, 1.2, 0, true).material.color.copy(col(colr));
    var c = cv(512, 96), cx = c.getContext("2d"); cx.fillStyle = "#1d1a17"; cx.fillRect(0, 0, 512, 96); cx.fillStyle = "#F2B705"; cx.textAlign = "center"; cx.font = '700 58px Mukta, "Archivo Narrow", sans-serif'; cx.fillText(label, 256, 70);
    var s = mesh(new THREE.PlaneGeometry(3.8, .7), glow(0xffffff, 1.2, { map: ctex(c) })); s.position.set(0, 2.75, -1.12); s.rotation.y = PI; g.add(s);
    var w = mesh(new THREE.PlaneGeometry(3.4, 1), glow(0xffd08a, 1.6)); w.position.set(0, 1.35, -1.11); w.rotation.y = PI; g.add(w); }
  stall(-34, 8.4, "चाय · TEA · SNACKS", 0x2f6b4f); stall(140, 8.4, "BOOKS · पत्रिकाएँ", 0x6b2f2f); stall(-150, P2Z, "पेय जल · DRINKING WATER", 0x2f4f6b);
  (function () { var pos = []; for (var x = -230; x < 230; x += 17) { pos.push([x, P1[1] - 1.1, 0]); pos.push([x + 8, P2Z, PI / 2]); }
    var seat = new THREE.InstancedMesh(BX(1.8, .06, .45), M.bench, pos.length), back = new THREE.InstancedMesh(BX(1.8, .45, .05), M.bench, pos.length);
    pos.forEach(function (p, i) { qq.setFromAxisAngle(v1.set(0, 1, 0), p[2]); m4.compose(new V(p[0], PH + .45, p[1]), qq, new V(1, 1, 1)); seat.setMatrixAt(i, m4); v2.set(0, .25, .22).applyQuaternion(qq); m4.compose(new V(p[0] + v2.x, PH + .7, p[1] + v2.z), qq, new V(1, 1, 1)); back.setMatrixAt(i, m4); });
    tall.add(seat); tall.add(back); })();

  /* people */
  (function () { var r = seed("crowd"), CL = [0xc0392b, 0xe0a526, 0x2e6da4, 0xf2efe6, 0x7d3c98, 0x16a085, 0xd35400, 0x34495e, 0xe67ea1, 0x8e6b3c, 0xb03a2e],
      spots = [], i;
    for (i = 0; i < 120; i++) { var p1 = r() < .62, x = -235 + r() * 470, z = p1 ? P1[0] + 1.3 + r() * 5.5 : P2[0] + 1.2 + r() * 5.6; if (Math.abs(x - 62) < 6) continue; spots.push([x, z, p1]); }
    var n = spots.length, body = new THREE.InstancedMesh(CY(.17, .23, 1, 10), M.people, n), head = new THREE.InstancedMesh(new THREE.SphereGeometry(.12, 10, 8), M.skin, n), bags = new THREE.InstancedMesh(BX(.45, .6, .25), M.bag, n);
    var nb = 0, c = new THREE.Color();
    spots.forEach(function (s, k) { var h = 1.35 + r() * .35, cool = r() < .06; m4.compose(new V(s[0], PH + h * .45, s[1]), qq.identity(), new V(1, h * .9, 1)); body.setMatrixAt(k, m4);
      body.setColorAt(k, c.copy(col(cool ? 0xc0281c : CL[Math.floor(r() * CL.length)])));
      m4.makeTranslation(s[0], PH + h * .9 + .1, s[1]); head.setMatrixAt(k, m4);
      if (r() < .4 || cool) { m4.makeTranslation(s[0] + (cool ? 0 : .35), cool ? PH + h + .45 : PH + .3, s[1] + (cool ? 0 : .1)); bags.setMatrixAt(nb, m4); bags.setColorAt(nb, c.copy(col([0x2d3e50, 0x7a1f1f, 0x4a4a4a, 0x1f5a7a][Math.floor(r() * 4)]))); nb++; } });
    bags.count = nb; [body, head, bags].forEach(function (im) { im.castShadow = true; tall.add(im); }); })();

  /* starter signal */
  var sig = new THREE.Group(); sig.position.set(262, 0, -2.65); scene.add(sig);
  at(sig, CY(.1, .12, 5.2), M.mast, 0, 2.6, 0); at(sig, BX(.5, 1.5, .4), M.rubber, 0, 5.6, 0);
  var sigR = at(sig, new THREE.SphereGeometry(.12, 10, 8), M.sigR, -.22, 6.05, 0), sigY = at(sig, new THREE.SphereGeometry(.12, 10, 8), M.sigOff, -.22, 5.6, 0), sigG = at(sig, new THREE.SphereGeometry(.12, 10, 8), M.sigOff, -.22, 5.15, 0);
  function signal(green) { sigR.material = green ? M.sigOff : M.sigR; sigG.material = green ? M.sigG : M.sigOff; }

  var cityG = new THREE.Group(), keralaG = new THREE.Group(), cbeG = new THREE.Group(); cbeG.visible = false; scene.add(cbeG); scene.add(cityG); keralaG.visible = false; scene.add(keralaG);
  /* Kozhikode: Kerala-style station building, tile roofs, coconut palms, the demolished clock tower */
  function KERALA() {
    var g = keralaG, zb = P1[1] + 5.2;
    var tile = (function () { var c = cv(256, 256), x = c.getContext("2d"); x.fillStyle = "#7a2c18"; x.fillRect(0, 0, 256, 256);
      for (var r = 0; r < 8; r++) for (var k = 0; k < 8; k++) { var gx = k * 32 + (r % 2) * 16, gy = r * 32, gr = x.createLinearGradient(0, gy, 0, gy + 32);
        gr.addColorStop(0, "#b4532e"); gr.addColorStop(.7, "#93401f"); gr.addColorStop(1, "#4a1a0c"); x.fillStyle = gr; x.beginPath(); x.moveTo(gx + 1, gy); x.lineTo(gx + 31, gy); x.quadraticCurveTo(gx + 31, gy + 30, gx + 16, gy + 31); x.quadraticCurveTo(gx + 1, gy + 30, gx + 1, gy); x.fill(); }
      return ctex(c, 40, 3); })();
    var tileM = new THREE.MeshStandardMaterial({ map: tile, roughness: .85 });
    var wallT = (function () { var c = cv(512, 256), x = c.getContext("2d"); x.fillStyle = "#e8dcbf"; x.fillRect(0, 0, 512, 256);
      x.fillStyle = "#c9b994"; x.fillRect(0, 118, 512, 10); x.fillRect(0, 240, 512, 16);
      for (var i = 0; i < 4; i++) { var wx = 20 + i * 128;
        x.fillStyle = "#5b3a22"; x.fillRect(wx, 26, 88, 74); var gr = x.createLinearGradient(0, 30, 0, 96); gr.addColorStop(0, "#ffd99a"); gr.addColorStop(1, "#c98a3e"); x.fillStyle = gr; x.fillRect(wx + 6, 32, 76, 62);
        x.fillStyle = "#5b3a22"; x.fillRect(wx + 42, 32, 4, 62); for (var b = 0; b < 6; b++) x.fillRect(wx + 6 + b * 14, 32, 2, 62);
        x.fillStyle = "#f4efe2"; x.fillRect(wx - 14, 128, 18, 112);
        var g2 = x.createLinearGradient(0, 140, 0, 240); g2.addColorStop(0, "#ffcf86"); g2.addColorStop(1, "#a9662c"); x.fillStyle = g2; x.beginPath(); x.moveTo(wx + 14, 240); x.lineTo(wx + 14, 170); x.arc(wx + 50, 170, 36, PI, 0); x.lineTo(wx + 86, 240); x.fill(); }
      return ctex(c, 24, 1); })();
    var wallF = new THREE.MeshStandardMaterial({ map: wallT, roughness: .8, emissive: new THREE.Color(1, .85, .6), emissiveMap: wallT, emissiveIntensity: .16 }), wallP = std(0xe8dcbf, .85);
    var len = 190, H = 8.4, D = 9;
    var b = mesh(BX(len, H, D), [wallP, wallP, wallP, wallP, wallP, wallF]); b.position.set(-10, H / 2, zb); b.receiveShadow = true; g.add(b);
    function hip(l, d, h, over) { var s = new THREE.Shape(); s.moveTo(-d / 2 - over, 0); s.lineTo(d / 2 + over, 0); s.lineTo(.6, h); s.lineTo(-.6, h); s.lineTo(-d / 2 - over, 0);
      var ge = new THREE.ExtrudeGeometry(s, { depth: l, bevelEnabled: false }); ge.rotateY(PI / 2); ge.translate(-l / 2, 0, 0); return ge; }
    at(g, hip(len + 3, D, 3.6, 1.6), tileM, -10, H, zb, true);
    var lean = mesh(BX(len, .18, 4.2), tileM, true); lean.position.set(-10, 4.6, zb - D / 2 - 1.9); lean.rotation.x = -.32; g.add(lean);
    for (var x = -100; x <= 80; x += 6) at(g, CY(.16, .18, 4.3, 8), std(0xf4efe2, .7), x, 2.15, zb - D / 2 - 3.7);
    /* central porch gable with the name in three scripts */
    var pg = new THREE.Group(); pg.position.set(-10, 0, zb - D / 2 - .1); g.add(pg);
    at(pg, BX(22, 11.5, 3), wallP, 0, 5.75, 0, true);
    var gs = new THREE.Shape(); gs.moveTo(-12.5, 0); gs.lineTo(12.5, 0); gs.lineTo(0, 5); gs.lineTo(-12.5, 0);
    var gr = new THREE.ExtrudeGeometry(gs, { depth: 5, bevelEnabled: false }); gr.translate(0, 0, -2.5); at(pg, gr, tileM, 0, 11.5, 0, true);
    var nc = cv(1024, 300), nx = nc.getContext("2d"); nx.fillStyle = "#f4efe2"; nx.fillRect(0, 0, 1024, 300); nx.fillStyle = "#1f2a44"; nx.textAlign = "center";
    nx.font = '700 84px "Noto Sans Malayalam", "Manjari", sans-serif'; nx.fillText("കോഴിക്കോട്", 512, 100);
    nx.font = '600 62px Mukta, "Noto Sans Devanagari", sans-serif'; nx.fillText("कोझिकोड", 512, 180); nx.font = '700 74px "Archivo Narrow", "Arial Narrow", sans-serif'; nx.fillText("KOZHIKODE", 512, 270);
    var nb = at(pg, new THREE.PlaneGeometry(9, 2.64), glow(0xffffff, .62, { map: ctex(nc) }), 0, 8.4, -1.56); nb.rotation.y = PI;
    /* clock tower site: the tower collapsed in July 2026; show the stump, scaffold net and a hoarding */
    var tw = new THREE.Group(); tw.position.set(98, 0, zb + 3.5); g.add(tw);
    at(tw, BX(8, 6.5, 8), std(0xd9cba8, .9), 0, 3.25, 0, true);
    var rub = seed("rubble"); for (var i = 0; i < 26; i++) { var rb = at(tw, BX(.6 + rub() * 1.4, .4 + rub() * .8, .6 + rub() * 1.2), std(0xb8a88a, .95), (rub() - .5) * 12, 6.6 + rub() * .6, (rub() - .5) * 8); rb.rotation.set(rub(), rub() * 3, rub()); }
    var net = std(0x1f6b3a, .9, 0, { transparent: true, opacity: .55, side: THREE.DoubleSide, depthWrite: false });
    at(tw, BX(9.4, 9, 9.4), net, 0, 4.5, 0);
    for (var sx = -1; sx <= 1; sx += 2) for (var sz = -1; sz <= 1; sz += 2) at(tw, CY(.07, .07, 9.4, 6), M.steel, sx * 4.8, 4.7, sz * 4.8);
    var hc = cv(1024, 256), hx = hc.getContext("2d"); hx.fillStyle = "#123a7a"; hx.fillRect(0, 0, 1024, 256); hx.fillStyle = "#F2B705"; hx.fillRect(0, 210, 1024, 46); hx.fillStyle = "#fff"; hx.textAlign = "center";
    hx.font = '700 70px "Archivo Narrow", sans-serif'; hx.fillText("STATION REDEVELOPMENT WORK", 512, 95); hx.font = '600 46px "Noto Sans Malayalam", Mukta, sans-serif'; hx.fillText("നിർമാണ പ്രവർത്തനം നടക്കുന്നു · Inconvenience regretted", 512, 170);
    var ho = at(tw, new THREE.PlaneGeometry(12, 3), new THREE.MeshStandardMaterial({ map: ctex(hc), roughness: .6 }), 0, 1.8, -5.6); ho.rotation.y = PI;
    /* coconut palms */
    var pr = seed("palms"), spots = [];
    for (var k = 0; k < 70; k++) spots.push([-240 + pr() * 480, zb + 8 + pr() * 30]);
    for (k = 0; k < 70; k++) spots.push([-260 + pr() * 520, T3 - 9 - pr() * 40]);
    for (k = 0; k < 60; k++) { var a = pr() * PI * 2, d = 120 + pr() * 200; spots.push([Math.cos(a) * d * 1.5, Math.sin(a) * d]); }
    var n = spots.length, trunk = new THREE.InstancedMesh(CY(.16, .26, 1, 7).translate(0, .5, 0), std(0x6b5a46, .95), n),
      lg = (function () { var sh = new THREE.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(.75, 1.4, .08, 4.6); sh.lineTo(-.08, 4.6); sh.quadraticCurveTo(-.75, 1.4, 0, 0);
        var ge = new THREE.ShapeGeometry(sh, 6); ge.rotateX(PI / 2); var pa = ge.attributes.position; for (var q = 0; q < pa.count; q++) { var zz = pa.getZ(q); pa.setY(q, -zz * zz * .05 + Math.abs(pa.getX(q)) * .25); } ge.computeVertexNormals(); return ge; })(),
      leaf = new THREE.InstancedMesh(lg, std(0x3d6b26, .75, 0, { side: THREE.DoubleSide }), n * 14), e = new THREE.Euler(), li = 0;
    spots.forEach(function (sp, i) { var h = 9 + pr() * 9, lx = (pr() - .5) * .3, lz = (pr() - .5) * .3;
      e.set(lx, 0, lz); qq.setFromEuler(e); m4.compose(new V(sp[0], 0, sp[1]), qq, new V(1, h, 1)); trunk.setMatrixAt(i, m4);
      var top = new V(0, h, 0).applyQuaternion(qq).add(new V(sp[0], 0, sp[1]));
      for (var f = 0; f < 14; f++) { e.set(f % 3 === 0 ? -.25 + pr() * .3 : .15 + pr() * .45, f / 14 * PI * 2 + pr() * .3, (pr() - .5) * .4, "YXZ"); qq.setFromEuler(e); m4.compose(top, qq, new V(1, 1, .8 + pr() * .5)); leaf.setMatrixAt(li++, m4); } });
    trunk.castShadow = leaf.castShadow = true; g.add(trunk); g.add(leaf);
  }
  /* Coimbatore Jn: whitewashed colonial block with brick-red arches, terrace parapet, shade trees, the Western Ghats behind */
  function COIMBATORE() {
    var g = cbeG, zb = P1[1] + 5.2, len = 200, H = 10, D = 9;
    var wt = (function () { var c = cv(512, 256), x = c.getContext("2d"); x.fillStyle = "#efe8d8"; x.fillRect(0, 0, 512, 256);
      x.fillStyle = "#9b3b2a"; x.fillRect(0, 0, 512, 12); x.fillRect(0, 124, 512, 8); x.fillRect(0, 244, 512, 12);
      for (var i = 0; i < 4; i++) { var ax = 16 + i * 128;
        x.fillStyle = "#9b3b2a"; x.beginPath(); x.moveTo(ax + 8, 120); x.lineTo(ax + 8, 62); x.arc(ax + 56, 62, 48, PI, 0); x.lineTo(ax + 104, 120); x.fill();
        var gr = x.createLinearGradient(0, 30, 0, 118); gr.addColorStop(0, "#ffe0a8"); gr.addColorStop(1, "#c98a3e"); x.fillStyle = gr; x.beginPath(); x.moveTo(ax + 18, 118); x.lineTo(ax + 18, 64); x.arc(ax + 56, 64, 38, PI, 0); x.lineTo(ax + 94, 118); x.fill();
        x.fillStyle = "#3a2a1c"; x.fillRect(ax + 54, 30, 4, 88); x.fillRect(ax + 18, 80, 76, 3);
        x.fillStyle = "#9b3b2a"; x.beginPath(); x.moveTo(ax + 4, 244); x.lineTo(ax + 4, 186); x.arc(ax + 56, 186, 52, PI, 0); x.lineTo(ax + 108, 244); x.fill();
        var g2 = x.createLinearGradient(0, 140, 0, 244); g2.addColorStop(0, "#ffd590"); g2.addColorStop(1, "#a9662c"); x.fillStyle = g2; x.beginPath(); x.moveTo(ax + 14, 244); x.lineTo(ax + 14, 188); x.arc(ax + 56, 188, 42, PI, 0); x.lineTo(ax + 98, 244); x.fill(); }
      return ctex(c, 24, 1); })();
    var face = new THREE.MeshStandardMaterial({ map: wt, roughness: .8, emissive: new THREE.Color(1, .85, .6), emissiveMap: wt, emissiveIntensity: .16 }), wall = std(0xefe8d8, .85), brick = std(0x9b3b2a, .8);
    var b = mesh(BX(len, H, D), [wall, wall, wall, wall, wall, face]); b.position.set(-10, H / 2, zb); b.receiveShadow = true; g.add(b);
    at(g, BX(len + .6, .5, D + .6), brick, -10, H + .25, zb);
    for (var x = -10 - len / 2; x <= -10 + len / 2; x += 1.6) at(g, BX(.7, .9, .5), wall, x, H + .95, zb - D / 2);
    var cp = new THREE.Group(); cp.position.set(-10, 0, zb - D / 2 - 1.4); g.add(cp);
    at(cp, BX(26, 15, 3), wall, 0, 7.5, 0, true); at(cp, BX(27, .6, 3.6), brick, 0, 15.2, 0);
    var ps = new THREE.Shape(); ps.moveTo(-13.5, 0); ps.lineTo(13.5, 0); ps.lineTo(0, 3.2); ps.lineTo(-13.5, 0);
    var pg = new THREE.ExtrudeGeometry(ps, { depth: 3.2, bevelEnabled: false }); pg.translate(0, 0, -1.6); at(cp, pg, brick, 0, 15.5, 0, true);
    [-12, -4, 4, 12].forEach(function (px) { at(cp, CY(.5, .55, 7, 12), wall, px, 3.5, -3.2, true); });
    at(cp, BX(26, .5, 4), brick, 0, 7.2, -2.4);
    var nc = cv(1024, 300), nx = nc.getContext("2d"); nx.fillStyle = "#f6f1e6"; nx.fillRect(0, 0, 1024, 300); nx.fillStyle = "#7a2416"; nx.textAlign = "center";
    nx.font = '700 64px "Noto Sans Tamil", "Tamil Sangam MN", sans-serif'; nx.fillText("கோயம்புத்தூர் சந்திப்பு", 512, 92);
    nx.font = '600 58px Mukta, "Noto Sans Devanagari", sans-serif'; nx.fillText("कोयंबटूर जंक्शन", 512, 175); nx.font = '700 72px "Archivo Narrow", "Arial Narrow", sans-serif'; nx.fillText("COIMBATORE JUNCTION", 512, 268);
    var nb = at(cp, new THREE.PlaneGeometry(11, 3.2), glow(0xffffff, .62, { map: ctex(nc) }), 0, 11.6, -1.56); nb.rotation.y = PI;
    /* shade trees (neem / rain trees) */
    var tr = seed("cbetrees"), spots = [], k;
    for (k = 0; k < 60; k++) spots.push([-240 + tr() * 480, zb + 9 + tr() * 30]);
    for (k = 0; k < 50; k++) spots.push([-260 + tr() * 520, T3 - 10 - tr() * 40]);
    var n = spots.length, trunk = new THREE.InstancedMesh(CY(.25, .4, 1, 7).translate(0, .5, 0), std(0x4a3b2c, .95), n),
      crown = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), std(0x2f4d24, .9), n * 3), ci = 0, cc = new THREE.Color();
    spots.forEach(function (sp, i) { var h = 4 + tr() * 4; m4.compose(new V(sp[0], 0, sp[1]), qq.identity(), new V(1, h, 1)); trunk.setMatrixAt(i, m4);
      for (var j = 0; j < 3; j++) { var r = 2.6 + tr() * 2.4; m4.compose(new V(sp[0] + (tr() - .5) * 4, h + r * .5 + tr(), sp[1] + (tr() - .5) * 4), qq.identity(), new V(r * 1.2, r * .75, r * 1.2)); crown.setMatrixAt(ci, m4); crown.setColorAt(ci++, cc.copy(col([0x2f4d24, 0x3a5a2a, 0x28431f][j]))); } });
    trunk.castShadow = crown.castShadow = true; g.add(trunk); g.add(crown);
    /* Western Ghats: layered hills on the horizon */
    var hr = seed("ghats"), hillM = [std(0x1c2433, 1), std(0x151b27, 1), std(0x10141d, 1)];
    for (var layer = 0; layer < 3; layer++) for (k = 0; k < 14; k++) { var w = 120 + hr() * 160, hh = 40 + hr() * 70 - layer * 10;
      var hm = mesh(new THREE.ConeGeometry(1, 1, 7), hillM[layer]); hm.scale.set(w, hh, w * .5); hm.position.set(-700 + k * 110 + hr() * 60, hh / 2 - 2, 520 + layer * 90 + hr() * 40); g.add(hm); }
  }
  COIMBATORE();
  /* landmark termini: Chennai Central (brick-red Gothic, clock tower), Mumbai CSMT (Victorian Gothic stone, great dome), Howrah (red brick, eight towers) */
  var LM = {};
  function lmTex(wall, trim, pointed) { var c = cv(512, 256), x = c.getContext("2d"); x.fillStyle = wall; x.fillRect(0, 0, 512, 256); x.fillStyle = trim; x.fillRect(0, 0, 512, 10); x.fillRect(0, 122, 512, 8); x.fillRect(0, 246, 512, 10);
    for (var i = 0; i < 4; i++) for (var row = 0; row < 2; row++) { var ax = 14 + i * 128, y1 = row ? 242 : 118, y0 = row ? 150 : 40, w = 100;
      x.fillStyle = trim; x.beginPath(); x.moveTo(ax, y1); x.lineTo(ax, y0 + 20);
      if (pointed) { x.quadraticCurveTo(ax, y0 - 6, ax + w / 2, y0 - 18); x.quadraticCurveTo(ax + w, y0 - 6, ax + w, y0 + 20); } else x.arc(ax + w / 2, y0 + 20, w / 2, PI, 0);
      x.lineTo(ax + w, y1); x.fill();
      var gr = x.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, "#ffe2ad"); gr.addColorStop(1, "#b0702e"); x.fillStyle = gr; x.beginPath(); x.moveTo(ax + 9, y1); x.lineTo(ax + 9, y0 + 22);
      if (pointed) { x.quadraticCurveTo(ax + 9, y0 + 2, ax + w / 2, y0 - 8); x.quadraticCurveTo(ax + w - 9, y0 + 2, ax + w - 9, y0 + 22); } else x.arc(ax + w / 2, y0 + 22, w / 2 - 9, PI, 0);
      x.lineTo(ax + w - 9, y1); x.fill(); x.fillStyle = "rgba(50,30,15,.6)"; x.fillRect(ax + w / 2 - 2, y0, 4, y1 - y0); }
    return ctex(c, 22, 1); }
  function gridTex(wall, win) { var c = cv(512, 256), x = c.getContext("2d"); x.fillStyle = wall; x.fillRect(0, 0, 512, 256);
    for (var row = 0; row < 3; row++) for (var i = 0; i < 16; i++) { var gr = x.createLinearGradient(0, 0, 0, 60); x.fillStyle = row === 2 ? "#ffd9a0" : win; x.fillRect(6 + i * 32, 20 + row * 78, 22, 50); }
    x.fillStyle = "rgba(0,0,0,.18)"; for (var k = 0; k < 16; k++) x.fillRect(k * 32, 0, 3, 256); return ctex(c, 22, 1); }
  function clockFace(r) { var cc = cv(256, 256), cx = cc.getContext("2d"); cx.fillStyle = "#f4ecd6"; cx.beginPath(); cx.arc(128, 128, 120, 0, 7); cx.fill(); cx.strokeStyle = "#222"; cx.lineWidth = 8; cx.stroke();
    for (var h = 0; h < 12; h++) { var a = h / 12 * PI * 2; cx.fillRect(128 + Math.sin(a) * 100 - 3, 128 - Math.cos(a) * 100 - 3, 6, 6); }
    cx.lineWidth = 9; cx.beginPath(); cx.moveTo(128, 128); cx.lineTo(90, 85); cx.stroke(); cx.lineWidth = 6; cx.beginPath(); cx.moveTo(128, 128); cx.lineTo(205, 100); cx.stroke();
    return mesh(new THREE.CircleGeometry(r, 40), glow(0xfff2d6, 1.2, { map: ctex(cc) })); }
  function landmark(code) {
    if (LM[code]) return LM[code];
    var g = new THREE.Group(); scene.add(g); LM[code] = g; var zb = P1[1] + 5.2, fz = zb - 4.6;
    var spec = { MAS: ["#a3402c", "#f1ece0", true, 0xa3402c, 0xf1ece0], CSMT: ["#d6c39a", "#7d5236", true, 0xd6c39a, 0x7d5236], HWH: ["#a84a35", "#efe4cc", false, 0xa84a35, 0xefe4cc], BSB: ["#c99a6b", "#f0e1c4", true, 0xc99a6b, 0xf0e1c4], SBC: ["#bdb8ae", "#3a3d42", "grid", 0xbdb8ae, 0x8d8a82], TVC: ["#efe2c0", "#9a4a2a", false, 0xefe2c0, 0x8c3b22], PUNE: ["#d9d0bd", "#7c6247", true, 0xd9d0bd, 0x7c6247] }[code];
    var t = spec[2] === "grid" ? gridTex(spec[0], spec[1]) : lmTex(spec[0], spec[1], spec[2]), face = new THREE.MeshStandardMaterial({ map: t, roughness: .8, emissive: new THREE.Color(1, .85, .6), emissiveMap: t, emissiveIntensity: .17 }), wm = std(spec[3], .85), tm = std(spec[4], .7);
    function block(x, w, h, d, z) { var b = mesh(BX(w, h, d), [wm, wm, wm, wm, wm, face]); b.position.set(x, h / 2, z == null ? zb : z); b.receiveShadow = true; g.add(b); at(g, BX(w + .4, .5, d + .4), tm, x, h + .25, z == null ? zb : z); return b; }
    function spire(x, y, z, r, h, m) { at(g, new THREE.ConeGeometry(r, h, 4), m || tm, x, y + h / 2, z).rotation.y = PI / 4; }
    function prism(x, y, z, w, h, d, m) { var sh = new THREE.Shape(); sh.moveTo(-d / 2, 0); sh.lineTo(d / 2, 0); sh.lineTo(0, h); sh.lineTo(-d / 2, 0); var gg = new THREE.ExtrudeGeometry(sh, { depth: w, bevelEnabled: false }); gg.translate(0, 0, -w / 2); var pm = at(g, gg, m, x, y, z, true); pm.rotation.y = PI / 2; return pm; }
    if (code === "BSB") {
      block(-10, 190, 11, 9);
      var shik = function (x, base, R, h) { var pts = []; for (var i = 0; i <= 12; i++) { var u = i / 12; pts.push(new THREE.Vector2(Math.max(.25, R * (1 - Math.pow(u, 1.7)) * (1 + .06 * Math.sin(u * 30))), u * h)); }
        var sk = at(g, new THREE.LatheGeometry(pts, 8), tm, x, base, zb - 1, true); sk.rotation.y = PI / 8;
        at(g, new THREE.SphereGeometry(R * .16, 12, 8), std(0xd4a640, .35, .6), x, base + h + R * .1, zb - 1); at(g, new THREE.ConeGeometry(R * .06, R * .4, 8), std(0xd4a640, .35, .6), x, base + h + R * .4, zb - 1); };
      at(g, BX(16, 17, 12), wm, -10, 8.5, zb - 1, true); at(g, BX(16.6, .7, 12.6), tm, -10, 17.2, zb - 1); shik(-10, 17.5, 6.4, 15);
      [-34, 14].forEach(function (x) { at(g, BX(11, 14, 10), wm, x, 7, zb - .5, true); at(g, BX(11.6, .6, 10.6), tm, x, 14.2, zb - .5); shik(x, 14.5, 4.4, 10); });
      for (var cx = -92; cx <= 76; cx += 14) { if (Math.abs(cx + 10) < 30) continue; [-1.4, 1.4].forEach(function (dx) { [-1.4, 1.4].forEach(function (dz) { at(g, BX(.3, 2, .3), tm, cx + dx, 12, zb - 3 + dz); }); });
        at(g, new THREE.SphereGeometry(2, 12, 6, 0, PI * 2, 0, PI / 2), tm, cx, 13, zb - 3); }
    } else if (code === "SBC") {
      block(-10, 200, 9, 9);
      at(g, BX(52, 19, 12), wm, -10, 9.5, zb - .5, true); for (var fx = -34; fx <= 14; fx += 2.4) at(g, BX(.35, 17, 1.6), std(0xd8d4cb, .9), fx, 9.5, zb - 7.2, true);
      at(g, BX(60, .7, 9), std(0xcfcac0, .85), -10, 6, zb - 10, true); [-36, -22, 2, 16].forEach(function (x) { at(g, CY(.35, .35, 6, 10), std(0xcfcac0, .85), x, 3, zb - 13.6, true); });
      at(g, BX(54, 1.2, 13), std(0x8d8a82, .8), -10, 19.6, zb - .5);
    } else if (code === "TVC") {
      block(-10, 190, 10, 9);
      var tile = std(0x6a2a17, .8);
      at(g, BX(40, 16, 13), wm, -10, 8, zb - 1, true); at(g, BX(40.6, .6, 13.6), tm, -10, 16, zb - 1); prism(-10, 16.3, zb - 1, 44, 9, 16, tile);
      [-60, 40].forEach(function (x) { at(g, BX(18, 13, 11), wm, x, 6.5, zb - .5, true); prism(x, 13, zb - .5, 21, 6, 14, tile); });
      var ver = at(g, BX(180, .45, 4.2), tile, -10, 9.6, zb - 6.4, true); ver.rotation.x = -.32;
      for (var vx = -96; vx <= 76; vx += 6) { if (Math.abs(vx + 10) < 22) continue; at(g, CY(.32, .38, 8, 10), tm, vx, 4, zb - 7.6, true); }
    } else if (code === "PUNE") {
      block(-10, 190, 10, 9);
      at(g, BX(26, 17, 12), wm, -10, 8.5, zb - 1, true); at(g, BX(26.6, .6, 12.6), tm, -10, 17.2, zb - 1); prism(-10, 17.5, zb - 1, 28, 6, 13, std(0x6d6a66, .8));
      var arch = new THREE.Shape(); arch.moveTo(-3, 0); arch.lineTo(-3, 6); arch.quadraticCurveTo(-3, 10, 0, 11.5); arch.quadraticCurveTo(3, 10, 3, 6); arch.lineTo(3, 0); arch.lineTo(-3, 0);
      at(g, new THREE.ShapeGeometry(arch), glow(0xffd39a, .55), -10, .2, zb - 7.06).rotation.y = PI;
      at(g, BX(7, 20, 7), wm, -10, 10, zb + 2, true); spire(-10, 20, zb + 2, 4.6, 6, std(0x6d6a66, .8)); var ckp = clockFace(1.8); ckp.position.set(-10, 15, zb - 1.55); ckp.rotation.y = PI; g.add(ckp);
      [-46, 26].forEach(function (x) { at(g, BX(9, 14, 10), wm, x, 7, zb - .5, true); prism(x, 14, zb - .5, 10, 3.5, 11, std(0x6d6a66, .8)); });
    } else if (code === "MAS") {
      (function () { var n = 170, rr = seed("crowd"), body = new THREE.InstancedMesh(new THREE.CylinderGeometry(.2, .24, 1.15, 8), new THREE.MeshStandardMaterial({ roughness: .8 }), n), head = new THREE.InstancedMesh(new THREE.SphereGeometry(.12, 10, 8), std(0x6b4a33, .7), n), m4 = new THREE.Matrix4(), cc = new THREE.Color();
        var pal = [0xc0392b, 0x2e86c1, 0xf4d03f, 0xffffff, 0x1abc9c, 0x8e44ad, 0xe67e22, 0x34495e, 0xd35400, 0xecf0f1];
        for (var i = 0; i < n; i++) { var x = (rr() - .5) * 170, z = P1[0] + 1.6 + rr() * (P1[1] - P1[0] - 2.4), h = .88 + rr() * .2; m4.makeScale(1, h, 1).setPosition(x, PH + .58 * h, z); body.setMatrixAt(i, m4); cc.setHex(i % 9 === 0 ? 0xb3261e : pal[Math.floor(rr() * pal.length)]); body.setColorAt(i, cc);
          m4.makeTranslation(x, PH + 1.15 * h + .14, z); head.setMatrixAt(i, m4); }
        body.castShadow = true; g.add(body); g.add(head);
        var tr2 = new THREE.InstancedMesh(BX(.7, .5, .45), std(0x2b2b2b, .6), 24); for (var j = 0; j < 24; j++) { m4.makeTranslation((rr() - .5) * 160, PH + .25, P1[0] + 2 + rr() * 5); tr2.setMatrixAt(j, m4); } g.add(tr2); })();
      block(-10, 200, 13, 9);
      at(g, BX(11, 34, 11), wm, -10, 17, zb - 1, true); at(g, BX(11.6, .6, 11.6), tm, -10, 26, zb - 1); at(g, BX(11.6, .6, 11.6), tm, -10, 34.2, zb - 1);
      spire(-10, 34.5, zb - 1, 7, 9, std(0x6e2b1e, .7)); [-1, 1].forEach(function (a) { [-1, 1].forEach(function (b) { at(g, CY(.7, .7, 6, 8), tm, -10 + a * 5.2, 36, zb - 1 + b * 5.2); spire(-10 + a * 5.2, 39, zb - 1 + b * 5.2, .9, 2.6); }); });
      var ck = clockFace(3.2); ck.position.set(-10, 30, zb - 6.6); ck.rotation.y = PI; g.add(ck);
      [-80, 60].forEach(function (x) { at(g, BX(8, 20, 9.5), wm, x, 10, zb, true); spire(x, 20, zb, 5.2, 6, std(0x6e2b1e, .7)); });
    } else if (code === "CSMT") {
      block(-10, 200, 14, 9);
      at(g, BX(26, 22, 14), wm, -10, 11, zb - 1, true);
      var drum = at(g, CY(7, 7, 6, 16), tm, -10, 25, zb - 1, true);
      var dome = mesh(new THREE.SphereGeometry(7, 16, 12, 0, PI * 2, 0, PI / 2), std(0x7a8a72, .6, .3)); dome.scale.y = 1.7; dome.position.set(-10, 28, zb - 1); dome.castShadow = true; g.add(dome);
      at(g, CY(.25, .4, 6, 8), std(0xc9b27a, .5, .5), -10, 42, zb - 1);
      for (var r8 = 0; r8 < 8; r8++) { var a8 = r8 / 8 * PI * 2; at(g, CY(.5, .5, 7, 8), tm, -10 + Math.cos(a8) * 7, 25, zb - 1 + Math.sin(a8) * 7); }
      [-1, 1].forEach(function (k) { at(g, BX(7, 26, 7), wm, -10 + k * 16, 13, zb - 2, true); spire(-10 + k * 16, 26, zb - 2, 4.6, 7, std(0x7a8a72, .6, .3)); });
      var gab = new THREE.Shape(); gab.moveTo(-9, 0); gab.lineTo(9, 0); gab.lineTo(0, 6); gab.lineTo(-9, 0); var gg = new THREE.ExtrudeGeometry(gab, { depth: 1, bevelEnabled: false }); at(g, gg, tm, -10, 22, zb - 8.6);
      var ck2 = clockFace(2.2); ck2.position.set(-10, 17.5, zb - 8.1); ck2.rotation.y = PI; g.add(ck2);
      [-75, 55].forEach(function (x) { at(g, BX(6, 19, 6), wm, x, 9.5, zb - 2, true); spire(x, 19, zb - 2, 4, 6, std(0x7a8a72, .6, .3)); });
    } else {
      block(-10, 210, 12, 9);
      [-100, -72, -44, -20, 0, 24, 52, 80].forEach(function (x, i) { var big = i === 3 || i === 4, h = big ? 26 : 20; at(g, BX(9, h, 10), wm, x, h / 2, zb - .5, true); at(g, BX(9.6, .6, 10.6), tm, x, h, zb - .5);
        for (var m = -4; m <= 4; m += 2) [-5.1, 5.1].forEach(function (mz) { at(g, BX(.9, 1.1, .5), wm, x + m, h + .8, zb - .5 + mz); });
        if (big) { var ck3 = clockFace(2.6); ck3.position.set(x, h - 5, zb - 6.05); ck3.rotation.y = PI; g.add(ck3); } });
    }
    return g;
  }
  api.setStation = function (st) { var c = st && st[0]; keralaG.visible = c === "CLT"; cbeG.visible = c === "CBE";
    var lm = ["MAS", "CSMT", "HWH", "BSB", "SBC", "TVC", "PUNE"].indexOf(c) >= 0; for (var k in LM) LM[k].visible = false; if (lm) landmark(c).visible = true;
    heritage.visible = !keralaG.visible && !cbeG.visible && !lm; cityG.scale.y = c === "CLT" ? .4 : c === "CBE" ? .6 : 1; };
  /* city */
  (function () { var r = seed("city"), n = 200, im = new THREE.InstancedMesh(BX(1, 1, 1), M.bld, n), pts = [];
    for (var i = 0; i < n; i++) { var a = r() * PI * 2, d = 220 + r() * 280, x = Math.cos(a) * d * 1.4, z = Math.sin(a) * d; var w = 10 + r() * 24, h = 6 + r() * (r() < .15 ? 70 : 28), dd = 10 + r() * 20;
      qq.setFromAxisAngle(v1.set(0, 1, 0), r() * PI); m4.compose(new V(x, h / 2, z), qq, new V(w, h, dd)); im.setMatrixAt(i, m4);
      var k = Math.floor(h * w / 40); for (var j = 0; j < k; j++) if (r() < .5) pts.push(x + (r() - .5) * w, 1 + r() * (h - 1), z + (r() - .5) * dd); }
    cityG.add(im); var g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    cityG.add(new THREE.Points(g, new THREE.PointsMaterial({ color: col(0xffcf8a).multiplyScalar(2), size: .9, toneMapped: false }))); })();
  KERALA();

  /* ---------- train: LHB coaches + WAP-7 style engine ---------- */
  var bodyGeo = (function () { var s = new THREE.Shape(), h = W / 2;
    s.moveTo(-h + .12, 0); s.lineTo(h - .12, 0); s.quadraticCurveTo(h, 0, h, .12); s.lineTo(h, SH - .25); s.quadraticCurveTo(h, SH + .08, h - .5, SH + .2);
    s.quadraticCurveTo(0, SH + .46, -h + .5, SH + .2); s.quadraticCurveTo(-h, SH + .08, -h, SH - .25); s.lineTo(-h, .12); s.quadraticCurveTo(-h, 0, -h + .12, 0);
    var g = new THREE.ExtrudeGeometry(s, { depth: L, bevelEnabled: false, curveSegments: 12 }); g.rotateY(-PI / 2); g.translate(L / 2, 0, 0); return g; })();
  var engGeo = (function () { var s = new THREE.Shape(); s.moveTo(-9.6, 0); s.lineTo(9.3, 0); s.lineTo(9.62, .35); s.lineTo(9.62, 1.55); s.lineTo(9.38, 1.95); s.lineTo(8.78, 2.9);
    s.quadraticCurveTo(8.55, 3.12, 8.15, 3.14); s.lineTo(-9.6, 3.14); s.lineTo(-9.6, 0);
    var g = new THREE.ExtrudeGeometry(s, { depth: W - .12, bevelEnabled: true, bevelThickness: .06, bevelSize: .06, bevelSegments: 2, curveSegments: 6 }); g.translate(0, 0, -(W - .12) / 2); return g; })();
  var GEO = { band: new THREE.PlaneGeometry(L * .86, .84), door: new THREE.PlaneGeometry(.82, 2.0), label: new THREE.PlaneGeometry(1.6, .6), route: new THREE.PlaneGeometry(2.6, .34),
    pin: BX(L - .4, .045, W + .02), under: BX(L * .62, .5, W * .76), equip: BX(2.2, .55, .9), bogie: BX(2.9, .32, 2.5), spring: CY(.11, .11, .32, 8),
    wheel: (function () { var g = CY(.46, .46, .13, 20); g.rotateX(PI / 2); return g; })(), axle: (function () { var g = CY(.07, .07, 1.7, 8); g.rotateX(PI / 2); return g; })(),
    bellows: BX(GAP + .2, 2.45, 2.25), roofPlate: BX(L - 1.2, .05, W - 1.1), acu: BX(2.7, .38, 2.1), vent: new THREE.SphereGeometry(.28, 12, 6, 0, PI * 2, 0, PI / 2), rail: CY(.025, .025, 1.15, 6), step: BX(.8, .05, .3) };
  var KIND = function (c) { if (c === "ENG") return "ENG"; if (/^S\d/.test(c)) return "SL"; if (/^B\d/.test(c)) return "B"; if (/^A\d/.test(c)) return "A"; if (/^H\d/.test(c)) return "H"; if (/^M\d/.test(c)) return "M"; if (/^C\d/.test(c)) return "C"; if (/^E\d/.test(c)) return "E"; if (/^D\d/.test(c)) return "D"; if (c === "PC") return "PC"; if (c === "GEN") return "GEN"; return "SLR"; };
  function isAC(k) { return k === "B" || k === "A" || k === "PC" || k === "H" || k === "M" || k === "C" || k === "E"; }
  var CLASSNAME = { H: "FIRST AC", M: "AC 3 ECONOMY", C: "AC CHAIR CAR", E: "EXECUTIVE CHAIR", D: "SECOND SITTING", SL: "SLEEPER", B: "AC 3 TIER", A: "AC 2 TIER", PC: "PANTRY CAR", GEN: "GENERAL", SLR: "SLR · GUARD" };
  var winCache = {}, labCache = {}, doorMat = new THREE.MeshStandardMaterial({ map: TX.door, roughness: .5, metalness: .4 });
  function winMat(k) { if (winCache[k]) return winCache[k]; var c = cv(1024, 64), x = c.getContext("2d"), r = seed("w" + k), ac = isAC(k);
    x.fillStyle = "#4f535a"; x.fillRect(0, 0, 1024, 64); var n = k === "SLR" ? 5 : ac ? 12 : 16, gw = 1024 / n;
    for (var i = 0; i < n; i++) { var wx = i * gw + gw * .1, ww = gw * .8, lit = r() > .1, g = x.createLinearGradient(0, 6, 0, 58);
      if (ac) { g.addColorStop(0, lit ? "#c9d9e2" : "#1c252c"); g.addColorStop(1, lit ? "#7f9fb2" : "#11181d"); } else { g.addColorStop(0, lit ? "#ffd99a" : "#2a2016"); g.addColorStop(1, lit ? "#e0913f" : "#18120c"); }
      x.fillStyle = "#1b1d21"; x.fillRect(wx - 3, 4, ww + 6, 56); x.fillStyle = g; x.fillRect(wx, 7, ww, 50);
      if (lit && r() < (k === "GEN" ? .85 : .35)) { x.fillStyle = "rgba(15,8,5,.6)"; var px = wx + ww * (.2 + r() * .6); x.beginPath(); x.arc(px, 32, 7, 0, 7); x.fill(); x.fillRect(px - 10, 39, 20, 18); }
      if (ac && r() < .55) { x.fillStyle = r() < .5 ? "rgba(46,70,120,.85)" : "rgba(150,120,80,.8)"; x.fillRect(wx, 7, ww * (.18 + r() * .3), 50); }
      if (!ac) { x.fillStyle = "rgba(30,25,20,.75)"; for (var j = 1; j < 4; j++) x.fillRect(wx, 7 + j * 12.5, ww, 1.5); } }
    var t = ctex(c); return (winCache[k] = new THREE.MeshStandardMaterial({ map: t, roughness: .15, metalness: .5, emissive: new THREE.Color(1, 1, 1), emissiveMap: t, emissiveIntensity: .9 })); }
  function labMat(code) { if (labCache[code]) return labCache[code]; var k = KIND(code), c = cv(320, 120), x = c.getContext("2d"); x.fillStyle = "#f3ecd8"; x.textAlign = "center";
    x.font = '700 70px "Archivo Narrow", "Arial Narrow", sans-serif'; x.fillText(code, 160, 66); x.font = '600 26px "Archivo Narrow", sans-serif'; x.fillText(CLASSNAME[k] || "", 160, 104);
    return (labCache[code] = new THREE.MeshBasicMaterial({ map: ctex(c), transparent: true })); }
  function routeMat(meta) { var c = cv(512, 68), x = c.getContext("2d"); x.fillStyle = "#f4f1ea"; x.fillRect(0, 0, 512, 68); x.fillStyle = "#14161a"; x.textAlign = "center";
    x.font = '700 34px "Archivo Narrow", "Arial Narrow", sans-serif'; x.fillText(meta ? meta.no + "  " + meta.from + " → " + meta.to : "", 256, 46); return new THREE.MeshStandardMaterial({ map: ctex(c), roughness: .5, emissive: new THREE.Color(.5, .5, .5), emissiveMap: ctex(c) }); }
  var xBoard = (function () { var c = cv(128, 128), x = c.getContext("2d"); x.fillStyle = "#f2c200"; x.fillRect(0, 0, 128, 128); x.strokeStyle = "#111"; x.lineWidth = 16; x.beginPath(); x.moveTo(20, 20); x.lineTo(108, 108); x.moveTo(108, 20); x.lineTo(20, 108); x.stroke(); return new THREE.MeshStandardMaterial({ map: ctex(c), roughness: .5 }); })();

  function running(g, half) { at(g, GEO.under, M.under, 0, 1.05, 0); var r = seed("eq" + half);
    [-5, 0, 5].forEach(function (x) { at(g, GEO.equip, M.bogie, x + (r() - .5) * 2, 1.0, (r() < .5 ? -1 : 1) * .7); });
    var wh = []; [1, -1].forEach(function (e) { var bx = e * half; at(g, GEO.bogie, M.bogie, bx, 1.02, 0, true);
      [-.95, .95].forEach(function (dx) { at(g, GEO.axle, M.wheel, bx + dx, .99, 0); [-.76, .76].forEach(function (z) { wh.push(at(g, GEO.wheel, M.wheel, bx + dx, .99, z)); }); });
      [-.6, .6].forEach(function (dx) { [-1.05, 1.05].forEach(function (z) { at(g, GEO.spring, M.steel, bx + dx, 1.28, z); }); }); });
    return wh; }
  function buildCoach(code, last, meta) {
    var k = KIND(code), ac = isAC(k), g = new THREE.Group(), shell = new THREE.Group(); g.add(shell);
    var vb = meta && (meta.form === "vb" || meta.form === "vbs"), icf = meta && meta.form === "icf", bodyM = (vb ? M.vbW : icf ? M.icf : M.red).clone(); bodyM.emissive = new THREE.Color(0);
    at(shell, bodyGeo, bodyM, 0, Y0, 0, true);
    if (vb) { at(shell, BX(L - .4, .2, W + .015), M.vbB, 0, Y0 + 1.02, 0); at(shell, BX(L - .4, .05, W + .016), M.vbO, 0, Y0 + .86, 0); at(shell, BX(L - .4, .34, W + .012), M.vbG, 0, Y0 + .2, 0); }
    else if (icf) { at(shell, GEO.pin, M.white2, 0, Y0 + .95, 0); at(shell, GEO.pin, M.white2, 0, Y0 + 2.28, 0); at(shell, BX(L - .4, .12, W + .015), M.icfBand, 0, Y0 + 2.4, 0); }
    else { at(shell, GEO.pin, M.cream, 0, Y0 + 1.1, 0); at(shell, GEO.pin, M.cream, 0, Y0 + 2.12, 0); }
    at(shell, GEO.roofPlate, M.roofC, 0, Y0 + SH + .4, 0);
    if (ac) [-1, 1].forEach(function (e) { at(shell, GEO.acu, M.roofC, e * (L / 2 - 3.6), Y0 + SH + .55, 0, true); });
    else for (var v = -4; v <= 4; v++) at(shell, GEO.vent, M.roofC, v * 2.3, Y0 + SH + .4, 0);
    var rm = routeMat(meta);
    [1, -1].forEach(function (s) {
      var b = at(shell, GEO.band, winMat(k), 0, Y0 + 1.62, s * (W / 2 + .006)); if (s < 0) b.rotation.y = PI;
      [1, -1].forEach(function (e) { var d = at(shell, GEO.door, doorMat, e * (L / 2 - .85), Y0 + 1.05, s * (W / 2 + .008)); if (s < 0) d.rotation.y = PI;
        [-.5, .5].forEach(function (dx) { at(shell, GEO.rail, M.steel, e * (L / 2 - .85) + dx, Y0 + 1.25, s * (W / 2 + .06)); });
        at(shell, GEO.step, M.steel, e * (L / 2 - .85), Y0 - .12, s * (W / 2 - .05));
        var lb = at(shell, GEO.label, labMat(code), e * (L / 2 - 2.7), Y0 + 2.5, s * (W / 2 + .01)); if (s < 0) lb.rotation.y = PI; });
      var ro = at(shell, GEO.route, rm, 0, Y0 + 2.5, s * (W / 2 + .01)); if (s < 0) ro.rotation.y = PI; });
    at(g, GEO.bellows, M.rubber, L / 2 + GAP / 2, Y0 + 1.45, 0);
    if (last) { at(g, new THREE.SphereGeometry(.12, 10, 8), M.tail, -L / 2 - .05, Y0 + .7, .95); var xb = at(g, new THREE.PlaneGeometry(.5, .5), xBoard, -L / 2 - .03, Y0 + 1.1, -.6); xb.rotation.y = -PI / 2; }
    return { g: g, shell: shell, bodyM: bodyM, code: code, form: vb ? "vb" : icf ? "icf" : "lhb", vbs: !!(meta && meta.form === "vbs"), wheels: running(g, L / 2 - 3.1) };
  }
  var eng4Geo = (function () { var s = new THREE.Shape(); s.moveTo(-9.6, 0); s.lineTo(9.4, 0); s.lineTo(9.62, .3); s.lineTo(9.62, 2.05); s.lineTo(9.3, 3.0);
    s.lineTo(-9.6, 3.0); s.lineTo(-9.6, 0); var g = new THREE.ExtrudeGeometry(s, { depth: W - .12, bevelEnabled: true, bevelThickness: .05, bevelSize: .05, bevelSegments: 1 }); g.translate(0, 0, -(W - .12) / 2); return g; })();
  var noseGeo = (function () { var s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(3.7, 0); s.quadraticCurveTo(4.4, .05, 4.4, .75); s.quadraticCurveTo(4.25, 1.75, 3.1, 2.45); s.quadraticCurveTo(1.8, SH + .3, 0, SH + .3); s.lineTo(0, 0);
    var g = new THREE.ExtrudeGeometry(s, { depth: W - .3, bevelEnabled: true, bevelThickness: .14, bevelSize: .14, bevelSegments: 4, curveSegments: 14 }); g.translate(0, 0, -(W - .3) / 2); return g; })();
  function addNose(e, dir) { var n = new THREE.Group(); n.position.set(dir * L / 2, Y0, 0); if (dir < 0) n.rotation.y = PI; e.shell.add(n);
    at(n, noseGeo, e.bodyM, 0, 0, 0, true); var st = at(n, BX(3.4, .2, W + .02), M.vbB, 1.6, 1.02 - 0, 0); st.scale.z = .98;
    var c = new V(3.35, 2.36, 0), nn = new V(.7, .72, 0).normalize(), ws = mesh(new THREE.PlaneGeometry(W - .5, 1.25), M.glassD); ws.position.copy(c).add(nn.clone().multiplyScalar(.2)); ws.lookAt(ws.position.clone().add(nn)); n.add(ws);
    [-.95, .95].forEach(function (z) { at(n, new THREE.SphereGeometry(.13, 12, 8), dir > 0 ? M.lamp : M.tail, 4.42, .75, z); });
    at(n, BX(.5, .35, 1.2), M.vbG, 4.3, .15, 0); }
  function buildEngine(meta) {
    var w4 = meta && meta.form === "icf", g = new THREE.Group(), shell = new THREE.Group(); g.add(shell); var bodyM = (w4 ? M.wap4 : M.eng).clone(); bodyM.emissive = new THREE.Color(0);
    at(shell, w4 ? eng4Geo : engGeo, bodyM, 0, Y0, 0, true);
    if (w4) { at(shell, BX(19.25, .28, W + .02), M.wap4b, -.12, Y0 + 1.15, 0); at(shell, BX(19.25, .14, W + .02), M.wap4b, -.12, Y0 + .7, 0); }
    else { at(shell, BX(19.25, .42, W + .02), M.engRed, -.12, Y0 + 1.05, 0); at(shell, BX(19.25, .5, W + .02), M.engBlue, -.12, Y0 + .3, 0); }
    [1, -1].forEach(function (s) { var lv = at(shell, new THREE.PlaneGeometry(11, .9), new THREE.MeshStandardMaterial({ map: TX.louvre, roughness: .6 }), -1.5, Y0 + 2.3, s * (W / 2 + .007)); if (s < 0) lv.rotation.y = PI;
      var cw = at(shell, new THREE.PlaneGeometry(1.1, .8), M.glassD, 7.4, Y0 + 2.35, s * (W / 2 + .008)); if (s < 0) cw.rotation.y = PI;
      var cd = at(shell, new THREE.PlaneGeometry(.75, 1.9), doorMat, 6.3, Y0 + 1.25, s * (W / 2 + .008)); if (s < 0) cd.rotation.y = PI; });
    var c = w4 ? new V(9.5, Y0 + 2.5, 0) : new V(9.08, Y0 + 2.42, 0), n = (w4 ? new V(1, .3, 0) : new V(.9, .6, 0)).normalize(), ws = mesh(new THREE.PlaneGeometry(W - .5, 1.05), M.glassD); ws.position.copy(c); ws.lookAt(c.clone().add(n)); shell.add(ws);
    [[0, Y0 + 3.0, .16], [.95, Y0 + 1.35, .12], [-.95, Y0 + 1.35, .12]].forEach(function (p) { at(shell, new THREE.SphereGeometry(p[2], 12, 8), M.lamp, 9.66, p[1], p[0]); });
    var pilot = at(shell, BX(.5, .55, W - .3), M.bogie, 9.55, .82, 0); pilot.rotation.z = .5;
    at(shell, BX(.45, .25, .25), M.rubber, 9.8, Y0 + .25, 0);
    var sp = new THREE.SpotLight(col(0xfff0d2), 6, 180, .28, .5, 1.2); sp.position.set(9.8, Y0 + 3, 0); sp.target.position.set(90, 0, 0); g.add(sp); g.add(sp.target);
    var top = Y0 + 3.14; [-4.5, 3].forEach(function (x) { at(shell, BX(2.2, .3, 1.2), M.roofC, x, top + .15, 0); });
    [-6, -6.6, -5.4].forEach(function (x, i) { at(shell, CY(.08, .1, .45, 8), M.white2, x, top + .25, i === 0 ? .5 : -.5); });
    var a1 = at(shell, BX(2.05, .05, .05), M.steel, -6, top + .62, 0); a1.rotation.z = .55; var a2 = at(shell, BX(2.05, .05, .05), M.steel, -6, (top + 6.08) / 2 + .55, 0); a2.rotation.z = -.55;
    at(shell, BX(.08, .04, 1.7), M.steel, -6, 6.08, 0);
    var wh = []; [5.6, -5.6].forEach(function (bx) { at(g, BX(4.4, .4, 2.5), M.bogie, bx, 1.02, 0, true); [-1.5, 0, 1.5].forEach(function (dx) { [-.76, .76].forEach(function (z) { wh.push(at(g, GEO.wheel, M.wheel, bx + dx, .99, z)); }); }); });
    at(g, BX(14, .5, W * .76), M.under, 0, 1.08, 0);
    return { g: g, shell: shell, bodyM: bodyM, code: "ENG", wheels: wh };
  }

  var trainG = new THREE.Group(); scene.add(trainG);
  var cache = {}, T = null, ledG = new THREE.Group(); tall.add(ledG);
  function XI(i, n) { return ((n - 1) / 2 - i) * SP; }
  function ledBoards(rake) {
    while (ledG.children.length) ledG.remove(ledG.children[0]);
    rake.forEach(function (code, i) { var c = cv(256, 96), x = c.getContext("2d"); x.fillStyle = "#08090b"; x.fillRect(0, 0, 256, 96);
      x.fillStyle = "#ff2a14"; x.font = '700 64px "Archivo Narrow", "Arial Narrow", monospace'; x.textAlign = "center"; x.fillText(code, 128, 70);
      x.fillStyle = "rgba(0,0,0,.45)"; for (var yy = 0; yy < 96; yy += 4) x.fillRect(0, yy, 256, 1.5); for (var xx = 0; xx < 256; xx += 4) x.fillRect(xx, 0, 1.5, 96);
      x.fillStyle = "#ff9a2a"; x.font = '600 18px "Archivo Narrow", sans-serif'; x.textAlign = "left"; x.fillText(pad2(i + 1), 8, 22);
      var t = ctex(c), b = dblBoard(ledG, t, 1.2, .45, XI(i, rake.length), 5.55, P1[0] + 1.1, 0); b.children[0].material = glow(0xffffff, 1.6, { map: t }); b.children[1].material = b.children[0].material;
      at(b, CY(.02, .02, 1.3, 6), M.bench, 0, .87, -.01); });
  }
  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  api.setRake = function (rake, meta) { if (meta && meta.dep) api.setTime(meta.dep);
    var key = rake.join(",") + "|" + (meta ? meta.no + meta.form : ""); if (T && T.key === key) return;
    api.exitCoach(); if (T) trainG.remove(T.root);
    if (!cache[key]) { var root = new THREE.Group(), list = [], wh = [];
      rake.forEach(function (c, i) { var e = c === "ENG" ? buildEngine(meta) : buildCoach(c, i === rake.length - 1, meta); e.g.position.x = XI(i, rake.length); e.i = i; root.add(e.g); list.push(e); wh = wh.concat(e.wheels);
        if (e.form === "vb" && i === 0) addNose(e, 1); if (e.form === "vb" && i === rake.length - 1) addNose(e, -1); });
      cache[key] = { key: key, root: root, list: list, wheels: wh, n: rake.length }; }
    T = cache[key]; trainG.add(T.root); clearGlow(); ledBoards(rake);
  };
  /* a parked rake on the far line */
  (function () { var r = ["SLR", "GEN", "S1", "S2", "S3", "S4", "B1", "B2", "SLR"]; r.forEach(function (c, i) { var e = buildCoach(c, false, null); e.g.position.set(-60 + i * SP, 0, T3); scene.add(e.g); }); })();

  function find(code) { if (!T) return null; for (var i = 0; i < T.list.length; i++) if (T.list[i].code === code) return T.list[i]; return null; }

  /* ---------- tags ---------- */
  var tags = [], tagLayer = document.getElementById("tags");
  function tag(node, obj, local, big) { var d = document.createElement("div"); d.className = "tag" + (big ? " big" : ""); if (typeof node === "string") d.textContent = node; else d.appendChild(node); tagLayer.appendChild(d); tags.push({ el: d, obj: obj, local: local }); }
  function clearTags() { tags.forEach(function (t) { t.el.remove(); }); tags = []; }

  /* ---------- highlight ---------- */
  var glowing = [], glowCol = new THREE.Color(0), focusX = 0;
  function clearGlow() { glowing.forEach(function (e) { e.bodyM.emissive.setRGB(0, 0, 0); }); glowing = []; clearTags(); }
  api.highlight = function (cls, fn, tone) {
    clearGlow(); if (!T) return; var pre = cls && CLS[cls] ? CLS[cls].pre : null; if (!pre) { focusX = 0; if (D.mode === "trains") go("trains", 1.6); return; }
    glowCol.copy(col(tone === "wl" ? 0xff4a30 : 0xF2B705)); var xs = [];
    T.list.forEach(function (e) { if (e.code.charAt(0) === pre && /^[A-Z]\d+$/.test(e.code)) { glowing.push(e); xs.push(e.g.position.x);
      if (fn) { var s = document.createElement("span"); s.appendChild(document.createTextNode(e.code + " ")); var b = document.createElement("b"); b.textContent = fn(e.code); s.appendChild(b); tag(s, e.g, new V(0, Y0 + SH + 1.2, 0)); } } });
    focusX = xs.length ? xs.reduce(function (a, b) { return a + b; }, 0) / xs.length : 0;
    if (D.mode === "trains") go("trains", 1.7);
  };

  /* ---------- interior ---------- */
  var IN = null;
  var IM = { floor: new THREE.MeshStandardMaterial({ map: TX.floor, roughness: .6 }), wall: std(0xc9c3b6, .6), dado: std(0x8a8d92, .5, .2), part: std(0xbdb6a7, .6), frame: std(0x2a2c30, .5, .4),
    glass: new THREE.MeshStandardMaterial({ color: col(0x8fb0c8), transparent: true, opacity: .14, roughness: .05, metalness: .8, depthWrite: false }),
    base: std(0x3b3e44, .4, .7), pillow: std(0xf1efe8, .9), linen: std(0xf6f4ee, .85), lampOn: glow(0xfff0cc, 1.5), socket: std(0xeeeeea, .5), duct: std(0xc9c4b8, .6, .2),
    pick: new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), chain: std(0x2d2f33, .4, .8), hair: std(0x14100e, .8) };
  /* ICF coaches: ivory laminate, blue-grey dado, darker partitions, steel window bars and ceiling fans in Sleeper */
  var IMI = { wall: std(0xddd5bf, .55), dado: std(0x5f6d80, .5, .15), part: std(0xcfc6ad, .6), fan: std(0x8a8f96, .4, .6), cage: std(0x3a3d42, .4, .7), tube: glow(0xf4fbff, 2.2) };
  var CUSH = { "1A": std(0x5a3a2a, .55, 0, { map: TX.rexine }), "3E": std(0x2f4f8f, .5, 0, { map: TX.rexine }), SL: std(0x2c4e8a, .55, 0, { map: TX.rexine }), "3A": std(0x2f4f8f, .5, 0, { map: TX.rexine }), "2A": std(0x6a2630, .5, 0, { map: TX.rexine }) };
  var CURT = { SL: null, "3A": std(0x3b5672, .9, 0, { map: TX.curtain, side: THREE.DoubleSide }), "2A": std(0x7a5a3a, .9, 0, { map: TX.curtain, side: THREE.DoubleSide }) };
  var winCurt = std(0xb9a582, .9, 0, { map: TX.curtain, side: THREE.DoubleSide });
  var OV = { free: glow(0x6CF0A0, 1.2, { transparent: true, opacity: .5, depthWrite: false }), held: glow(0xF2B705, 1, { transparent: true, opacity: .45, depthWrite: false }),
    hover: glow(0xFFD84A, 1.6, { transparent: true, opacity: .8, depthWrite: false }), no: glow(0x9aa0aa, .9, { transparent: true, opacity: .5, depthWrite: false }), pick: glow(0xff4a2a, 1.6, { transparent: true, opacity: .85, depthWrite: false }) };
  var BLANK = [0x34486b, 0x6b3434, 0x4c5a39, 0x7a6346, 0x5a3d6b, 0x2f5f63].map(function (c) { return std(c, .95); });
  var SKIN = [0x7a5236, 0x5e3b25, 0x8f6446].map(function (c) { return std(c, .7); });
  var wcT = (function () { var c = cv(512, 128), x = c.getContext("2d"); x.fillStyle = "#2a2723"; x.fillRect(0, 0, 512, 128); x.fillStyle = "#efe6cf"; x.textAlign = "center"; x.font = '700 54px "Archivo Narrow", "Arial Narrow", sans-serif'; x.fillText("TOILETS · DOOR", 256, 84); return ctex(c); })();
  function curtainGeo(w, h) { var g = new THREE.PlaneGeometry(w, h, 18, 1), p = g.attributes.position; for (var i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) / w * PI * 7) * .035); g.computeVertexNormals(); return g; }
  function plate(n, ty) { var c = cv(128, 64), x = c.getContext("2d"); x.fillStyle = "#e9e6dc"; x.fillRect(0, 0, 128, 64); x.fillStyle = "#14161a"; x.textAlign = "center"; x.font = '700 40px "Archivo Narrow", sans-serif'; x.fillText(n + " " + ty, 64, 46); return new THREE.MeshBasicMaterial({ map: ctex(c) }); }

  api.enterCoach = function (code, cls, map, view) {
    api.exitCoach(); var e = find(code); if (!e) return; if (CLS[cls].seat) return enterChair(e, code, cls, map, view);
    var per = CLS[cls].per, total = CLS[cls].berths, nb = Math.ceil(total / per), bl = (L - 2 * CAP) / nb, ig = new THREE.Group(), near = new THREE.Group(), roof = new THREE.Group();
    ig.add(near); ig.add(roof);
    IN = { e: e, g: ig, near: near, roof: roof, cls: cls, per: per, nb: nb, bl: bl, map: map, pk: {}, pos: {}, grp: {}, ov: {}, picks: [], sel: null, hov: null, fx: 0, visW: L + 4, view: view || "cut" };
    var icf = e.form === "icf", vbs = !!e.vbs, WM = icf ? IMI.wall : IM.wall, DM = icf ? IMI.dado : IM.dado, PM = icf ? IMI.part : IM.part; IN.fans = [];
    if (vbs) { if (!VBSM) VBSM = { wall: std(0xf1f2f0, .45), dado: std(0x5d6670, .4, .2), part: std(0xe6e7e4, .5), cush: std(0x7b4a33, .55, 0, { map: TX.rexine }), lamp: glow(0xffd49a, 2.4), acc: glow(0xff8a2a, 1.1) }; WM = VBSM.wall; DM = VBSM.dado; PM = VBSM.part; }
    var r = seed(code + cls), WW = 1.12, wy0 = .95, wy1 = 1.78, iz = W / 2 - .09;
    if (vbs) [-1, 1].forEach(function (s) { at(s > 0 ? near : ig, BX(L - 2 * CAP, .035, .03), VBSM.acc, 0, FLOOR + wy1 + .07, s * (iz - .035)); at(roof, BX(L - 2 * CAP, .02, .08), VBSM.lamp, 0, FLOOR + CEIL - .03, s * .9); });
    at(ig, BX(L - .2, .05, W - .16), IM.floor, 0, FLOOR, 0).receiveShadow = true;
    [-1, 1].forEach(function (s) { var p = s > 0 ? near : ig, z = s * iz;
      at(p, BX(L - .2, wy0, .05), DM, 0, FLOOR + wy0 / 2, z); at(p, BX(L - .2, CEIL - wy1, .05), WM, 0, FLOOR + (wy1 + CEIL) / 2, z);
      for (var b = 0; b <= nb; b++) { var bx = L / 2 - CAP - bl * b, w = (b === 0 || b === nb) ? (bl - WW) / 2 : bl - WW, cxp = b === 0 ? bx - w / 2 : b === nb ? bx + w / 2 : bx;
        at(p, BX(w, wy1 - wy0, .05), WM, cxp, FLOOR + (wy0 + wy1) / 2, z); }
      for (var bb = 0; bb < nb; bb++) { var wx = L / 2 - CAP - bl * (bb + .5);
        at(p, new THREE.PlaneGeometry(WW, wy1 - wy0), IM.glass, wx, FLOOR + (wy0 + wy1) / 2, z + s * .01).rotation.y = s > 0 ? PI : 0;
        at(p, BX(WW + .08, .06, .1), IM.frame, wx, FLOOR + wy0, z - s * .03); at(p, BX(WW + .08, .06, .1), IM.frame, wx, FLOOR + wy1, z - s * .03);
        [-1, 1].forEach(function (k) { var c = at(p, curtainGeo(.34, .82), winCurt, wx + k * (WW / 2 - .1), FLOOR + (wy0 + wy1) / 2 + .02, z - s * .07); if (s > 0) c.rotation.y = PI; });
        if (icf && cls === "SL") [.18, .36, .54, .72].forEach(function (yy) { var bar = at(p, CY(.012, .012, WW, 6), IM.chain, wx, FLOOR + wy0 + yy, z - s * .05); bar.rotation.z = PI / 2; bar.material = IMI.fan; });
        if (s < 0) at(p, BX(.5, .03, .3), IM.base, wx, FLOOR + .74, z + .18); } });
    at(roof, BX(L - .2, .05, W - .16), WM, 0, FLOOR + CEIL, 0);
    at(roof, BX(L - 4, .14, .55), IM.duct, 0, FLOOR + CEIL - .1, -.25);
    if (!icf) [-.95, .85].forEach(function (z) { at(roof, BX(L - 4, .03, .09), IM.lampOn, 0, FLOOR + CEIL - .03, z); });
    else for (var tb = 0; tb < nb; tb++) { var tx = L / 2 - CAP - bl * (tb + .5); [-1.05, .95].forEach(function (z) { at(roof, BX(1.1, .05, .07), IMI.tube, tx, FLOOR + CEIL - .05, z); at(roof, BX(1.2, .04, .14), IMI.wall, tx, FLOOR + CEIL - .02, z); });
      if (cls === "SL") [[-.25, tx + .35], [1.05, tx - .2]].forEach(function (fz) { var fg = new THREE.Group(); fg.position.set(fz[1], FLOOR + CEIL - .3, fz[0]); roof.add(fg);
        at(fg, CY(.015, .015, .22, 6), IMI.cage, 0, .14, 0); at(fg, CY(.075, .085, .09, 14), IMI.fan, 0, 0, 0);
        var rot = new THREE.Group(); fg.add(rot); for (var bl3 = 0; bl3 < 3; bl3++) { var bd = at(rot, BX(.27, .008, .07), IMI.fan, .16, 0, 0); var hold = new THREE.Group(); hold.rotation.y = bl3 * PI * 2 / 3; hold.add(bd); rot.add(hold); }
        var cg = at(fg, new THREE.TorusGeometry(.31, .007, 4, 28), IMI.cage, 0, 0, 0); cg.rotation.x = PI / 2;
        for (var sp = 0; sp < 6; sp++) { var spk = at(fg, BX(.31, .006, .006), IMI.cage, 0, .01, 0); spk.rotation.y = sp * PI / 3; spk.geometry = spk.geometry.clone().translate(.155, 0, 0); }
        IN.fans.push(rot); }); }
    [-1, 1].forEach(function (s) { endWall(ig, s, PM, .55);
      var dd = at(ig, new THREE.PlaneGeometry(.8, 1.95), doorMat, s * (L / 2 - CAP + .11), FLOOR + 1, .55); dd.rotation.y = s > 0 ? -PI / 2 : PI / 2; if (s > 0) dd.visible = false;
      var lt = at(ig, new THREE.PlaneGeometry(CAP - .5, (CAP - .5) / 4), new THREE.MeshBasicMaterial({ map: wcT }), s * (L / 2 - CAP / 2), FLOOR + CEIL + .02, 0); lt.rotation.x = -PI / 2; lt.rotation.z = PI / 2; });
    var tier = per === 8 ? { L: .45, M: 1.2, U: 1.95 } : { L: .45, U: 1.6 };
    for (var b2 = 0; b2 <= nb; b2++) { var px = L / 2 - CAP - bl * b2;
      at(ig, BX(.05, CEIL - .06, 1.86), PM, px, FLOOR + (CEIL - .06) / 2, -.57, true);
      if (b2 > 0 && b2 < nb) { [-.14, .14].forEach(function (dx) { at(ig, CY(.017, .017, tier.U, 6), IM.chain, px + dx, FLOOR + tier.U / 2, .42); });
        for (var rg = .35; rg < tier.U; rg += .33) at(ig, CY(.013, .013, .28, 6), IM.chain, px, FLOOR + rg, .42).rotation.z = PI / 2; }
      ["L", "M", "U"].forEach(function (t) { if (tier[t] == null) return; [-1, 1].forEach(function (k) { if ((b2 === 0 && k > 0) || (b2 === nb && k < 0)) return; at(ig, BX(.04, .05, .12), vbs ? VBSM.lamp : IM.lampOn, px + k * .045, FLOOR + tier[t] + .55, -1.3); }); });
      if (CURT[cls] && b2 > 0 && b2 < nb) [-1, 1].forEach(function (k) { at(ig, curtainGeo(.3, CEIL - .3), CURT[cls], px + k * .22, FLOOR + (CEIL - .3) / 2 + .2, .5); });
    }
    for (var bb2 = 0; bb2 < nb; bb2++) { var cxx = L / 2 - CAP - bl * (bb2 + .5);
      at(near, BX(.12, .08, .03), IM.socket, cxx + bl / 2 - .3, FLOOR + 1.05, iz - .04);
      if (CURT[cls]) [-1, 1].forEach(function (k) { at(near, curtainGeo(.32, CEIL - .3), CURT[cls], cxx + k * (bl / 2 - .2), FLOOR + (CEIL - .3) / 2 + .2, .82); });
      if (r() < .7) at(ig, BX(.6, .3, .42), BLANK[Math.floor(r() * BLANK.length)], cxx + (r() - .5) * .4, FLOOR + .16, -.9); }

    if (cls === "1A") { var wood = std(0x7a5636, .55, .05), doorW = std(0x8a6644, .5, .05);
      for (var cb = 0; cb < nb; cb++) { var c0 = L / 2 - CAP - bl * cb, c1 = c0 - bl;
        at(ig, BX(bl - .95, CEIL - .08, .05), wood, c1 + (bl - .95) / 2, FLOOR + (CEIL - .08) / 2, .37, true);
        at(ig, BX(.86, 2.0, .04), doorW, c1 + (bl - .95) - .2, FLOOR + 1.0, .41); at(ig, BX(.86, CEIL - 2.08, .05), wood, c0 - .48, FLOOR + 2.0 + (CEIL - 2.08) / 2, .37);
        at(ig, BX(.05, .3, .05), M.steel, c1 + (bl - .95) + .2, FLOOR + 1.05, .45); } }
    var mainG = BX(.62, .09, 1.82), sideG = BX(bl - .3, .09, .58), baseM = BX(.66, .04, 1.86), baseS = BX(bl - .26, .04, .62), ovM = BX(.66, .025, 1.86), ovS = BX(bl - .26, .025, .62),
        pmG = BX(.66, .6, 1.86), psG = BX(bl - .26, .6, .62), lump = new THREE.SphereGeometry(1, 16, 10), headG = new THREE.SphereGeometry(.1, 14, 10), hairG = new THREE.SphereGeometry(.105, 14, 8, 0, PI * 2, 0, PI * .55), blanketG = (function () { var gg = new THREE.CylinderGeometry(.2, .2, 1.25, 16, 1, false, 0, PI); gg.rotateX(PI / 2); gg.rotateZ(PI / 2); gg.scale(1, .7, 1); return gg; })(), packG = BX(.3, .08, .26), pilG = BX(.42, .07, .26);
    for (var n = 1; n <= total; n++) {
      var bay = Math.ceil(n / per), k = n - (bay - 1) * per, t = berthType(n, cls), cx = L / 2 - CAP - bl * (bay - .5), side = t === "SL" || t === "SU",
          lv = t === "LB" || t === "SL" ? "L" : t === "MB" ? "M" : "U", colI = per === 8 ? (k <= 3 ? 0 : 1) : (k <= 2 ? 0 : 1),
          x = side ? cx : (colI === 0 ? cx + bl / 2 - .36 : cx - bl / 2 + .36), y = FLOOR + (side ? (lv === "L" ? .45 : tier.U) : tier[lv]), z = side ? 1.17 : -.59, st = map[n];
      var g = new THREE.Group(); g.position.set(x, y, z); ig.add(g);
      at(g, side ? baseS : baseM, IM.base, 0, -.06, 0, true); at(g, side ? sideG : mainG, vbs ? VBSM.cush : CUSH[cls], 0, 0, 0, true);
      var hx = side ? (bl / 2 - .35) : 0, hz = side ? 0 : -.68;
      if (st === "taken") { var bm = BLANK[Math.floor(r() * BLANK.length)], lp = at(g, blanketG, bm, side ? -.08 : 0, .045, side ? 0 : .12, true); if (side) lp.rotation.y = PI / 2;
        var kn = at(g, lump, bm, side ? -(bl - .3) / 2 + .55 : 0, .17, side ? 0 : .55); kn.scale.set(.15, .09, .15);
        at(g, pilG, IM.pillow, side ? hx : 0, .07, hz).rotation.y = side ? PI / 2 : 0; var hd = at(g, headG, SKIN[Math.floor(r() * 3)], side ? hx - .04 : 0, .19, side ? 0 : hz + .04);
        var hr = at(hd, hairG, IM.hair, 0, .015, 0); hr.rotation.x = side ? 0 : -.5; hr.rotation.z = side ? .5 : 0; }
      else { at(g, packG, IM.linen, side ? -hx * .5 : 0, .085, side ? 0 : .45); at(g, pilG, IM.pillow, side ? hx : 0, .085, hz).rotation.y = side ? PI / 2 : 0; }
      if (lv === "M") [-.28, .28].forEach(function (dx) { at(g, CY(.012, .012, tier.U - tier.M, 6), IM.chain, dx, (tier.U - tier.M) / 2, .9); });
      var pm = plate(n, t); var pp = at(g, new THREE.PlaneGeometry(.22, .11), pm, side ? -(bl - .3) / 2 + .05 : 0, .28, side ? -.32 : .93); if (side) pp.rotation.y = 0;
      var ov = at(g, side ? ovS : ovM, OV[st] || OV.free, 0, .075, 0); ov.visible = st !== "taken"; ov.renderOrder = 2;
      var pk = at(g, side ? psG : pmG, IM.pick, 0, .25, 0); pk.userData.n = n; IN.picks.push(pk);
      IN.grp[n] = g; IN.ov[n] = ov; IN.pos[n] = { x: x, y: y, z: z, cx: cx, side: side, t: t, lv: side ? "S" : lv, colI: colI };
    }
    e.g.add(ig); e.g.updateMatrixWorld(true); clearGlow();
    applyView(); go(IN.view, 2.6);
  };
  var SEATM = { CC: std(0x3d5a80, .6, 0, { map: TX.rexine }), EC: std(0x5a1c25, .6, 0, { map: TX.rexine }), "2S": std(0x2c4e8a, .55, 0, { map: TX.rexine }) }, seatFrame = std(0x2a2d33, .5, .5), headCover = std(0xf1efe8, .9), rack = std(0xb9bec4, .35, .7);
  var tray = std(0x3b3f46, .45, .2), sunM = new THREE.MeshBasicMaterial({ color: 0xffd79a, transparent: true, opacity: .16, blending: THREE.AdditiveBlending, depthWrite: false }), sunM2 = sunM.clone(), sunG = new THREE.PlaneGeometry(1.1, .8), sunG2 = new THREE.PlaneGeometry(1.4, .9);
  sunM2.opacity = .1;
  function RBX(w, h, d, rr) { var sh = new THREE.Shape(), a = w / 2 - rr, b = h / 2 - rr, q = Math.min(a, b) * .9; sh.moveTo(-a + q, -b); sh.lineTo(a - q, -b); sh.quadraticCurveTo(a, -b, a, -b + q); sh.lineTo(a, b - q); sh.quadraticCurveTo(a, b, a - q, b); sh.lineTo(-a + q, b); sh.quadraticCurveTo(-a, b, -a, b - q); sh.lineTo(-a, -b + q); sh.quadraticCurveTo(-a, -b, -a + q, -b);
    var gg = new THREE.ExtrudeGeometry(sh, { depth: Math.max(.01, d - 2 * rr), bevelEnabled: true, bevelThickness: rr, bevelSize: rr, bevelSegments: 3, curveSegments: 4 }); gg.translate(0, 0, -(d - 2 * rr) / 2); gg.computeVertexNormals(); return gg; }
  function signTex(word, icon) { var c = cv(256, 512), x = c.getContext("2d"); x.fillStyle = "#9aa0a6"; x.fillRect(0, 0, 256, 512); x.fillStyle = "#b9bec4"; x.fillRect(14, 14, 228, 484);
    x.fillStyle = "#1d3b6e"; x.fillRect(48, 70, 160, 150); x.fillStyle = "#fff"; x.textAlign = "center"; x.font = '700 30px "Archivo Narrow", sans-serif'; x.fillText(word, 128, 200);
    x.beginPath(); x.arc(128, 104, 16, 0, 7); x.fill(); x.fillRect(116, 124, 24, 42); if (icon) { x.fillRect(100, 130, 56, 8); }
    x.fillStyle = "#2a2c30"; x.fillRect(196, 250, 26, 10); x.fillStyle = "#c0392b"; x.fillRect(196, 270, 26, 12); x.fillStyle = "#fff"; x.font = '600 18px sans-serif'; x.fillText("VACANT", 128, 300); return ctex(c); }
  var VST = null, VBSM = null;
  function endWall(ig, s, PM, az) {
    if (s < 0) { at(ig, BX(CAP - .2, CEIL, W - .2), PM, -(L / 2 - CAP / 2), FLOOR + CEIL / 2, 0, true); return; }
    if (!VST) VST = { w: signTex("WESTERN", 0), i: signTex("INDIAN", 1), steel: std(0xc8ccd0, .25, .85), mirror: new THREE.MeshStandardMaterial({ color: col(0xdfe8ee), roughness: .02, metalness: 1 }), floor: std(0x55585c, .7, .1), led: glow(0xfff4e0, 1.2) };
    if (IN) IN.vz = az; az = 0; var x0 = L / 2 - CAP, hw = W / 2 - .1, dw = .55, g = new THREE.Group(); ig.add(g);
    // wall between the passenger area and the vestibule, with a doorway on the aisle
    var zl = az - dw, zr = az + dw; at(g, BX(.08, CEIL, zl + hw), PM, x0 + .04, FLOOR + CEIL / 2, (zl - hw) / 2); at(g, BX(.08, CEIL, hw - zr), PM, x0 + .04, FLOOR + CEIL / 2, (zr + hw) / 2); at(g, BX(.08, CEIL - 2.05, zr - zl), PM, x0 + .04, FLOOR + (CEIL + 2.05) / 2, az);
    at(g, BX(CAP - .1, .02, W - .2), VST.floor, x0 + CAP / 2, FLOOR + .03, 0);
    // two toilet cubicles, one each side, doors facing the middle
    [-1, 1].forEach(function (k) { var cz = k * (hw + .45) / 2 + k * .0, depth = hw - .45, cx = x0 + .12 + .55; at(g, BX(1.1, CEIL, depth), PM, cx, FLOOR + CEIL / 2, k * (.45 + depth / 2), true);
      var d = at(g, new THREE.PlaneGeometry(.62, 1.9), new THREE.MeshStandardMaterial({ map: k < 0 ? VST.w : VST.i, roughness: .5, metalness: .3 }), cx, FLOOR + .98, k * .449); d.rotation.y = k < 0 ? 0 : PI; });
    // washbasin and mirror on the cubicle end wall
    var bx = x0 + 1.25; at(g, BX(.04, .7, .5), VST.mirror, bx + .02, FLOOR + 1.45, -.62); at(g, BX(.34, .12, .46), VST.steel, bx + .17, FLOOR + .86, -.62); at(g, CY(.012, .012, .18, 6), VST.steel, bx + .1, FLOOR + 1.0, -.62);
    // gangway door at the very end and the two entrance doors
    var gd = at(g, new THREE.PlaneGeometry(.9, 1.95), doorMat, L / 2 - .12, FLOOR + 1, 0); gd.rotation.y = -PI / 2;
    [-1, 1].forEach(function (k) { var ed = at(g, new THREE.PlaneGeometry(.8, 1.95), doorMat, L / 2 - .62, FLOOR + 1, k * (W / 2 - .13)); ed.rotation.y = k > 0 ? PI : 0; at(g, BX(.04, 1.0, .04), VST.steel, L / 2 - .2, FLOOR + 1.1, k * (W / 2 - .2)); });
    at(g, BX(.6, .02, .2), VST.led, x0 + 1.2, FLOOR + CEIL - .03, 0);
    var lt = at(g, new THREE.PlaneGeometry(CAP - .5, (CAP - .5) / 4), new THREE.MeshBasicMaterial({ map: wcT }), x0 - .02, FLOOR + 2.3, az); lt.rotation.y = -PI / 2; lt.scale.set(.5, .5, 1);
    }
  var LANE = { 5: [-1.18, -.7, -.22, .7, 1.18], 4: [-1.08, -.56, .56, 1.08], 6: [-1.24, -.81, -.38, .38, .81, 1.24] };
  function enterChair(e, code, cls, map, view) {
    var c = CLS[cls], per = c.per, total = c.berths, rows = Math.ceil(total / per), pitch = (L - 2 * CAP) / rows, ig = new THREE.Group(), near = new THREE.Group(), roof = new THREE.Group(); ig.add(near); ig.add(roof);
    var icf = e.form === "icf", WM = icf ? IMI.wall : IM.wall, DM = icf ? IMI.dado : IM.dado, PM = icf ? IMI.part : IM.part, iz = W / 2 - .09, wy0 = .82, wy1 = 1.72, r = seed(code + cls);
    IN = { e: e, g: ig, near: near, roof: roof, cls: cls, per: per, nb: rows, bl: pitch, map: map, pk: {}, pos: {}, grp: {}, ov: {}, picks: [], sel: null, hov: null, fx: 0, visW: L + 4, view: view || "cut", seat: true, fans: [] };
    at(ig, BX(L - .2, .05, W - .16), IM.floor, 0, FLOOR, 0).receiveShadow = true;
    [-1, 1].forEach(function (s) { var p = s > 0 ? near : ig, z = s * iz;
      at(p, BX(L - .2, wy0, .05), DM, 0, FLOOR + wy0 / 2, z); at(p, BX(L - .2, CEIL - wy1, .05), WM, 0, FLOOR + (wy1 + CEIL) / 2, z);
      for (var k = 0; k <= rows; k++) { var bx = L / 2 - CAP - pitch * k; at(p, BX(pitch * .2, wy1 - wy0, .05), WM, bx, FLOOR + (wy0 + wy1) / 2, z); }
      for (var k2 = 0; k2 < rows; k2++) { var wx = L / 2 - CAP - pitch * (k2 + .5); at(p, new THREE.PlaneGeometry(pitch * .8, wy1 - wy0), IM.glass, wx, FLOOR + (wy0 + wy1) / 2, z + s * .01).rotation.y = s > 0 ? PI : 0;
        at(p, BX(pitch * .82, .05, .1), IM.frame, wx, FLOOR + wy0, z - s * .03); }
      at(roof, BX(L - 4.2, .05, .48), rack, 0, FLOOR + 1.98, s * 1.18); at(roof, BX(L - 4.2, .05, .05), rack, 0, FLOOR + 2.06, s * .95); });
    at(roof, BX(L - .2, .05, W - .16), WM, 0, FLOOR + CEIL, 0);
    [-.55, .55].forEach(function (z) { at(roof, BX(L - 4, .03, .1), IM.lampOn, 0, FLOOR + CEIL - .03, z); });
    [-1, 1].forEach(function (s) { endWall(ig, s, PM, 0);
      var dd = at(ig, new THREE.PlaneGeometry(.8, 1.95), doorMat, s * (L / 2 - CAP + .11), FLOOR + 1, 0); dd.rotation.y = s > 0 ? -PI / 2 : PI / 2; if (s > 0) dd.visible = false;
      var lt = at(ig, new THREE.PlaneGeometry(CAP - .5, (CAP - .5) / 4), new THREE.MeshBasicMaterial({ map: wcT }), s * (L / 2 - CAP / 2), FLOOR + CEIL + .02, 0); lt.rotation.x = -PI / 2; lt.rotation.z = PI / 2; });
    var sw = per === 6 ? .42 : per === 5 ? .46 : .52, cush = SEATM[cls], tall2 = cls !== "2S";
    var cG = RBX(.46, .13, sw, .045), bG = RBX(.1, tall2 ? .72 : .6, sw, .04), trayG = BX(.02, .3, sw * .78), trayD = BX(.3, .02, sw * .74), latch = BX(.025, .03, .05), hG = BX(.1, .2, sw * .82), fG = BX(.32, .38, sw * .5), aG = BX(.4, .05, .04), coverG = BX(.015, .16, sw * .7),
      ovG = BX(.66, 1.02, sw + .06), pkG = BX(.56, 1.0, sw + .04), torso = BX(.22, .5, .3), headG = new THREE.SphereGeometry(.1, 14, 10), hairG = new THREE.SphereGeometry(.105, 14, 8, 0, PI * 2, 0, PI * .55), legG = BX(.42, .12, .26);
    for (var n = 1; n <= total; n++) {
      var row = Math.ceil(n / per), k3 = (n - 1) % per, t = berthType(n, cls), x = L / 2 - CAP - pitch * (row - .5), z = LANE[per][k3], st = map[n];
      var g = new THREE.Group(); g.position.set(x, FLOOR, z); ig.add(g);
      at(g, fG, seatFrame, .02, .19, 0); at(g, cG, cush, 0, .44, 0, true);
      var bk = at(g, bG, cush, -.24, tall2 ? .86 : .8, 0, true); bk.rotation.z = tall2 ? .14 : .06;
      if (tall2) { at(g, hG, cush, -.31, 1.29, 0).rotation.z = .14; at(g, coverG, headCover, -.25, 1.25, 0).rotation.z = .14; }
      at(g, aG, seatFrame, -.02, .62, sw / 2);
      if (cls !== "2S") { if (r() < .2) { at(g, trayD, tray, -.47, .74, 0); } else { var tt = at(g, trayG, tray, -.31, .74, 0); tt.rotation.z = tall2 ? .14 : .06; at(g, latch, seatFrame, -.29, .9, 0).rotation.z = .14; } }
      if (st === "taken") { var cl = BLANK[Math.floor(r() * BLANK.length)]; at(g, torso, cl, -.12, .78, 0, true).rotation.z = .12; at(g, legG, cl, .12, .56, 0);
        var hd = at(g, headG, SKIN[Math.floor(r() * 3)], -.17, 1.15, 0); at(hd, hairG, IM.hair, -.01, .02, 0).rotation.z = .4; }
      var pp = at(g, new THREE.PlaneGeometry(.2, .1), plate(n, t), -.3, tall2 ? 1.06 : .96, 0); pp.rotation.y = -PI / 2;
      var ov = at(g, ovG, OV.free, -.07, .78, 0); ov.visible = false; ov.renderOrder = 2;
      var pk = at(g, pkG, IM.pick, -.05, .7, 0); pk.userData.n = n; IN.picks.push(pk);
      IN.grp[n] = g; IN.ov[n] = ov; IN.pos[n] = { x: x, y: FLOOR + .45, z: z, cx: x, side: false, t: t, lv: "L", colI: 0 };
    }
    for (var kw = 0; kw < rows; kw++) { var wx2 = L / 2 - CAP - pitch * (kw + .5); var sp = at(ig, sunG, sunM, wx2 + .25, FLOOR + .012, -.85); sp.rotation.x = -PI / 2; sp.rotation.z = .35;
      var sp2 = at(ig, sunG2, sunM2, wx2 + .1, FLOOR + 1.27, -iz + .03); }
    e.g.add(ig); e.g.updateMatrixWorld(true); clearGlow(); applyView(); go(IN.view, 2.6);
  }
  api.exitCoach = function () { api.stopDepart(); if (!IN) return; IN.e.g.remove(IN.g); IN.e.shell.visible = true; IN = null; tall.visible = true; coachLights.forEach(function (l) { l.intensity = 0; }); pickLight.intensity = 0; hideTip(); };
  var OVS = { pick: glow(0xff4a2a, 1.6, { transparent: true, opacity: .62, depthWrite: false }), hover: glow(0xFFD84A, 1.6, { transparent: true, opacity: .45, depthWrite: false }), no: glow(0x9aa0aa, .9, { transparent: true, opacity: .35, depthWrite: false }), free: OV.free };
  function ovMat(n) { var O = IN.seat ? OVS : OV; if (IN.pk[n]) return O.pick; if (IN.hov === n) return IN.map[n] === "free" ? O.hover : O.no; return O.free; }
  function ovVis(n) { var v = IN.view; if (v === "plat") return false; if (v === "pov" && n === IN.sel) return false; return !!IN.pk[n] || IN.hov === n; }
  function ovSet(n) { if (!IN || !n || !IN.ov[n]) return; IN.ov[n].material = ovMat(n); IN.ov[n].visible = IN.grp[n].visible && ovVis(n); }
  api.setPicked = function (list) { if (!IN) return; IN.pk = {}; (list || []).forEach(function (n) { IN.pk[n] = 1; }); applyView(); };
  function applyView() { if (!IN) return; var v = IN.view;
    IN.e.shell.visible = v === "plat"; IN.g.visible = v !== "plat"; IN.near.visible = v === "pov"; IN.roof.visible = v === "pov"; tall.visible = v !== "cut";
    for (var n in IN.grp) { var on = v !== "cut" || S.level === "all" || IN.pos[n].lv === S.level; IN.grp[n].visible = on; ovSet(+n); } }
  api.level = function (l) { S.level = l; applyView(); };
  api.setView = function (v, n) { if (!IN) return; IN.view = v; if (v === "pov") { if (n == null) n = IN.sel; if (n == null) return; povFor(n); } applyView(); go(v, v === "pov" ? 2.4 : 2); };
  api.select = function (n) { if (!IN) return; var old = IN.sel; IN.sel = n; if (old && IN.ov[old]) IN.ov[old].material = ovMat(old); applyView();
    var p = IN.pos[n]; IN.fx = p.cx; IN.visW = small ? 6.4 : 9.5;
    pickLight.position.copy(IN.e.g.localToWorld(new V(p.x, p.y + .9, p.z))); pickLight.intensity = IN.view === "cut" ? 2 : 0;
    if (IN.view === "pov") { povFor(n); go("pov", 1.6); } };
  api.snapPov = function (code, n, w, h) { if (!IN || IN.e !== find(code) || !IN.pos[n]) return null;
    var cv0 = renderer.domElement, sv = { lp: VIEW.lp, lt: VIEW.lt, yaw: VIEW.yaw, pitch: VIEW.pitch, fov: VIEW.fov }, sview = IN.view, out = null;
    try { povFor(n); var p = VIEW.lp.clone(), t = VIEW.lt.clone(); IN.e.g.localToWorld(p); IN.e.g.localToWorld(t); IN.view = "pov"; applyView();
      var cv = renderer.domElement, pr = renderer.getPixelRatio(), cssW = cv.width / pr, cssH = cv.height / pr, vw = Math.min(w, cssW, cssH * w / h), vh = vw * h / w, cam = new THREE.PerspectiveCamera(50, w / h, .05, 3000);
      cam.position.copy(p); cam.lookAt(t); cam.updateProjectionMatrix(); renderer.setViewport(0, 0, vw, vh); renderer.render(scene, cam);
      var c = document.createElement("canvas"); c.width = w; c.height = h;
      c.getContext("2d").drawImage(cv, 0, cv.height - vh * pr, vw * pr, vh * pr, 0, 0, w, h); out = c.toDataURL("image/jpeg", .85);
    } catch (e) { out = null; }
    VIEW.lp = sv.lp; VIEW.lt = sv.lt; VIEW.yaw = sv.yaw; VIEW.pitch = sv.pitch; VIEW.fov = sv.fov; IN.view = sview; applyView(); renderer.setViewport(0, 0, cv0.width / renderer.getPixelRatio(), cv0.height / renderer.getPixelRatio()); return out; };
  api.vestibule = function () { if (!IN) return; IN.view = "pov"; var az = IN.vz == null ? 0 : IN.vz; VIEW.lp = new V(L / 2 - CAP + .04, FLOOR + 1.6, 0); VIEW.lt = new V(L / 2, FLOOR + 1.3, 0); VIEW.yaw = 0; VIEW.pitch = 0; VIEW.fov = small ? 90 : 80; IN.sel = null; applyView(); go("pov", 2.4); };
  api.overview = function () { if (!IN) return; IN.fx = 0; IN.visW = L + 4; if (IN.view !== "cut") api.setView("cut"); };

  /* seat view */
  var VIEW = { p: new V(), t: new V(), lp: null, lt: null, yaw: 0, pitch: 0, fov: 62 };
  function povFor(n) { if (IN.seat) { var q = IN.pos[n]; VIEW.lp = new V(q.x - .06, FLOOR + 1.36, q.z); VIEW.lt = new V(q.x + 5, FLOOR + 1.05, q.z * .4); VIEW.yaw = 0; VIEW.pitch = 0; VIEW.fov = small ? 74 : 62; return; }
    var p = IN.pos[n], ox = p.colI === 0 ? p.cx - IN.bl / 2 + .36 : p.cx + IN.bl / 2 - .36, eye, tg;
    if (p.t === "LB") { var hy = IN.per === 8 ? FLOOR + 1.02 : FLOOR + 1.22; eye = new V(p.x, hy, -.42); tg = new V(ox, hy - .22, -.75); }
    else if (p.t === "MB") { eye = new V(p.x, p.y + .48, -.35); tg = new V(ox, p.y + .1, -.75); }
    else if (p.t === "UB") { eye = new V(p.x, p.y + .4, -.2); tg = new V(ox, p.y - .12, -.6); }
    else if (p.t === "SL") { eye = new V(p.cx + IN.bl / 2 - .45, p.y + .78, 1.15); tg = new V(p.cx - .2, FLOOR + 1.05, -1.0); }
    else { eye = new V(p.cx + IN.bl / 2 - .45, p.y + .42, 1.15); tg = new V(p.cx - .2, FLOOR + .9, -.8); }
    VIEW.lp = eye; VIEW.lt = tg; VIEW.yaw = 0; VIEW.pitch = 0; VIEW.fov = small ? 74 : 64; }

  /* ---------- ticket + arrival ---------- */
  var beam = new THREE.Group(); scene.add(beam); beam.visible = false;
  (function () { var bm = new THREE.MeshBasicMaterial({ color: col(0xF2B705).multiplyScalar(1.4), transparent: true, opacity: .16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
    at(beam, new THREE.CylinderGeometry(.7, .9, 9, 32, 1, true), bm, 0, PH + 4.5, 0);
    var ring = at(beam, new THREE.RingGeometry(.75, 1.0, 48), glow(0xF2B705, 2, { side: THREE.DoubleSide }), 0, PH + .02, 0); ring.rotation.x = -PI / 2; })();
  var TK = { x: 0 }, WK = { on: false, t: 0, x0: 0, x1: 0, board: null };
  function posBoard(rake, mine) { if (WK.board) { WK.board.parent.remove(WK.board); WK.board = null; } var n = rake.length, c = cv(64 * n + 40, 150), x = c.getContext("2d"); x.fillStyle = "#0b0b0d"; x.fillRect(0, 0, c.width, 150);
    x.fillStyle = "#ffb000"; x.font = '700 30px "Archivo Narrow", sans-serif'; x.fillText("COACH POSITION  ·  ENGINE END →", 20, 40); x.textAlign = "center";
    rake.forEach(function (cd, i) { var px = 20 + (n - 1 - i) * 64; if (cd === mine) { x.fillStyle = "#ffb000"; x.fillRect(px + 2, 58, 60, 72); x.fillStyle = "#0b0b0d"; } else x.fillStyle = "#ff5a1f"; x.font = '700 ' + (cd.length > 3 ? 20 : 28) + 'px "Archivo Narrow", sans-serif'; x.fillText(cd === "ENG" ? "ENG" : cd, px + 32, 104); x.font = '500 14px sans-serif'; x.fillText(String(i + 1).padStart(2, "0"), px + 32, 126); });
    var w = Math.min(14, (64 * n + 40) / 60), b = dblBoard(tall, ctex(c), w, w * 150 / c.width, 0, 6.2, P1[0] + 1.6, 0); b.children.forEach(function (m) { m.material = glow(0xffffff, 1.4, { map: m.material.map }); }); WK.board = b; return b; }
  api.walk = function (rake, mine, cb) { WK.cb = cb || null; if (!T) return; var b = posBoard(rake, mine), dirn = TK.x > 0 ? -1 : 1, sx = TK.x + dirn * 46; sx = Math.max(-CAN + 10, Math.min(CAN - 10, sx)); b.position.x = sx + dirn * -3; WK.x0 = sx; WK.x1 = TK.x - Math.sign(TK.x - sx) * 3.5; WK.t = 0; WK.on = true; go("walk", 1.6); };
  api.ticket = function (code, bay, nb) { api.exitCoach(); clearGlow(); var e = find(code); if (!e) return;
    var end = bay <= nb / 2 ? 1 : -1; TK.x = e.g.position.x + end * (L / 2 - .85); beam.position.set(TK.x, 0, P1[0] + 1.2); beam.visible = true;
    glowing.push(e); glowCol.copy(col(0xF2B705)); tag("Stand here for " + code, beam, new V(0, PH + 3.3, 0), true); go("ticket", 3); };
  var arr = { on: false, t: 0, from: -480, dur: 9, cb: null }, dep = { on: false, v: 0, x0: 0, run: false };
  api.depart = function () { if (!T) return; if (!dep.run) dep.x0 = trainG.position.x; dep.on = true; dep.run = true; dep.v = 0; signal(true); };
  api.stopDepart = function () { if (!dep.run) return; dep.on = false; dep.run = false; trainG.position.x = dep.x0; signal(false); };
  api.replay = function (cb) { signal(false); trainG.position.x = arr.from; arr.on = true; arr.t = 0; arr.dur = reduce ? .01 : 11; arr.cb = cb || null; };

  /* ---------- camera director ---------- */
  var D = { mode: "intro", p: new V(), t: new V(), fov: 38, fp: new V(), ft: new V(), ff: 38, k: 1, dur: 1, arc: 0 };
  var off = { x: 0, y: 0, tx: 0, ty: 0 }, free = { l: 0, t: 0, r: innerWidth, b: innerHeight };
  api.setFree = function (f) { free = f; off.tx = innerWidth / 2 - (f.l + f.r) / 2; off.ty = innerHeight / 2 - (f.t + f.b) / 2; };
  function ease(x) { return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  var time = 0, sph = new THREE.Spherical();
  function desired(m) {
    var o = { p: new V(), t: new V(), fov: 38 }, dr = reduce ? 0 : 1, fw = Math.max(200, free.r - free.l), fh = Math.max(200, free.b - free.t), asp = fw / fh;
    if (m === "intro") { var ex = T ? XI(0, T.n) + 38 : 60; o.p.set(ex, PH + 1.7, P1[0] + 2.4); o.t.set(trainG.position.x + (T ? XI(0, T.n) : 0) + 4, 2.6, 0); o.fov = 42; }
    else if (m === "search") { var a = PI + .3 + Math.sin(time * .04) * .45 * dr; o.t.set(0, 3, 0); o.p.set(Math.sin(a) * 90, 48 + Math.sin(time * .1) * 3 * dr, Math.cos(a) * 80); o.fov = 34; }
    else if (m === "trains") { var tx = trainG.position.x + focusX + Math.sin(time * .12) * 3 * dr; o.t.set(tx + 4, 2.9, 0); o.p.set(tx - 16, PH + 1.75, P2[1] - .9); o.fov = 46; }
    else if (m === "cut" && IN) { var fov = 40, d = IN.visW / (2 * Math.tan(fov * PI / 360) * asp); d = Math.max(7, Math.min(46, d)); var c = IN.e.g.localToWorld(new V(IN.fx, FLOOR + .9, -.25));
      o.t.copy(c); o.p.set(c.x + Math.sin(time * .15) * .4 * dr, c.y + d * .83, c.z + d * .56); o.fov = fov; }
    else if (m === "plat" && IN) { var cc = IN.e.g.localToWorld(new V(IN.fx, 0, 0)); o.t.set(cc.x + 3, Y0 + 1.6, 1.2); o.p.set(cc.x - 9 + Math.sin(time * .12) * dr, PH + 1.7, P1[0] + 3.2); o.fov = 48; }
    else if (m === "pov" && IN && VIEW.lp) { VIEW.p.copy(VIEW.lp); IN.e.g.localToWorld(VIEW.p); VIEW.t.copy(VIEW.lt); IN.e.g.localToWorld(VIEW.t); v1.subVectors(VIEW.t, VIEW.p); sph.setFromVector3(v1); sph.theta += VIEW.yaw; sph.phi = Math.max(.35, Math.min(2.8, sph.phi - VIEW.pitch)); v1.setFromSpherical(sph);
      o.p.copy(VIEW.p); o.p.y += Math.sin(time * 1.3) * .004 * dr; o.t.copy(VIEW.p).add(v1); o.fov = VIEW.fov; }
    else if (m === "station") { var sa = Math.sin(time * .05) * dr; o.t.set(-6 + sa * 10, 11, P1[1] + 4); o.p.set(-72 + sa * 14, 19, -44); o.fov = 44; }
    else if (m === "walk") { var wx = WK.x0 + (WK.x1 - WK.x0) * (WK.t < 0 ? 0 : WK.t), wd = Math.sign(WK.x1 - WK.x0) || 1; o.p.set(wx, PH + 1.65 + Math.abs(Math.sin(time * 5.5)) * .03 * dr, P1[0] + 3.4); o.t.set(wx + wd * 8, PH + (WK.t < .08 ? 4.2 : 1.5), P1[0] + 1.4); o.fov = 58; }
    else if (m === "ticket") { var x = TK.x; o.t.set(x + 3, 2.6, 1.0); o.p.set(x - 12 + Math.sin(time * .1) * 1.2 * dr, PH + 2.35, P1[0] + 2.6); o.fov = 46; }
    else { o.t.set(0, 2, 0); o.p.set(40, 20, -60); }
    return o;
  }
  function go(m, dur) { D.fp.copy(D.p); D.ft.copy(D.t); D.ff = D.fov; D.mode = m; D.k = 0; D.dur = reduce ? .01 : (dur || 2.2); var d = desired(m); var dist = D.fp.distanceTo(d.p);
    D.arc = Math.min(dist * .12, 16); if (m === "pov" || m === "plat" || dist < 4) D.arc = Math.min(D.arc, 1.2); }
  api.mode = function (m) { if (m !== "ticket") { beam.visible = false; signal(false); } if (m === "search" || m === "trains") api.exitCoach(); if (m === "search") clearGlow(); go(m, m === "search" ? 3 : 2.4); };
  function stepCam(dt) { var d = desired(D.mode); if (D.k < 1) { D.k = Math.min(1, D.k + dt / D.dur); var w = ease(D.k); D.p.lerpVectors(D.fp, d.p, w); D.p.y += Math.sin(PI * w) * D.arc; D.t.lerpVectors(D.ft, d.t, w); D.fov = D.ff + (d.fov - D.ff) * w; }
    else { var a = 1 - Math.exp(-dt * (D.mode === "pov" ? 9 : 3.5)); D.p.lerp(d.p, a); D.t.lerp(d.t, a); D.fov += (d.fov - D.fov) * a; }
    camera.position.copy(D.p); camera.lookAt(D.t); camera.fov = D.fov; }

  /* ---------- post ---------- */
  var composer = null, finalPass = null;
  try { if (!lite && THREE.EffectComposer && THREE.UnrealBloomPass && THREE.ShaderPass) {
    composer = new THREE.EffectComposer(renderer); composer.addPass(new THREE.RenderPass(scene, camera));
    composer.addPass(new THREE.UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), .55, .5, .88));
    finalPass = new THREE.ShaderPass({ uniforms: { tDiffuse: { value: null }, t: { value: 0 } }, vertexShader: "varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: "uniform sampler2D tDiffuse;uniform float t;varying vec2 vUv;void main(){vec3 c=max(texture2D(tDiffuse,vUv).rgb,vec3(0.));vec3 s=mix(pow(c,vec3(.41666))*1.055-.055,c*12.92,step(c,vec3(.0031308)));float v=smoothstep(1.,.3,length((vUv-.5)*vec2(1.15,1.)));s*=mix(.62,1.,v);float n=fract(sin(dot(vUv*vec2(1271.3,917.7)+t,vec2(12.9898,78.233)))*43758.5453);s+=(n-.5)*.026;gl_FragColor=vec4(s,1.);}" });
    composer.addPass(finalPass); } } catch (e) { composer = null; }

  /* ---------- input ---------- */
  var ray = new THREE.Raycaster(), ptr = new THREE.Vector2(), hoverDirty = false, down = null, tip = document.getElementById("tip"), lastEv = null;
  function hideTip() { tip.hidden = true; if (IN && IN.hov) { var h = IN.hov; IN.hov = null; ovSet(h); } canvas.style.cursor = ""; }
  function pickAt(cx, cy) { if (!IN || IN.view === "plat") return null; var rc = canvas.getBoundingClientRect(); ptr.set((cx - rc.left) / rc.width * 2 - 1, -(cy - rc.top) / rc.height * 2 + 1); ray.setFromCamera(ptr, camera);
    var list = IN.picks.filter(function (p) { return IN.grp[p.userData.n].visible; }); var h = ray.intersectObjects(list, false); return h.length ? h[0].object.userData.n : null; }
  canvas.addEventListener("pointerdown", function (e) { down = { x: e.clientX, y: e.clientY, fx: IN ? IN.fx : 0, yaw: VIEW.yaw, pitch: VIEW.pitch, moved: false }; try { canvas.setPointerCapture(e.pointerId); } catch (_) { } });
  canvas.addEventListener("pointermove", function (e) { lastEv = e;
    if (down && IN) { var dx = e.clientX - down.x, dy = e.clientY - down.y; if (Math.abs(dx) > 6 || Math.abs(dy) > 6) down.moved = true;
      if (down.moved) { if (IN.view === "pov" && D.mode === "pov") { VIEW.yaw = down.yaw - dx * .005; VIEW.pitch = Math.max(-1, Math.min(1, down.pitch + dy * .004)); }
        else { var wpp = (IN.view === "plat" ? 14 : IN.visW) / Math.max(200, free.r - free.l); IN.fx = Math.max(-L / 2 + 2, Math.min(L / 2 - 2, down.fx - dx * wpp * (IN.view === "plat" ? -1 : 1) * -1)); }
        hideTip(); return; } }
    if (e.pointerType === "mouse") hoverDirty = true; });
  canvas.addEventListener("pointerup", function (e) { var d = down; down = null; if (!d || d.moved || !IN) return; var n = pickAt(e.clientX, e.clientY); if (n && IN.map[n] === "free" && api.onPick) api.onPick(n); });
  canvas.addEventListener("pointerleave", hideTip);
  canvas.addEventListener("wheel", function (e) { if (!IN) return; e.preventDefault();
    if (IN.view === "pov") { VIEW.fov = Math.max(38, Math.min(86, VIEW.fov + e.deltaY * .04)); return; }
    if (IN.view === "plat" || Math.abs(e.deltaX) > Math.abs(e.deltaY)) IN.fx = Math.max(-L / 2 + 2, Math.min(L / 2 - 2, IN.fx + (e.deltaX || e.deltaY) * .02));
    else IN.visW = Math.max(4.5, Math.min(L + 6, IN.visW * Math.exp(e.deltaY * .0012))); }, { passive: false });
  function hover() { hoverDirty = false; if (!IN || !lastEv || down) return; var n = pickAt(lastEv.clientX, lastEv.clientY);
    if (n !== IN.hov) { var o = IN.hov; IN.hov = n; ovSet(o); ovSet(n); }
    if (!n) { tip.hidden = true; canvas.style.cursor = IN.view === "pov" ? "grab" : ""; return; } var st = IN.map[n]; tip.textContent = "";
    tip.appendChild(document.createTextNode((IN.seat ? "Seat " : "Berth ") + n + " · " + TYPE_NAME[berthType(n, IN.cls)] + " ")); var sp = document.createElement("span"); sp.textContent = st === "free" ? (IN.pk[n] ? "yours · click to drop" : IN.view === "pov" ? "free · click to sit here" : "free · click to take") : st === "held" ? "held for seniors and women" : "taken"; tip.appendChild(sp);
    tip.style.left = lastEv.clientX + "px"; tip.style.top = lastEv.clientY + "px"; tip.hidden = false; canvas.style.cursor = st === "free" ? "pointer" : "not-allowed"; }

  /* ---------- loop ---------- */
  var readyCb = null, frames = 0, tv = new V();
  api.ready = function (cb) { readyCb = cb; };
  function resize() { var w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; if (composer) composer.setSize(w, h); }
  addEventListener("resize", resize); resize();
  var clock = new THREE.Clock();
  /* frame budget: full 60 fps, lite 30, and 10 while a form screen covers the view; auto mode steps down to lite if frames are slow */
  var lastF = 0, idle = false, probe = { n: 0, t: 0 }, canAuto = X.q === "auto";
  api.setIdle = function (v) { idle = !!v; };
  function goLite() { if (lite) return; lite = true; renderer.setPixelRatio(1); composer = null; finalPass = null; renderer.shadowMap.enabled = false;
    scene.traverse(function (o) { if (o.material) [].concat(o.material).forEach(function (m) { m.needsUpdate = true; }); }); resize(); if (X.onLite) X.onLite(); }
  api.goLite = goLite;
  function loop() { requestAnimationFrame(loop); var now = performance.now(), cap = idle ? 100 : lite ? 32 : 0; if (cap && now - lastF < cap - 2) return; lastF = now;
    var raw = clock.getDelta(), dt = Math.min(raw, .1); time += dt;
    if (canAuto && !lite && frames > 30 && document.visibilityState === "visible" && !idle) { probe.n++; probe.t += raw; if (probe.n === 120) { canAuto = false; if (probe.t / probe.n > 1 / 28) goLite(); } }
    if (arr.on) { arr.t += dt / arr.dur; var e = 1 - Math.pow(1 - Math.min(arr.t, 1), 3), nx = arr.from * (1 - e), dx = nx - trainG.position.x; trainG.position.x = nx; if (T) T.wheels.forEach(function (w) { w.rotation.z -= dx / .46; });
      if (arr.t >= 1) { arr.on = false; if (D.mode === "intro") go("search", 5); if (D.mode === "ticket") signal(true); if (arr.cb) { var cb = arr.cb; arr.cb = null; cb(); } } }
    if (dep.on) { dep.v = Math.min(dep.v + dt * (reduce ? .5 : .9), reduce ? 8 : 24); var ddx = dep.v * dt, room = 420 - (trainG.position.x - dep.x0); if (room <= 0) dep.on = false; else { ddx = Math.min(ddx, room); trainG.position.x += ddx; if (T) T.wheels.forEach(function (w) { w.rotation.z -= ddx / .46; }); } }
    if (WK.on && D.mode === "walk") { WK.t = Math.min(1, WK.t + dt / (reduce ? .1 : (WK.t < .08 ? 18 : 9))); if (WK.t >= 1) { WK.on = false; if (WK.cb) { var wc = WK.cb; WK.cb = null; wc(); } else go("ticket", 2); } }
    var gi = .3 + .16 * Math.sin(time * 3); glowing.forEach(function (e) { e.bodyM.emissive.copy(glowCol).multiplyScalar(gi); });
    if (!reduce && tall.visible) spinFans(time); if (IN && IN.fans && IN.view === "pov" && !reduce) IN.fans.forEach(function (f, i) { f.rotation.y = time * (7 + (i % 3)); });
    off.x += (off.tx - off.x) * Math.min(1, dt * 4); off.y += (off.ty - off.y) * Math.min(1, dt * 4);
    stepCam(dt); camera.setViewOffset(innerWidth, innerHeight, off.x, off.y, innerWidth, innerHeight);
    var base = Math.round(D.t.x / 12) * 12; lamps.forEach(function (l, i) { l.position.x = Math.max(-CAN, Math.min(CAN, base + (i % 3 - 1) * 12)); });
    if (IN && IN.view !== "plat") { var fx = IN.view === "pov" ? IN.e.g.worldToLocal(v1.copy(D.p)).x : IN.fx, bi = Math.max(0, Math.min(IN.nb - 1, Math.floor((L / 2 - CAP - fx) / IN.bl))), bc = L / 2 - CAP - IN.bl * (bi + .5);
      coachLights.forEach(function (l, i) { l.position.copy(IN.e.g.localToWorld(v2.set(bc + (i - 1) * IN.bl + (i === 1 ? IN.bl / 2 : 0), FLOOR + CEIL - .12, .62))); l.intensity = IN.view === "pov" ? .55 : 1.0; l.distance = IN.view === "pov" ? 6 : 9; }); }
    else coachLights.forEach(function (l) { l.intensity = 0; });
    tv.set(Math.round(D.t.x / 8) * 8, 0, Math.round(D.t.z / 8) * 8); sun.target.position.copy(tv); sun.position.set(tv.x - 70, 42 + dayK * 70, tv.z - 58);
    if (rainG.visible) { rainG.position.set(D.p.x, 0, D.p.z); var fall = dt * 26; for (var q = 0; q < RN; q++) { var o6 = q * 6, ny = rainPos[o6 + 1] - fall; if (ny < 0) ny += 30; rainPos[o6 + 1] = ny; rainPos[o6 + 4] = ny - 1.4; } rainGeo.attributes.position.needsUpdate = true; }
    if (hoverDirty) hover();
    for (var i = 0; i < tags.length; i++) { var t = tags[i]; t.obj.updateMatrixWorld(); var v = t.obj.localToWorld(t.local.clone()).project(camera), vis = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1; t.el.style.display = vis ? "" : "none";
      if (vis) t.el.style.transform = "translate(" + ((v.x + 1) / 2 * innerWidth).toFixed(1) + "px," + ((1 - v.y) / 2 * innerHeight).toFixed(1) + "px) translate(-50%,calc(-100% - 14px))"; }
    if (finalPass) finalPass.uniforms.t.value = time % 10;
    if (composer) composer.render(dt); else renderer.render(scene, camera);
    if (++frames === 2 && readyCb) { var rc = readyCb; readyCb = null; rc(); } }
  api.start = function (rake, meta) { api.setRake(rake, meta); var d = desired(reduce ? "search" : "intro"); D.p.copy(d.p); D.t.copy(d.t);
    if (!reduce) { D.mode = "intro"; arr.on = true; arr.t = 0; arr.dur = 9; trainG.position.x = arr.from; } else D.mode = "search"; loop(); };
  return api;
};
