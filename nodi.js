// Nodi: an original jelly bunny. The body is a signed distance field turned into one smooth mesh,
// so ears, head and feet melt together like real jelly.
if (window.THREE) try {
const T = THREE, { look, flavors } = window.nodi, stage = document.getElementById('stage');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const V = (x, y, z) => new T.Vector3(x, y, z);

// ---- shape ----
const len = Math.hypot;
const ell = (x, y, z, cx, cy, cz, a, b, c) => { x -= cx; y -= cy; z -= cz;
  const k = len(x / a, y / b, z / c), m = len(x / a / a, y / b / b, z / c / c); return m ? k * (k - 1) / m : -Math.min(a, b, c); };
const cone = (x, y, z, p, q) => { const dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2];
  const t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (y - p[1]) * dy + (z - p[2]) * dz) / (dx * dx + dy * dy + dz * dz)));
  return len(x - p[0] - dx * t, y - p[1] - dy * t, (z - p[2] - dz * t) * 1.25) - (p[3] + (q[3] - p[3]) * t); };
const mix = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k / 4; };
const UP = [[.42, 1.9, 0, .2], [.5, 2.55, -.04, .27], [.56, 3.0, -.06, .23]];
const FLOP = [[.55, 1.9, 0, .2], [1.08, 2.2, 0, .24], [1.42, 1.5, .06, .3]];
const FOLD = [[.42, 1.9, 0, .2], [.62, 2.6, 0, .24], [1.12, 2.36, .12, .25]];
const ears = { up: [UP, UP], floppy: [FLOP, FLOP], folded: [UP, FOLD] };
const torso = (x, y, z) => mix(ell(x, y, z, 0, .5, 0, 1.24, .52, 1.06), ell(x, y, z, 0, 1.25, 0, 1.06, .9, .92), .4);
const bunny = kind => (x, y, z) => {
  let d = torso(x, y, z);
  const e = ears[kind][x < 0 ? 0 : 1], ax = Math.abs(x);
  d = mix(d, Math.min(cone(ax, y, z, e[0], e[1]), cone(ax, y, z, e[1], e[2])), .22);
  d = mix(d, ell(ax, y, z, .48, .2, .98, .27, .2, .3), .14);
  return mix(d, ell(x, y, z, 0, .55, -1.12, .3, .3, .3), .12);
};

function mesh(f, lo, hi, h) { // naive surface nets
  const n = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / h) + 1), [X, Y, Z] = n, at = (i, j, k) => i + X * (j + Y * k);
  const v = new Float32Array(X * Y * Z), id = new Int32Array(X * Y * Z).fill(-1), P = [], N = [], I = [];
  for (let k = 0; k < Z; k++) for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) v[at(i, j, k)] = f(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h);
  const e = .012, grad = (x, y, z) => { const a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e), l = len(a, b, c) || 1; return [a / l, b / l, c / l]; };
  for (let k = 0; k < Z - 1; k++) for (let j = 0; j < Y - 1; j++) for (let i = 0; i < X - 1; i++) {
    let c = 0, s = [0, 0, 0];
    for (let a = 0; a < 8; a++) for (let b = 1; b < 8; b <<= 1) if (!(a & b)) {
      const p = [a & 1, a >> 1 & 1, a >> 2], q = a | b, r = [q & 1, q >> 1 & 1, q >> 2];
      const u = v[at(i + p[0], j + p[1], k + p[2])], w = v[at(i + r[0], j + r[1], k + r[2])];
      if (u < 0 !== w < 0) { const t = u / (u - w); c++; for (let m = 0; m < 3; m++) s[m] += p[m] + (r[m] - p[m]) * t; }
    }
    if (!c) continue;
    let p = [lo[0] + (i + s[0] / c) * h, lo[1] + (j + s[1] / c) * h, lo[2] + (k + s[2] / c) * h];
    for (let m = 0; m < 2; m++) { const g = grad(...p), d = f(...p) * .8; p = p.map((x, q) => x - g[q] * d); }
    id[at(i, j, k)] = P.length / 3; P.push(...p); N.push(...grad(...p));
  }
  const step = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  for (let k = 1; k < Z - 1; k++) for (let j = 1; j < Y - 1; j++) for (let i = 1; i < X - 1; i++) for (let a = 0; a < 3; a++) {
    const s = step[a], b = step[(a + 1) % 3], c = step[(a + 2) % 3], in0 = v[at(i, j, k)] < 0;
    if (in0 === v[at(i + s[0], j + s[1], k + s[2])] < 0) continue;
    const q = [id[at(i, j, k)], id[at(i - b[0], j - b[1], k - b[2])], id[at(i - b[0] - c[0], j - b[1] - c[1], k - b[2] - c[2])], id[at(i - c[0], j - c[1], k - c[2])]];
    if (q.includes(-1)) continue; if (!in0) q.reverse();
    I.push(q[0], q[1], q[2], q[0], q[2], q[3]);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
}

