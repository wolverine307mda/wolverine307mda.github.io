// Píldora «servidor en línea» de la sala del servidor. Sin respuesta (apagado o desactivado) no aparece. No enseña cifras:
// si llega la carga, solo la usa la maqueta 3D para girar el ventilador. Con la pestaña oculta se cierra la conexión.
(() => {
  const caja = document.querySelector('[data-vivo]');
  const sala = document.getElementById('servidor');
  if (!caja || !sala || !window.Privada) return;

  const pintar = (d) => {
    dispatchEvent(new CustomEvent('privada:estado', { detail: d }));
    caja.hidden = false;
  };
  const apagar = () => { dispatchEvent(new CustomEvent('privada:apagado')); caja.hidden = true; };

  let cerrar = null;
  const abrir = () => { if (!cerrar) cerrar = window.Privada.vivo(pintar, apagar); };
  const parar = () => { cerrar?.(); cerrar = null; };
  let cerca = false;
  document.addEventListener('visibilitychange', () => (document.hidden ? parar() : cerca && abrir()));
  // solo cuando la sección está cerca de la pantalla: no se abre una conexión para quien no baja hasta aquí
  new IntersectionObserver((es, o) => { if (es.some((e) => e.isIntersecting)) { o.disconnect(); cerca = true; if (!document.hidden) abrir(); } }, { rootMargin: '600px' })
    .observe(sala);
})();
