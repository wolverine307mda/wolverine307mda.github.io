// /social: día o noche, compartir la página y copiar el correo. Sin esto, los enlaces funcionan igual.
(() => {
  const d = document.documentElement;
  const noche = document.querySelector('[data-noche]');
  const barra = document.querySelector('meta[name="theme-color"]');
  const sistema = matchMedia('(prefers-color-scheme: dark)');
  const guardado = (clave) => { try { return localStorage.getItem(clave); } catch { return null; } };

  const poner = (modo, color) => {
    const oscuro = modo === 'dark' || (modo === 'system' && sistema.matches);
    d.dataset.mode = oscuro ? 'dark' : 'light';
    if (color) d.dataset.color = color;
    noche.setAttribute('aria-pressed', String(oscuro));
    if (barra) barra.content = oscuro ? '#03080b' : '#f1efeb';
  };
  poner(d.dataset.mode);
  noche.hidden = false;
  noche.addEventListener('click', () => {
    const modo = d.dataset.mode === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('mode', modo); } catch { /* sin almacenamiento: vale para esta visita */ }
    poner(modo);
  });
  // el tema por defecto de la web; lo que haya elegido el visitante manda sobre el modo
  window.Privada?.tema().then((t) => {
    if (!t) return;
    const propio = guardado('mode');
    poner(propio === 'light' || propio === 'dark' ? propio : t.modo, t.color);
  });

  const aviso = document.querySelector('[data-aviso]');
  let reloj = 0;
  const avisar = (texto) => {
    aviso.textContent = texto;
    aviso.classList.add('is-on');
    clearTimeout(reloj);
    reloj = setTimeout(() => aviso.classList.remove('is-on'), 2600);
  };
  const copiar = async (texto, hecho) => {
    try { await navigator.clipboard.writeText(texto); avisar(hecho); } catch { avisar(texto); }
  };

  const compartir = document.querySelector('[data-compartir]');
  compartir.hidden = false;
  compartir.addEventListener('click', async () => {
    const url = document.querySelector('link[rel="canonical"]').href;
    if (navigator.share) {
      try { await navigator.share({ title: document.title, url }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    copiar(url, 'Enlace copiado');
  });

  for (const boton of document.querySelectorAll('[data-copiar]')) {
    boton.hidden = false;
    boton.addEventListener('click', () => copiar(boton.dataset.copiar, 'Correo copiado'));
  }
  document.querySelector('[data-anio]').textContent = new Date().getFullYear();
})();
