// latar 3D (three.js): bentuk wireframe + partikel, ikut bergerak mengikuti kursor/jari
(function () {
  try {
    const c = document.getElementById('bg');
    if (!c || !window.THREE || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const r = new THREE.WebGLRenderer({ canvas: c, alpha: true, antialias: false });
    r.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    const s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(55, 1, .1, 100), grp = new THREE.Group();
    cam.position.z = 14; s.add(grp);
    const mk = (g, col) => new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: col, wireframe: true, transparent: true, opacity: .32 }));
    const a = mk(new THREE.IcosahedronGeometry(4, 1), 0x7c5cff), b = mk(new THREE.TorusKnotGeometry(2, .5, 90, 12), 0x22d3ee);
    a.position.set(-6, 2, -2); b.position.set(7, -3, -4); grp.add(a, b);
    const n = 160, pos = new Float32Array(n * 3);
    for (let i = 0; i < n * 3; i++) pos[i] = (Math.random() - .5) * 40;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: .06, transparent: true, opacity: .6 })); s.add(pts);
    const rs = () => { r.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); };
    rs(); addEventListener('resize', rs);
    let mx = 0, my = 0;
    addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; });
    (function loop() {
      if (!document.hidden) {
        a.rotation.x += .002; a.rotation.y += .003; b.rotation.x -= .003; b.rotation.y += .002; pts.rotation.y += .0004;
        grp.rotation.y += (mx * .4 - grp.rotation.y) * .03; grp.rotation.x += (my * .3 - grp.rotation.x) * .03;
        r.render(s, cam);
      }
      requestAnimationFrame(loop);
    })();
  } catch (e) {}
})();
