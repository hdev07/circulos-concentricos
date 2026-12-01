/* ============================================================
   Barra de filtros horizontal (mejora progresiva)
   Reorganiza los controles existentes de .filtros-container en
   una barra tipo SaaS: selects inline + un dropdown de "Tipos"
   con buscador y conteo. MUEVE los nodos existentes (conserva
   sus listeners e ids), no reescribe la lógica de filtrado.
   ============================================================ */
(function () {
  'use strict';

  var SVG_CHEVRON =
    '<svg class="fbar-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
    'stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<polyline points="6 9 12 15 18 9"></polyline></svg>';

  function enhance() {
    var container = document.querySelector('.filtros-container');
    if (!container || container.dataset.fbar) return 'skip';
    var chipsBox = container.querySelector('.tipos-chips');
    // Esperar a que el módulo haya generado los chips.
    if (!chipsBox || chipsBox.querySelectorAll('.chip').length === 0) return 'wait';

    container.dataset.fbar = '1';

    var bar = document.createElement('div');
    bar.className = 'filtros-bar';

    // Conservar el encabezado accesible (sr-only) en el orden de headings
    var srHead = container.querySelector('.sr-only');
    if (srHead) bar.appendChild(srHead);

    // 1) Selects (Año, Nivel/Visualización) — se mueven con una etiqueta nueva
    var grupos = container.querySelectorAll('.filtro-grupo');
    for (var i = 0; i < grupos.length; i++) {
      var g = grupos[i];
      var field = g.querySelector('select, input');
      if (!field) continue;
      var labelEl = g.querySelector('h3, label');
      var item = document.createElement('div');
      item.className = 'fbar-item';
      if (labelEl) {
        var l = document.createElement('span');
        l.className = 'fbar-label';
        l.textContent = (labelEl.textContent || '').trim();
        item.appendChild(l);
      }
      item.appendChild(field); // mover (conserva listeners + aria-label)
      bar.appendChild(item);
    }

    // 2) Dropdown de Tipos
    var total = chipsBox.querySelectorAll('.chip:not(.maestro):not(.limpiar)').length;

    var dd = document.createElement('div');
    dd.className = 'fbar-item fbar-dropdown';

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'fbar-trigger';
    btn.setAttribute('aria-haspopup', 'true');
    btn.setAttribute('aria-expanded', 'false');
    btn.innerHTML =
      '<span class="fbar-label">Tipos de delito</span>' +
      '<span class="fbar-count" data-fbar-count>Todos</span>' + SVG_CHEVRON;

    var pop = document.createElement('div');
    pop.className = 'fbar-popover';

    var search = document.createElement('input');
    search.type = 'search';
    search.className = 'fbar-search';
    search.placeholder = 'Buscar tipo…';
    search.setAttribute('aria-label', 'Buscar tipo de delito');

    pop.appendChild(search);
    pop.appendChild(chipsBox); // mover los chips existentes
    dd.appendChild(btn);
    dd.appendChild(pop);
    bar.appendChild(dd);

    // abrir / cerrar
    function setOpen(open) {
      dd.classList.toggle('open', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) setTimeout(function () { search.focus(); }, 0);
    }
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      setOpen(!dd.classList.contains('open'));
    });
    document.addEventListener('click', function (e) {
      if (!dd.contains(e.target)) setOpen(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') setOpen(false);
    });

    // buscador: filtra la visibilidad de los chips por texto
    search.addEventListener('input', function () {
      var q = search.value.trim().toLowerCase();
      var chips = chipsBox.querySelectorAll('.chip');
      for (var j = 0; j < chips.length; j++) {
        var c = chips[j];
        if (c.classList.contains('maestro') || c.classList.contains('limpiar')) continue;
        c.style.display = (c.textContent || '').toLowerCase().indexOf(q) !== -1 ? '' : 'none';
      }
    });

    // conteo de seleccionados
    var countEl = btn.querySelector('[data-fbar-count]');
    function updateCount() {
      var active = chipsBox.querySelectorAll('.chip.activo:not(.maestro):not(.limpiar)').length;
      if (active === 0 || active === total) {
        countEl.textContent = 'Todos';
        countEl.classList.remove('is-filtered');
      } else {
        countEl.textContent = active + ' de ' + total;
        countEl.classList.add('is-filtered');
      }
    }
    chipsBox.addEventListener('click', function () { setTimeout(updateCount, 0); });
    try {
      new MutationObserver(updateCount).observe(chipsBox, {
        subtree: true, attributes: true, attributeFilter: ['class'],
      });
    } catch (e) {}
    updateCount();

    // 3) Botones de acción (si existen) → al final de la barra
    var botones = document.querySelector('.botones-container');
    if (botones) {
      botones.classList.add('fbar-actions');
      bar.appendChild(botones);
    }

    // insertar la barra FUERA del .header (que recorta con overflow:hidden),
    // justo antes del mapa; si no hay mapa, cae al lugar del contenedor viejo.
    var mapCont = document.querySelector('.mapa-container');
    if (mapCont && mapCont.parentNode) {
      mapCont.parentNode.insertBefore(bar, mapCont);
    } else {
      container.parentNode.insertBefore(bar, container);
    }
    container.style.display = 'none';
    return 'done';
  }

  function init() {
    if (enhance() === 'done') return;
    var root = document.querySelector('.filtros-container') || document.body;
    var obs = new MutationObserver(function () {
      if (enhance() === 'done') obs.disconnect();
    });
    obs.observe(root, { childList: true, subtree: true });
    setTimeout(function () { obs.disconnect(); }, 8000);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