// ---- scene ----
const gl = new T.WebGLRenderer({ antialias: true });
gl.setPixelRatio(Math.min(devicePixelRatio, 1.75));
const scene = new T.Scene(), cam = new T.PerspectiveCamera(26, 1, .1, 50);
scene.background = new T.Color('#fff');
{ // soft studio lights, baked into reflections
  const s = new T.Scene(); s.background = new T.Color('#f4f7ff');
  const box = (x, y, z, w, h, c, i) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  box(-5, 5, 5, 3, 4.5, '#fff', 9); box(6, 3, 2, 1.4, 5, '#fff', 5); box(0, 8, -2, 6, 3, '#fff', 3); box(0, -5, 0, 14, 14, '#dfe6ff', .9);
  const p = new T.PMREMGenerator(gl); scene.environment = p.fromScene(s, .02).texture;
}
const sun = new T.DirectionalLight('#fff', 1.6); sun.position.set(-4, 6, 5); scene.add(sun);
// transparent: true keeps faces and outfits out of the jelly's refraction, so they leave no ghost image
const mat = (c, r = .35) => new T.MeshStandardMaterial({ color: c, roughness: r, transparent: true });
const ink = mat('#2a2150', .15), white = new T.MeshBasicMaterial({ color: '#fff', transparent: true }), pink = mat('#ff7d9c', .6), red = mat('#f27f9a', .3), milk = mat('#fff3ec', .4);
const add = (g, geo, m, p, s) => { const o = new T.Mesh(geo, m); if (p) o.position.set(...p); if (s) o.scale.set(...s); g.add(o); return o; };
const ball = new T.SphereGeometry(1, 28, 20);

const world = new T.Group(), body = new T.Group(); body.matrixAutoUpdate = false; world.add(body); scene.add(world);
const shade = add(scene, new T.CircleGeometry(1, 48), new T.MeshBasicMaterial({ color: '#e9ebf6' }), [.08, -.01, .05], [1.45, 1.3, 1]); shade.rotation.x = -Math.PI / 2;

