// Sala del servidor: el scroll abre una torre en 3D y de cada módulo sale un servicio; al final se apagan y encienden (es una simulación).
// Si mi zona privada publica su carga, el ventilador gira con ella (evento «privada:estado», lo lanza vivo.js). No se enseña ninguna cifra.
(() => {
  const sala = document.querySelector('[data-sala]');
  if (!sala) return;
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lienzo = sala.querySelector('[data-sala-3d]');
  const intro = sala.querySelector('.sala__intro');
  const apps = [...sala.querySelectorAll('.sala__app')];
  const mando = sala.querySelector('.sala__mando');
  const pasos = [intro, ...apps, mando];
  const N = pasos.length;
  sala.classList.add('con-js');

  /* ---------- pasos ---------- */
  let paso = quieto ? 0 : -1;
  const largo = () => Math.max(1, sala.offsetHeight - innerHeight);
  const ir = (n) => {
    if (!sala.classList.contains('is-live')) return pasos[n].scrollIntoView({ block: 'center', behavior: quieto ? 'auto' : 'smooth' });
    const y = sala.getBoundingClientRect().top + scrollY + (largo() * (n + 0.3)) / N;
    scrollTo({ top: y, behavior: 'smooth' });
  };
  const puntos = sala.querySelector('[data-sala-puntos]');
  const nombres = ['Inicio', ...apps.map((a) => a.querySelector('.sala__nombre').textContent), 'Mando'];
  const botonesPaso = nombres.map((nombre, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', `Ir a ${nombre}`);
    b.addEventListener('click', () => ir(i));
    puntos.append(b);
    return b;
  });
  sala.querySelector('[data-sala-ir]')?.addEventListener('click', () => ir(1));

  const leer = () => {
    const p = Math.min(0.999, Math.max(0, -sala.getBoundingClientRect().top / largo()));
    const n = Math.floor(p * N);
    if (n === paso) return;
    paso = n;
    sala.classList.toggle('is-dentro', n > 0);
    pasos.forEach((el, i) => el.classList.toggle('is-on', i === n));
    botonesPaso.forEach((b, i) => b.setAttribute('aria-current', String(i === n)));
  };
  if (!quieto) {
    sala.classList.add('is-live');
    addEventListener('scroll', leer, { passive: true });
    addEventListener('resize', leer);
    leer();
  }

  /* ---------- el mando ---------- */
  const encendidas = apps.map(() => true);
  const cajaLlaves = sala.querySelector('[data-sala-llaves]');
  const marcador = sala.querySelector('[data-sala-marcador]');
  const todo = sala.querySelector('[data-sala-todo]');
  const llaves = apps.map((a, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'sala__llave';
    b.setAttribute('role', 'switch');
    b.style.setProperty('--app', a.style.getPropertyValue('--app'));
    b.innerHTML = '<span><b></b><small></small></span><i aria-hidden="true"></i>';
    b.querySelector('b').textContent = nombres[i + 1];
    b.addEventListener('click', () => { encendidas[i] = !encendidas[i]; estado(); });
    cajaLlaves.append(b);
    return b;
  });
  function estado() {
    llaves.forEach((b, i) => {
      b.setAttribute('aria-checked', String(encendidas[i]));
      b.querySelector('small').textContent = encendidas[i] ? 'En marcha' : 'En pausa';
    });
    const n = encendidas.filter(Boolean).length;
    marcador.textContent = n === apps.length ? 'Todo en marcha' : n ? `${n} de ${apps.length} en marcha` : 'Todo en pausa';
    todo.textContent = n ? 'Apagar todo' : 'Volver a arrancar';
    pintaUna();
  }
  todo.addEventListener('click', () => { encendidas.fill(!encendidas.some(Boolean)); estado(); });

  /* ---------- capturas ampliadas ---------- */
  sala.addEventListener('click', (e) => {
    const img = e.target.closest('.sala__ver button')?.querySelector('img');
    if (!img) return;
    const d = document.createElement('dialog');
    d.className = 'sala-visor';
    d.setAttribute('aria-label', 'Captura ampliada');
    d.innerHTML = '<img alt=""><button type="button" class="button">Cerrar</button>';
    const grande = d.querySelector('img');
    grande.src = img.currentSrc || img.src;
    grande.alt = img.alt;
    d.addEventListener('click', () => d.close());
    d.addEventListener('close', () => d.remove());
    document.body.append(d);
    d.showModal();
  });

  /* ---------- la torre en 3D: se monta cuando three.js está y la sección se acerca ---------- */
  let carga = null; // 0–100 si llega en directo
  addEventListener('privada:estado', (e) => { carga = typeof e.detail?.cpu === 'number' ? e.detail.cpu : null; });
  addEventListener('privada:apagado', () => { carga = null; });
  let pintaUna = () => {};

  function montar() {
    const THREE = window.THREE;
    if (!THREE) return false;
    let ren;
    try { ren = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true }); } catch { return false; }
    ren.setPixelRatio(Math.min(2, devicePixelRatio));
    const mundo = new THREE.Scene();
    const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
    cam.position.set(0, 6.2, 13);
    cam.lookAt(0, 0, 0);
    const DISTANCIA = cam.position.length();
    mundo.add(new THREE.HemisphereLight(0xffffff, 0x25262b, 0.85));
    const sol = new THREE.DirectionalLight(0xffffff, 0.9);
    sol.position.set(4, 8, 6);
    const marca = () => new THREE.Color(getComputedStyle(document.documentElement).getPropertyValue('--brand').trim() || '#ff7a1f');
    const lado = new THREE.DirectionalLight(marca(), 0.45);
    lado.position.set(-8, 2, -3);
    mundo.add(sol, lado);

    // placa de esquinas redondeadas
    const placa = (w, h, r) => {
      const s = new THREE.Shape(), x = -w / 2, y = -w / 2;
      s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
      s.lineTo(x + w, y + w - r); s.quadraticCurveTo(x + w, y + w, x + w - r, y + w);
      s.lineTo(x + r, y + w); s.quadraticCurveTo(x, y + w, x, y + w - r);
      s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
      const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2, curveSegments: 10 });
      g.rotateX(-Math.PI / 2);
      g.translate(0, -h / 2, 0);
      return g;
    };
    const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.35, ...extra });
    const torre = new THREE.Group();
    mundo.add(torre);
    const apagado = new THREE.Color(0x3a3c42), negro = new THREE.Color(0x14151a);

    const modulos = apps.map((a, i) => {
      const color = new THREE.Color(a.style.getPropertyValue('--app').trim());
      const g = new THREE.Group();
      g.add(new THREE.Mesh(placa(3.6, 0.26, 0.45), mat(0x2b2e34)));
      const luz = mat(0x14151a, { emissive: color.clone(), emissiveIntensity: 1, metalness: 0, roughness: 1 });
      const frente = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.1, 0.08), luz);
      frente.position.set(0, 0, 1.86);
      const costado = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 2.3), luz);
      costado.position.set(1.86, 0, 0);
      g.add(frente, costado);
      // piezas sobre cada placa, distintas en cada una
      for (let k = 0; k < 5; k++) {
        const pieza = new THREE.Mesh(new THREE.BoxGeometry(0.35 + ((i * 3 + k) % 4) * 0.18, 0.1, 0.3 + ((i + k * 2) % 3) * 0.22), mat(k === 0 ? color.clone() : 0x4a4e57));
        pieza.position.set(-1.1 + ((k * 7 + i * 3) % 12) * 0.2, 0.22, -1.05 + ((k * 5 + i) % 11) * 0.21);
        g.add(pieza);
      }
      torre.add(g);
      return { g, luz, color };
    });

    const tapa = new THREE.Group();
    tapa.add(new THREE.Mesh(placa(3.9, 0.34, 0.55), mat(0x383c43, { metalness: 0.65, roughness: 0.38 })));
    const rotor = new THREE.Group();
    const aro = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.07, 12, 60), mat(0x14151a));
    aro.rotation.x = Math.PI / 2;
    rotor.add(aro);
    for (let k = 0; k < 9; k++) {
      const brazo = new THREE.Group();
      const pala = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.03, 0.22), mat(0x191b20));
      pala.position.x = 0.52;
      pala.rotation.x = 0.35;
      brazo.add(pala);
      brazo.rotation.y = (k * Math.PI * 2) / 9;
      rotor.add(brazo);
    }
    const bujeMat = mat(marca());
    rotor.add(new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.1, 24), bujeMat));
    rotor.position.y = 0.27;
    tapa.add(rotor);
    const base = new THREE.Mesh(placa(3.9, 0.34, 0.55), mat(0x24262b, { metalness: 0.65 }));
    torre.add(tapa, base);

    // el color de la web puede cambiar (temas): el buje y la luz lateral lo siguen
    new MutationObserver(() => { const c = marca(); bujeMat.color.copy(c); lado.color.copy(c); pintaUna(); })
      .observe(document.documentElement, { attributes: true, attributeFilter: ['data-color', 'data-mode'] });

    let W = 0, H = 0, giroX = 0;
    const mide = () => {
      W = lienzo.clientWidth; H = lienzo.clientHeight;
      if (!W || !H) return;
      ren.setSize(W, H, false);
      cam.aspect = W / H;
      cam.updateProjectionMatrix();
      pintaUna();
    };
    new ResizeObserver(mide).observe(lienzo);
    addEventListener('pointermove', (e) => { giroX = (e.clientX / innerWidth - 0.5) * 0.5; }, { passive: true });

    let abierto = 0, angulo = -0.65, vel = 0, antes = performance.now(), cuadro = 0, visible = false;
    const hacia = (v, o, k) => v + (o - v) * k;

    // un fotograma; con k = 1 todo va directo a su sitio
    const coloca = (k, dt) => {
      const vivo = sala.classList.contains('is-live');
      const estrecho = innerWidth <= 900;
      const enApp = vivo && paso >= 1 && paso <= apps.length;
      const enMando = vivo && paso === N - 1;
      const activo = enApp ? paso - 1 : -1;
      abierto = hacia(abierto, enApp ? 1 : enMando ? 0.55 : 0, k);
      angulo = hacia(angulo, -0.65 + (quieto ? 0 : giroX) + (enApp ? activo * 0.09 : 0), k);
      torre.rotation.y = angulo;
      const sep = 0.22 + abierto * 0.66, medio = (apps.length - 1) / 2;
      modulos.forEach((m, i) => {
        const sale = i === activo;
        m.g.position.y = hacia(m.g.position.y, (medio - i) * sep, k);
        m.g.position.z = hacia(m.g.position.z, sale ? 0.8 : 0, k);
        m.g.scale.setScalar(hacia(m.g.scale.x, sale ? 1.08 : 1, k));
        m.luz.emissiveIntensity = hacia(m.luz.emissiveIntensity, encendidas[i] ? (activo < 0 || sale ? 1 : 0.28) : 0, k);
        m.luz.color.lerp(encendidas[i] ? negro : apagado, k);
      });
      const alto = (medio + 0.5) * sep;
      tapa.position.y = alto + 0.25 + abierto * 0.55;
      base.position.y = -alto - 0.25;

      // en pantalla ancha: centrada al empezar, en la columna del medio con cada servicio y a la derecha en el mando
      const altoVista = 2 * DISTANCIA * Math.tan((cam.fov * Math.PI) / 360);
      const anchoVista = altoVista * cam.aspect;
      let x = 0, y = 0, escala = Math.min(1, cam.aspect / 1.25) * 0.92;
      if (vivo && !estrecho) {
        if (enApp) { x = -0.008 * anchoVista; escala = Math.min(1, cam.aspect / 1.6) * 0.54; }
        if (enMando) { x = 0.2 * anchoVista; escala = Math.min(1, cam.aspect / 1.6) * 0.9; }
      } else if (vivo) {
        escala = enMando ? (innerHeight < 700 ? 0.31 : 0.36) : 0.58;
        y = enMando ? altoVista * 0.27 : altoVista * 0.03;
      } else if (cam.aspect < 1) escala = cam.aspect * 0.95;
      torre.position.x = hacia(torre.position.x, x, k);
      torre.position.y = hacia(torre.position.y, y, k);
      torre.scale.setScalar(hacia(torre.scale.x, escala, k));
      torre.visible = !(estrecho && enApp);

      // el ventilador: más rápido cuantas más apps en marcha y, si hay datos en directo, con la carga real
      const parte = encendidas.filter(Boolean).length / apps.length;
      vel = hacia(vel, parte * (carga === null ? 3.8 : 1.4 + (carga / 100) * 9), Math.min(1, k * 0.4));
      if (!quieto) rotor.rotation.y += vel * dt;
      ren.render(mundo, cam);
    };

    const bucle = (t) => {
      cuadro = 0;
      const dt = Math.min(0.05, Math.max(0, (t - antes) / 1000)) || 0.016;
      antes = t;
      coloca(1 - Math.pow(0.002, dt), dt);
      if (visible && !document.hidden) cuadro = requestAnimationFrame(bucle);
    };
    const arranca = () => { if (!cuadro && visible && !quieto && !document.hidden) { antes = performance.now(); cuadro = requestAnimationFrame(bucle); } };
    pintaUna = () => { if (quieto) coloca(1, 0); };
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; arranca(); }).observe(sala);
    document.addEventListener('visibilitychange', arranca);
    mide();
    coloca(1, 0);
    return true;
  }

  const empezar = () => {
    const cerca = new IntersectionObserver((es) => {
      if (!es.some((e) => e.isIntersecting)) return;
      cerca.disconnect();
      if (!montar()) sala.classList.add('sin-3d');
    }, { rootMargin: '900px' });
    cerca.observe(sala);
  };
  estado();
  if (document.readyState === 'complete') empezar(); else addEventListener('load', empezar, { once: true });
})();
