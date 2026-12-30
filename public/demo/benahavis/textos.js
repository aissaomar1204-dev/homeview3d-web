/* Residencial Benahavís · textos de la muestra en castellano (es) e inglés (en), y elección de idioma.
 *
 * TEXTOS EN INGLÉS: PENDIENTES DE REVISIÓN por una persona del equipo (preparados el 30-12-2026).
 *
 * Idioma: 1) el de la dirección, ?lang=es o ?lang=en; 2) si no hay, el del navegador: español → es, cualquier otro → en.
 * El botón ES/EN lo cambia y deja ?lang= en la dirección. No se guarda nada en el móvil de quien lo mira.
 * Los nombres en castellano de plantas, estancias y servicios salen de data.js; aquí va solo su versión inglesa, por id.
 */
(function () {
  'use strict';

  /* Contacto real de Home View 3D (el mismo que build/data/site.mjs; los enlaces están en index.html). La promoción es ficticia y no tiene teléfono. */
  var TELEFONO = '+34 685 49 49 82';

  var ES = {
    titulo: 'Residencial Benahavís · Muestra de Home View 3D',
    descripcion: 'Promoción ficticia, hecha por Home View 3D como muestra: vista aérea, casas abiertas por plantas, planos y estancias a pantalla completa.',
    ficticia: 'Promoción ficticia, hecha por Home View 3D como muestra',
    llamarHv3d: 'Llamar a Home View 3D: ' + TELEFONO,
    volver: 'Volver', diaNoche: 'Cambiar entre día y noche', cerrar: 'Cerrar', plantasNav: 'Plantas',
    subtitulo: function (n) { return 'Comunidad privada · ' + n + ' viviendas'; },
    altAerea: 'Vista aérea de la urbanización', altCorte: 'Vista desde arriba de la vivienda, abierta por la planta elegida',
    puntosInteres: 'Puntos de interés', eligeCasa: 'Selecciona una vivienda', eligeDesliza: 'Elige una casa. Desliza para verlas todas.',
    verPlano: 'Ver plano', galeria: 'Galería', verEstancias: 'Ver estancias',
    tocaEstancia: 'Toca una estancia para ver su render', pulsaRender: 'pulsa para ver el render',
    agente: 'Agente comercial', agenteSigla: 'AC', agenteNota: 'Aquí va el contacto de la promotora',
    pedirLlamada: 'Pedir llamada', tuTelefono: 'Tu teléfono', nombre: 'Nombre', telefono: 'Teléfono', enviar: 'Enviar solicitud',
    demoCorto: 'Demostración: no se envía nada.',
    demoIntro: 'Así pediría una llamada un comprador. Es una demostración: no se envía nada.',
    telefonoMal: 'Escribe un teléfono válido',
    noEnviadoTitulo: 'No se ha enviado nada', noEnviadoTexto: 'Esto es una demostración. Tus datos no se han enviado ni guardado.',
    hablarHv3d: 'Para hablar con Home View 3D, la empresa que ha hecho esta muestra:',
    casa: function (n) { return 'Casa ' + n; }, ver: function (x) { return 'Ver ' + x; },
    dormitorios: function (n) { return n + ' dormitorios'; }, plantas: function (n) { return n + ' plantas'; },
    tipo: function (t) { return 'Vivienda tipo ' + t; },
    euros: function (n) { return n.toLocaleString('es-ES') + ' €'; },
    m2: function (n) { return String(n).replace('.', ',') + ' m²'; },
    estados: { disponible: 'Disponible', reservada: 'Reservada', vendida: 'Vendida' },
    ficha: function (c, m2) {
      return [['Construido', m2(c.construido_m2)], ['Superficie útil', m2(c.util_m2)], ['Parcela', m2(c.parcela_m2)], ['Solárium', m2(c.solarium_m2)],
        ['Dormitorios y baños', c.dormitorios + ' y ' + c.banos + ' + aseo'], ['Plantas', c.plantas + ' (sótano, PB, P1, azotea)'],
        ['Garaje', c.garaje_plazas + ' plazas'], ['Extras', 'Piscina, jacuzzi y ascensor']];
    },
    galeriaFotos: { '00_fachada_calle': 'Fachada a calle', '01_jardin_piscina': 'Jardín y piscina', '02_azotea': 'Azotea', '03_salon_cocina': 'Salón y cocina',
      '04_dormitorio_principal': 'Dormitorio principal', '05_bano_suite': 'Baño de la suite', '06_nucleo_ascensor': 'Escalera y ascensor', '07_sotano_bienestar': 'Sótano de bienestar',
      '08_acceso': 'Acceso controlado', '09_parque': 'Parque central', '10_aerea': 'Vista aérea', '11_jardin_noche': 'Jardín de noche' }
  };

  var EN = {
    titulo: 'Residencial Benahavís · Sample by Home View 3D',
    descripcion: 'Fictional development, made by Home View 3D as a sample: aerial view, houses opened up floor by floor, floor plans and full-screen rooms.',
    ficticia: 'Fictional development, made by Home View 3D as a sample',
    llamarHv3d: 'Call Home View 3D: ' + TELEFONO,
    volver: 'Back', diaNoche: 'Switch between day and night', cerrar: 'Close', plantasNav: 'Floors',
    subtitulo: function (n) { return 'Private community · ' + n + ' homes'; },
    altAerea: 'Aerial view of the development', altCorte: 'View of the house from above, opened up at the chosen floor',
    puntosInteres: 'Points of interest', eligeCasa: 'Choose a house', eligeDesliza: 'Choose a house. Swipe to see them all.',
    verPlano: 'See floor plan', galeria: 'Gallery', verEstancias: 'See rooms',
    tocaEstancia: 'Tap a room to see its render', pulsaRender: 'tap to see the render',
    agente: 'Sales agent', agenteSigla: 'SA', agenteNota: 'The developer’s contact goes here',
    pedirLlamada: 'Request a call', tuTelefono: 'Your phone number', nombre: 'Name', telefono: 'Phone number', enviar: 'Send request',
    demoCorto: 'Demo: nothing is sent.',
    demoIntro: 'This is how a buyer would ask for a call. It is a demo: nothing is sent.',
    telefonoMal: 'Please enter a valid phone number',
    noEnviadoTitulo: 'Nothing has been sent', noEnviadoTexto: 'This is a demo. Your details have not been sent or saved.',
    hablarHv3d: 'To speak to Home View 3D, the company that made this sample:',
    casa: function (n) { return 'House ' + n; }, ver: function (x) { return 'See ' + x; },
    dormitorios: function (n) { return n + ' bedrooms'; }, plantas: function (n) { return n + ' floors'; },
    tipo: function (t) { return 'House type ' + t; },
    euros: function (n) { return '€' + n.toLocaleString('en-GB'); },
    m2: function (n) { return n + ' m²'; },
    estados: { disponible: 'Available', reservada: 'Reserved', vendida: 'Sold' },
    ficha: function (c, m2) {
      return [['Built area', m2(c.construido_m2)], ['Usable area', m2(c.util_m2)], ['Plot', m2(c.parcela_m2)], ['Roof terrace', m2(c.solarium_m2)],
        ['Beds and baths', c.dormitorios + ' and ' + c.banos + ' + WC'], ['Floors', c.plantas + ' (basement to roof)'],
        ['Garage', c.garaje_plazas + ' spaces'], ['Extras', 'Pool, jacuzzi and lift']];
    },
    galeriaFotos: { '00_fachada_calle': 'Street front', '01_jardin_piscina': 'Garden and pool', '02_azotea': 'Roof terrace', '03_salon_cocina': 'Living area and kitchen',
      '04_dormitorio_principal': 'Main bedroom', '05_bano_suite': 'En-suite bathroom', '06_nucleo_ascensor': 'Stairs and lift', '07_sotano_bienestar': 'Basement gym',
      '08_acceso': 'Gated entrance', '09_parque': 'Central park', '10_aerea': 'Aerial view', '11_jardin_noche': 'Garden at night' },
    filas: { Sur: 'South', Este: 'East', Oeste: 'West' },
    niveles: { sot: 'Basement', pb: 'Ground floor', p1: 'First floor', az: 'Roof' },
    /* planta → estancia → [nombre, rótulo corto del plano] */
    estancias: {
      sot: { lav: ['Laundry and storage', 'Laundry'], gim: ['Gym'], nuc: ['Stairs and lift'], pas: ['Hallway'], sau: ['Sauna'], duc: ['Shower and hammam', 'Hammam'],
        bod: ['Wine cellar'], cin: ['Cinema room', 'Cinema'] },
      pb: { gar: ['Garage'], sal: ['Living, dining and kitchen', 'Living and kitchen'], ase: ['Guest WC', 'WC'], nuc: ['Stairs and lift'] },
      p1: { d2: ['Bedroom 2'], d3: ['Bedroom 3'], nuc: ['Stairs and lift'], pas: ['Hallway'], ban: ['Bathroom'], dp: ['Main bedroom'], ves: ['Dressing room'],
        bsu: ['En-suite bathroom', 'En suite'], ter: ['Private terrace', 'Terrace'] },
      az: { sol: ['Roof terrace'], cas: ['Stairs and lift'] }
    },
    amenidades: {
      acceso: ['Gated entrance', 'Gatehouse with 24-hour security, two lanes and barriers'],
      parque: ['Central park', 'Lake, paths and gardens at the heart of the development'],
      piscina: ['Heated pool', '18 m outdoor pool with sun deck and bar'],
      wellness: ['Wellness', 'Pavilion with indoor pool, sauna and yoga'],
      golf: ['Pitch & putt', '3-hole course with putting green'],
      deporte: ['Sports area', 'Outdoor gym and children’s playground']
    },
    puntos: { playa: 'Beach', marbella: 'Marbella', golf: 'Golf' }
  };

  function elegir() {
    var q = /[?&]lang=(es|en)(?=&|$)/i.exec(location.search);
    if (q) return q[1].toLowerCase();
    var n = (navigator.languages && navigator.languages[0]) || navigator.language || '';
    return /^es(-|$)/i.test(n) ? 'es' : 'en';
  }

  var X = window.TEXTOS = {
    idioma: elegir(), t: null,
    /* Textos fijos de index.html: data-t (texto), data-t-aria, data-t-alt y data-t-ph (placeholder) */
    aplicar: function () {
      var t = X.t;
      document.documentElement.lang = X.idioma;
      document.querySelector('meta[name="description"]').setAttribute('content', t.descripcion);
      [['data-t', null], ['data-t-aria', 'aria-label'], ['data-t-alt', 'alt'], ['data-t-ph', 'placeholder']].forEach(function (par) {
        Array.prototype.forEach.call(document.querySelectorAll('[' + par[0] + ']'), function (n) {
          var v = t[n.getAttribute(par[0])];
          if (par[1]) n.setAttribute(par[1], v); else n.textContent = v;
        });
      });
      Array.prototype.forEach.call(document.querySelectorAll('[data-idioma]'), function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-idioma') === X.idioma)); });
      document.documentElement.classList.remove('cargando');
    },
    cambiar: function (id) {
      X.idioma = id; X.t = id === 'es' ? ES : EN;
      try { history.replaceState(null, '', '?lang=' + id + location.hash); } catch (e) { /* abierto como archivo local: no pasa nada */ }
      X.aplicar();
    }
  };
  X.t = X.idioma === 'es' ? ES : EN;

  /* Mientras carga, la página no se enseña: así no se ve un instante en el idioma que no es (ver .cargando en estilos.css). */
  document.documentElement.lang = X.idioma;
  document.documentElement.classList.add('cargando');
  document.addEventListener('DOMContentLoaded', X.aplicar);
})();