const uni = { t: { value: 0 }, amp: { value: 0 }, sway: { value: 0 } };
const jelly = new T.MeshPhysicalMaterial({ transmission: 1, roughness: .02, thickness: .7, ior: 1.16, clearcoat: 1, clearcoatRoughness: .04, attenuationDistance: 1.1, envMapIntensity: 1 });
jelly.onBeforeCompile = s => { Object.assign(s.uniforms, uni);
  s.vertexShader = 'uniform float t,amp,sway;\n' + s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + normal * amp * sin(position.y * 7. - t * 16.);
  float up = max(0., abs(position.x) > .3 ? position.y - 1.95 : 0.); transformed.x += sway * up * up * .5;`); };
const skin = add(body, new T.BufferGeometry(), jelly);

// the neural network inside
const net = new T.Group(); body.add(net); const nodes = [], wire = new T.MeshBasicMaterial({ color: '#eaf6ff' });
const layers = [3, 4, 4, 2].map((n, l) => Array.from({ length: n }, (_, i) => V(-.69 + l * .46, .72 + (i - (n - 1) / 2) * .29, .1 + (l % 2) * .14)));
layers.forEach((L, l) => { L.forEach(p => { const o = add(net, ball, new T.MeshBasicMaterial({ color: '#fff' }), p.toArray()); nodes.push([o, l]);
  (layers[l + 1] || []).forEach(q => { const d = q.clone().sub(p), w = add(net, new T.CylinderGeometry(.017, .017, d.length(), 5), wire, p.clone().addScaledVector(d, .5).toArray()); w.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); }); }); });

// ---- face and outfit ----
let face = new T.Group(), wear = new T.Group(), eyes = [], shape; body.add(face, wear);
const front = (x, y, out = 0) => { let z = 1.6; for (let i = 0; i < 40; i++) z -= torso(x, y, z) * .8; return V(x, y, z + out); };
const line = (pts, r = .026) => { const m = add(face, new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => front(p[0], p[1], .012))), 28, r, 8), ink); for (const p of [pts[0], pts.at(-1)]) add(face, ball, ink, front(p[0], p[1], .012).toArray(), [r, r, r]); return m; };
const arc = (cx, cy, w, h) => Array.from({ length: 9 }, (_, i) => { const a = i / 8; return [cx - w + 2 * w * a, cy + h * (1 - (2 * a - 1) ** 2)]; });
const EY = 1.4, EX = .4;
function drawFace() {
  face.clear(); eyes = []; const m = look.mood;
  for (const s of [-1, 1]) {
    if (m === 'sleepy') line(arc(s * EX, EY, .13, -.08), .03);
    else { const e = new T.Group(), p = front(s * EX, EY, -.02), k = m === 'surprised' ? 1.2 : 1; e.position.copy(p); e.userData = p; face.add(e); eyes.push(e);
      add(e, ball, ink, [0, 0, 0], [.115 * k, .14 * k, .08]); add(e, ball, white, [-.035, .05, .07], [.036, .042, .02]); add(e, ball, white, [.04, -.045, .068], [.018, .02, .012]); }
    if (m === 'focused') line([[s * .27, EY + .2], [s * .4, EY + .25], [s * .53, EY + .27]], .024);
    const c = front(s * .64, EY - .19, .005), b = add(face, ball, pink, c.toArray(), [.125, .075, .02]); b.lookAt(c.x * 2.2, c.y, c.z * 2.2);
  }
  if (m === 'surprised') { const c = front(0, EY - .2, .01); add(face, ball, ink, c.toArray(), [.065, .085, .03]); }
  else if (m === 'focused') line([[-.07, EY - .17], [0, EY - .165], [.07, EY - .17]]);
  else { line(arc(-.065, EY - .13, .065, -.065)); line(arc(.065, EY - .13, .065, -.065)); }
}
function drawWear() {
  wear.clear(); const w = look.wearing, g = wear;
  if (w === 'bow') { const b = new T.Group(); b.position.set(-.5, 2.02, .42); b.rotation.set(-.35, -.2, .25); g.add(b);
    for (const s of [-1, 1]) { const o = add(b, ball, red, [s * .23, 0, 0], [.22, .17, .1]); o.rotation.z = s * .35; const t = add(b, ball, red, [s * .11, -.2, -.02], [.06, .16, .04]); t.rotation.z = s * .4; } add(b, ball, milk, [0, 0, .06], [.09, .1, .09]); }
  if (w === 'headphones') { const a = add(g, new T.TorusGeometry(1.13, .06, 12, 48, Math.PI), ink, [0, 1.3, .1]); a.scale.y = .93;
    for (const s of [-1, 1]) { const c = add(g, new T.CylinderGeometry(.3, .33, .2, 32), red, [s * 1.13, 1.28, .1]); c.rotation.z = -s * Math.PI / 2; add(g, ball, milk, [s * 1.23, 1.28, .1], [.05, .17, .17]); } }
  if (w === 'glasses') { for (const s of [-1, 1]) { const p = front(s * EX, EY, .1), r = add(g, new T.TorusGeometry(.25, .028, 12, 40), red, p.toArray()); r.rotation.y = s * .3;
      const t = add(g, new T.TubeGeometry(new T.CatmullRomCurve3([V(s * .64, EY + .03, p.z - .08), V(s * .81, EY + .05, .62), V(s * 1.05, EY + .04, .1)]), 16, .024, 8), red); }
    const y = EY + .05, z = front(0, y, .13).z; add(g, new T.TubeGeometry(new T.CatmullRomCurve3([V(-.16, y, z), V(0, y + .04, z + .02), V(.16, y, z)]), 10, .026, 8), red); }
  if (w === 'cap') { const c = new T.Group(); c.position.set(0, 2.17, .08); c.rotation.set(.12, 0, -.06); g.add(c);
    add(c, new T.CylinderGeometry(.36, .42, .24, 32), ink); const b = add(c, new T.BoxGeometry(1.0, .06, 1.0), ink, [0, .15, 0]); b.rotation.y = Math.PI / 4; add(c, ball, red, [0, .2, 0], [.05, .04, .05]);
    add(c, new T.TubeGeometry(new T.CatmullRomCurve3([V(0, .2, 0), V(.25, .2, .25), V(.36, .17, .36), V(.38, -.08, .38)]), 20, .018, 6), red); add(c, new T.ConeGeometry(.06, .2, 12), red, [.38, -.15, .38]); }
}
// ---- stickers: small patches that bend to fit the surface and move with the jelly ----
const stickers = {}, patches = new T.Group(), ray = new T.Raycaster(); body.add(patches);
function slope(f, p) { const e = .012, g = V(f(p.x + e, p.y, p.z) - f(p.x - e, p.y, p.z), f(p.x, p.y + e, p.z) - f(p.x, p.y - e, p.z), f(p.x, p.y, p.z + e) - f(p.x, p.y, p.z - e)); return g.normalize(); }
function settle(f, p) { for (let i = 0; i < 5; i++) p.addScaledVector(slope(f, p), -f(p.x, p.y, p.z) * .8); return p; }
function bend(s) {
  const f = bunny(look.ears), c = settle(f, V(...s.at)), up = slope(f, c), side = V(0, 1, 0).cross(up);
  if (side.length() < .2) side.set(1, 0, 0); side.normalize(); side.applyAxisAngle(up, s.roll);
  const over = up.clone().cross(side), g = new T.PlaneGeometry(.58, .58, 10, 10), a = g.attributes.position;
  for (let i = 0; i < a.count; i++) { const p = settle(f, c.clone().addScaledVector(side, a.getX(i)).addScaledVector(over, a.getY(i)).addScaledVector(up, .02));
    p.addScaledVector(slope(f, p), .018 + s.lift); a.setXYZ(i, p.x, p.y, p.z); }
  g.computeBoundingSphere(); s.o.geometry.dispose(); s.o.geometry = g;
}
let lift = 0;
function place(id, svg, [x, y, z, roll]) {
  unstick(id);
  const m = new T.MeshBasicMaterial({ transparent: true, alphaTest: .03, visible: false }), s = stickers[id] = { at: [x, y, z], roll, lift: (lift = (lift + 1) % 16) * .003, o: new T.Mesh(new T.BufferGeometry(), m) };
  const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = c.height = 192; c.getContext('2d').drawImage(im, 0, 0, 192, 192);
    m.map = new T.CanvasTexture(c); m.map.colorSpace = T.SRGBColorSpace; m.map.anisotropy = 4; m.visible = true; m.needsUpdate = true; wake(); };
  im.src = 'data:image/svg+xml,' + encodeURIComponent(svg);
  s.o.userData.id = id; bend(s); patches.add(s.o); wake(); return [x, y, z, roll];
}
function unstick(id) { const s = stickers[id]; if (!s) return; patches.remove(s.o); s.o.geometry.dispose(); s.o.material.map?.dispose(); s.o.material.dispose(); delete stickers[id]; wake(); }
function hit(things, x, y) { const r = stage.getBoundingClientRect(); ray.setFromCamera(new T.Vector2((x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2), cam); return ray.intersectObjects(things, false)[0]; }
const tilt = () => (Math.random() - .5) * .5, tidy = a => a.map(v => +v.toFixed(3));
Object.assign(window.nodi, { place, unstick,
  stick(id, svg, x, y) { const h = hit([skin], x, y); if (!h) return null; const p = skin.worldToLocal(h.point.clone()); sv -= 1.6; return place(id, svg, tidy([p.x, p.y, p.z, tilt()])); },
  auto(id, svg) { const p = front((Math.random() - .5) * 1.4, .45 + Math.random() * .55); sv -= 1.6; return place(id, svg, tidy([p.x, p.y, p.z, tilt()])); } });
const cache = {};
const draw = window.nodi.redraw = () => {
  if (shape !== look.ears) { shape = look.ears; skin.geometry = cache[shape] ||= mesh(bunny(shape), [-1.95, -.2, -1.6], [1.95, 3.4, 1.5], .062); }
  const c = new T.Color(flavors[look.flavor]); jelly.attenuationColor = c; jelly.emissive.copy(c); jelly.emissiveIntensity = .16; jelly.color.copy(c).lerp(new T.Color('#fff'), .72);
  drawFace(); drawWear(); for (const id in stickers) bend(stickers[id]); wake();
};

const hot = new T.Color(7, 5, 3);
// ---- motion: springs for squash and lean ----
let sq = 0, sv = 0, lean = 0, lv = 0, spin = 0, spinV = 0, ripple = 0, pulse = -1, look2 = [0, 0], aim = [0, 0], drag = null, last = 0, t = 0, blink = 2, on = true, raf = 0;
const poke = window.nodi.poke = () => { pulse = 0; if (!calm.matches) { sv -= 3.6; lv += (Math.random() < .5 ? -1 : 1) * 1.6; ripple = .03; } wake(); };
function frame(now) {
  raf = 0; const dt = Math.min(.033, (now - last) / 1000 || .016); last = now; t += dt; const still = calm.matches;
  for (let i = 0; i < 2; i++) { const h = dt / 2; sv += (-150 * sq - 7 * sv) * h; sq += sv * h; lv += (-90 * lean - 5 * lv) * h; lean += lv * h; }
  if (!drag) { spinV += (-14 * Math.sin(spin) - 3.2 * spinV) * dt; spin += spinV * dt; }
  ripple *= Math.exp(-3 * dt); if (still) { sq = sv = lean = lv = ripple = 0; }
  look2 = look2.map((v, i) => v + (aim[i] - v) * Math.min(1, dt * 7));
  const breathe = still ? 0 : Math.sin(t * 2.1) * .012, y = Math.max(.7, 1 + sq + breathe), w = 1 / Math.sqrt(y), sx = lean * .28 + spinV * .02;
  body.matrix.set(w, sx, 0, 0, 0, y, 0, 0, 0, 0, w, 0, 0, 0, 0, 1);
  world.rotation.y = spin + look2[0] * .3; 
  uni.t.value = t; uni.amp.value = ripple; uni.sway.value = lean * 1.1 + (still ? 0 : Math.sin(t * 1.5) * .035) - spinV * .05;
  blink -= dt; if (blink < 0) blink = 2 + Math.random() * 3; const lid = !still && blink < .13 ? .12 : 1;
  for (const e of eyes) { e.position.x = e.userData.x + look2[0] * .045; e.position.y = e.userData.y - look2[1] * .04; e.scale.y = lid; }
  if (pulse >= 0) { pulse += dt * 3.4; if (pulse > 6) pulse = -1; }
  for (const [o, l] of nodes) { const g = pulse < 0 ? 0 : Math.max(0, 1 - Math.abs(pulse - l - .6)); o.scale.setScalar(.082 + g * .05); o.material.color.set('#fff').lerp(hot, g); }
  for (const id in stickers) { const s = stickers[id], up = Math.abs(s.at[0]) > .3 ? Math.max(0, s.at[1] - 1.95) : 0; s.o.position.x = uni.sway.value * up * up * .5; }
  gl.render(scene, cam);
  if (on && (!still || pulse >= 0 || drag || Math.abs(spin) > .01)) wake();
}
function wake() { if (!raf && on) raf = requestAnimationFrame(frame); }

const fit = new ResizeObserver(() => { const w = stage.clientWidth, h = stage.clientHeight; if (!w) return; gl.setSize(w, h, false); cam.aspect = w / h;
  const tan = Math.tan(13 * Math.PI / 180), d = Math.max(3.9 / 2 / tan, 3.7 / 2 / tan / cam.aspect) + 1; cam.position.set(0, 1.45 + d * .12, d); cam.lookAt(0, 1.45, 0); cam.updateProjectionMatrix(); gl.render(scene, cam); wake(); });
const seen = new IntersectionObserver(e => { on = e.at(-1).isIntersecting; if (on) wake(); });

addEventListener('pointermove', e => { const r = stage.getBoundingClientRect(), c = v => Math.max(-1, Math.min(1, v));
  aim = [c((e.clientX - r.left - r.width / 2) / 500), c((e.clientY - r.top - r.height / 2) / 400)];
  if (drag) { const d = e.clientX - drag.x; drag.x = e.clientX; drag.far += Math.abs(d); spin += d * .011; spinV = d * .35; lv += d * .012; }
  wake(); });
stage.addEventListener('pointerdown', e => {
  const s = hit(patches.children, e.clientX, e.clientY), b = s && hit([skin], e.clientX, e.clientY);
  if (s && (!b || s.distance < b.distance + .05)) { e.preventDefault(); const id = s.object.userData.id; unstick(id); window.nodi.peel(id, e); return; }
  drag = { x: e.clientX, far: 0 }; });
addEventListener('pointerup', () => { if (drag && drag.far < 6) { poke(); stage.dispatchEvent(new Event('tap')); } drag = null; wake(); });
addEventListener('pointercancel', () => { drag = null; wake(); });
stage.prepend(gl.domElement); gl.domElement.setAttribute('aria-hidden', 'true');
draw(); window.nodi.restore(); fit.observe(stage); seen.observe(stage); stage.classList.add('ready');
} catch (e) { console.warn('3D Nodi is unavailable, showing the drawn one.', e); }
