// Variables globales
    let map;
    let delitosData = [];
    let delitosOriginales = []; // Datos sin filtrar
    let puntosLayer;
    let zonasRiesgoLayer;
    let zonasCercanasLayer;  // Nueva capa para zonas cercanas
    let iconosZonasLayer;    // Nueva capa para iconos de zonas cercanas
    let leyendaControl;
    let mostrandoPuntos = true;  // Cambiado: Puntos activos por defecto
    let mostrandoZonas = false;  // Cambiado: Zonas desactivadas por defecto
    let mostrandoZonasCercanas = false;  // Nueva variable para zonas cercanas
    let mostrandoEstadisticas = true;  // Se ajustará según el dispositivo
    let mostrandoLeyenda = true;       // Se ajustará según el dispositivo
    let currentTileLayer;
    let tipoMapaActual = 0;  // Cambiado: Híbrido por defecto (índice 2)
    let enFullscreen = false;  // Estado de pantalla completa
    let filtrosActivos = {
      tiposDelito: [],
      ano: '',
      nivelRiesgo: 1
    };
    let estadisticasZonasCercanas = {}; // Estadísticas de las zonas cercanas

    // Configuraciones de diferentes mapas
    const tiposMapas = [
      {
        nombre: 'Carto Oscuro',
        url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png?key=__CARTO_KEY__',
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
      },
      {
        nombre: 'Google Maps Estándar',
        url: 'https://mt1.google.com/vt/lyrs=r&x={x}&y={y}&z={z}',
        attribution: '&copy; <a href="https://www.google.com/maps">Google Maps</a>'
      },
      {
        nombre: 'Google Maps Satélite',
        url: 'https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}',
        attribution: '&copy; <a href="https://www.google.com/maps">Google Maps</a>'
      },
      {
        nombre: 'Google Maps Híbrido',
        url: 'https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}',
        attribution: '&copy; <a href="https://www.google.com/maps">Google Maps</a>'
      },
      {
        nombre: 'OpenStreetMap',
        url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      }
    ];

    // Función para obtener los datos de delitos
    function obtenerDelitosData() {
      try {
        if (typeof DELITOS_DATA !== 'undefined' && DELITOS_DATA.length > 0) {
          console.log(`Delitos cargados: ${DELITOS_DATA.length}`);
          return DELITOS_DATA;
        } else {
          throw new Error('No se encontraron datos de delitos');
        }
      } catch (error) {
        console.error('Error obteniendo datos de delitos:', error);
        mostrarError('Error obteniendo datos de delitos: ' + error.message);
        return [];
      }
    }

    // Polígono real de CTM El Risco
    const poligonoElRisco = {
      "type": "Feature",
      "geometry": {
        "type": "Polygon",
        "coordinates": [[
          [-99.09740966399839, 19.51266487533441],
          [-99.10056001114475, 19.51184350019888],
          [-99.1006093896991, 19.511303564087626],
          [-99.09965400636638, 19.509148468250586],
          [-99.09932498626866, 19.509227827856975],
          [-99.098853531969, 19.509016322113567],
          [-99.09863095442408, 19.509346968554595],
          [-99.0981457328141, 19.509095591825343],
          [-99.09843057741668, 19.508495805177503],
          [-99.09604558848774, 19.50725339452788],
          [-99.09533437072858, 19.5074291381071],
          [-99.09286947300322, 19.506017748674992],
          [-99.09259666715131, 19.505876914674985],
          [-99.09040664577094, 19.5095740415083],
          [-99.09493725520933, 19.51130173772033],
          [-99.09740966399839, 19.51266487533441]
        ]]
      }
    };

    // Función para mostrar error
    function mostrarError(mensaje) {
      const loading = document.getElementById('loading');
      loading.innerHTML = `
        <h3>Error</h3>
        <p>${mensaje}</p>
      `;
      loading.classList.add('error');
      console.error(mensaje);
    }

    // Función para mostrar notificación
    function mostrarNotificacion(mensaje, duracion = 3000) {
      // Crear o actualizar notificación
      let notificacion = document.getElementById('notificacion-general');
      if (!notificacion) {
        notificacion = document.createElement('div');
        notificacion.id = 'notificacion-general';
        notificacion.className = 'notificacion';
        document.body.appendChild(notificacion);
      }

      notificacion.textContent = mensaje;
      notificacion.style.display = 'block';

      // Ocultar después del tiempo especificado
      setTimeout(() => {
        notificacion.style.display = 'none';
      }, duracion);
    }

    // Verificar si las librerías están cargadas
    function verificarLibrerias() {
      if (typeof L === 'undefined') {
        mostrarError('Error: No se pudo cargar la librería Leaflet');
        return false;
      }
      if (typeof turf === 'undefined') {
        mostrarError('Error: No se pudo cargar la librería Turf.js');
        return false;
      }
      return true;
    }

    // Inicializar el mapa
    function initMap() {
      try {
        if (!verificarLibrerias()) return;

        map = L.map('map').setView([19.510, -99.096], 15);
        currentTileLayer = L.tileLayer(tiposMapas[tipoMapaActual].url, {
          maxZoom: 20,
          attribution: tiposMapas[tipoMapaActual].attribution
        }).addTo(map);

        // Crear las capas pero solo agregar al mapa las que están activas
        puntosLayer = L.layerGroup();
        zonasRiesgoLayer = L.layerGroup();
        zonasCercanasLayer = L.layerGroup();  // Nueva capa para zonas cercanas
        iconosZonasLayer = L.layerGroup();    // Nueva capa para iconos de zonas cercanas

        // Agregar capas al mapa según el estado inicial
        if (mostrandoPuntos) {
          puntosLayer.addTo(map);
        }
        if (mostrandoZonas) {
          zonasRiesgoLayer.addTo(map);
        }
        if (mostrandoZonasCercanas) {
          zonasCercanasLayer.addTo(map);
          iconosZonasLayer.addTo(map);  // Agregar iconos junto con las zonas
        }

        console.log('Mapa inicializado con estado:', {
          puntos: mostrandoPuntos ? 'visible' : 'oculto',
          zonas: mostrandoZonas ? 'visible' : 'oculto',
          zonasCercanas: mostrandoZonasCercanas ? 'visible' : 'oculto'
        });

        return true;
      } catch (error) {
        mostrarError('Error inicializando el mapa: ' + error.message);
        return false;
      }
    }

    // Procesar datos de delitos
    function procesarDelitos() {
      try {
        document.getElementById('loading').innerHTML = `
          <h3>Cargando datos...</h3>
          <div class="spinner"></div>
          <p>Procesando información de delitos</p>
        `;

        // Cargar datos desde el archivo JavaScript
        const delitosRaw = obtenerDelitosData();

        if (delitosRaw.length === 0) {
          mostrarError('No se pudieron cargar los datos de delitos');
          return;
        }

        document.getElementById('loading').innerHTML = `
          <h3>Analizando zona...</h3>
          <div class="spinner"></div>
          <p>Filtrando delitos en el área</p>
        `;

        // Filtrar delitos dentro del polígono
        const turfPolygon = turf.polygon(poligonoElRisco.geometry.coordinates);
        const delitosFiltrados = delitosRaw.filter(delito => {
          const punto = turf.point([delito.lng, delito.lat]);
          return turf.booleanPointInPolygon(punto, turfPolygon);
        });

        delitosData = delitosFiltrados;

        console.log(`Delitos procesados: ${delitosData.length}`);

        if (delitosData.length === 0) {
          mostrarError('No se encontraron delitos en el área especificada');
          return;
        }

        // Guardar datos originales para filtros
        delitosOriginales = [...delitosData];

        // Crear visualizaciones
        crearPuntosDelitos();
        crearZonasRiesgoSimples();
        crearZonasCercanas();  // Crear zonas cercanas
        actualizarEstadisticas();

        // Inicializar filtros
        inicializarFiltros();

        // Ocultar loading y mostrar interfaz
        document.getElementById('loading').style.display = 'none';

        // Mostrar estadísticas solo si está configurado para mostrarse
        if (mostrandoEstadisticas) {
          document.getElementById('estadisticas').style.display = 'block';
        } else {
          document.getElementById('estadisticas').style.display = 'none';
        }

        // Inicializar estado de botones
        inicializarEstadoBotones();

        // Mostrar notificación de éxito
        mostrarNotificacion('✅ Mapa cargado correctamente');

        // Notificación adicional sobre el tipo de mapa
        setTimeout(() => {
          mostrarNotificacion(`🛰️ Vista: ${tiposMapas[tipoMapaActual].nombre}`, 3000);
        }, 1500);

        // Notificación sobre configuración móvil
        if (esMobile()) {
          setTimeout(() => {
            mostrarNotificacion('📱 Modo móvil: Usa los botones para mostrar estadísticas/leyenda', 4000);
          }, 3000);
        }

      } catch (error) {
        mostrarError('Error procesando datos: ' + error.message);
      }
    }

    // Crear zonas de riesgo simplificadas (círculos alrededor de concentraciones)
    function crearZonasRiesgoSimples() {
      try {
        // Agrupar delitos por proximidad
        const grupos = [];
        const radio = 100; // 100 metros de radio

        delitosData.forEach(delito => {
          let grupoEncontrado = false;

          for (let grupo of grupos) {
            const distancia = turf.distance(
              turf.point([delito.lng, delito.lat]),
              turf.point([grupo.centro.lng, grupo.centro.lat]),
              { units: 'meters' }
            );

            if (distancia <= radio) {
              grupo.delitos.push(delito);
              grupoEncontrado = true;
              break;
            }
          }

          if (!grupoEncontrado) {
            grupos.push({
              centro: { lat: delito.lat, lng: delito.lng },
              delitos: [delito]
            });
          }
        });

        // Crear círculos para cada grupo
        grupos.forEach(grupo => {
          const cantidad = grupo.delitos.length;
          let color, nivelRiesgo, emoji;

          if (cantidad >= 5) {
            color = '#ff4757';
            nivelRiesgo = 'Muy Peligroso';
            emoji = '🔴';
          } else if (cantidad >= 3) {
            color = '#ff6b7a';
            nivelRiesgo = 'Peligroso';
            emoji = '🟠';
          } else if (cantidad >= 2) {
            color = '#ffa726';
            nivelRiesgo = 'Precaución';
            emoji = '🟡';
          } else {
            color = '#26de81';
            nivelRiesgo = 'Seguro';
            emoji = '🟢';
          }

          const circle = L.circle([grupo.centro.lat, grupo.centro.lng], {
            radius: radio,
            fillColor: color,
            fillOpacity: 0.3,
            color: color,
            weight: 3,
            opacity: 0.8
          }).bindPopup(`
            <div style="text-align: center; font-size: 14px;">
              <strong>${emoji} ${nivelRiesgo}</strong><br>
              <br>📊 ${cantidad} delitos registrados<br>
              📏 Radio: ${radio} metros<br>
              <small>Haz clic en los puntos para ver detalles</small>
            </div>
          `);

          zonasRiesgoLayer.addLayer(circle);
        });

        // Crear leyenda
        crearLeyendaZonas();

      } catch (error) {
        console.error('Error creando zonas de riesgo:', error);
        // Continuar sin zonas de riesgo
      }
    }

    // Crear puntos de delitos individuales
    function crearPuntosDelitos() {
      try {
        const coloresDelitos = {
          'Violencia Familiar': '#e74c3c',
          'Robo': '#3498db',
          'Amenazas': '#2ecc71',
          'Daño A La Propiedad': '#9b59b6',
          'Fraude': '#e67e22',
          'Usurpación': '#f1c40f',
          'Tentativa': '#e91e63',
          'Lesiones Culposas': '#26a69a',
          'Despojo': '#ff7043',
          'Allanamiento': '#5c6bc0',
          'Encubrimiento': '#fdd835'
        };

        delitosData.forEach(delito => {
          const color = coloresDelitos[delito.tipoDelito] || '#34495e';

          const marker = L.circleMarker([delito.lat, delito.lng], {
            radius: 8,
            fillColor: color,
            color: '#ffffff',
            weight: 2,
            opacity: 1,
            fillOpacity: 0.8
          }).bindPopup(`
            <div style="text-align: center; font-size: 13px;">
              <strong style="color: ${color};">📋 ${delito.tipoDelito}</strong><br>
              <br>📅 <strong>Fecha:</strong> ${delito.fecha}<br>
              ⏰ <strong>Hora:</strong> ${delito.hora}<br>
              📍 <strong>Ubicación:</strong><br>
              <small>${delito.lat.toFixed(6)}, ${delito.lng.toFixed(6)}</small>
            </div>
          `);

          puntosLayer.addLayer(marker);
        });

      } catch (error) {
        console.error('Error creando puntos:', error);
      }
    }

    // Crear leyenda
    function crearLeyendaZonas() {
      try {
        // Si tenemos zonas cercanas activas, usar la leyenda combinada
        if (mostrandoZonasCercanas) {
          // La leyenda se creará desde crearZonasCercanas
          return;
        }

        // Primero remover la leyenda existente
        if (leyendaControl) {
          map.removeControl(leyendaControl);
        }

        // Solo crear la leyenda si debe estar visible
        if (!mostrandoLeyenda) {
          return;
        }

        leyendaControl = L.control({ position: 'bottomleft' });
        leyendaControl.onAdd = function () {
          const div = L.DomUtil.create('div', 'leyenda');

          // Título principal
          div.innerHTML = '<h3>Leyenda del Mapa</h3>';

          // Sección de zonas de riesgo (delitos) - solo si están activas
          if (mostrandoZonas) {
            div.innerHTML += '<div style="border-bottom: 1px solid rgba(255,255,255,0.10); margin-bottom: 10px; padding-bottom: 8px;"><strong>🔍 Niveles de Seguridad</strong></div>';

            const niveles = [
              { nivel: 'Seguro', color: '#26de81', desc: '1 delito', emoji: '🟢' },
              { nivel: 'Precaución', color: '#ffa726', desc: '2 delitos', emoji: '🟡' },
              { nivel: 'Peligroso', color: '#ff6b7a', desc: '3-4 delitos', emoji: '🟠' },
              { nivel: 'Muy Peligroso', color: '#ff4757', desc: '5+ delitos', emoji: '🔴' }
            ];

            niveles.forEach(item => {
              div.innerHTML += `
                <div class="leyenda-item">
                  <div class="color-box" style="background: ${item.color}"></div>
                  <span>${item.emoji} ${item.nivel} (${item.desc})</span>
                </div>
              `;
            });
          }

          // Sección de zonas de interés (escuelas y parques) - siempre visible
          div.innerHTML += '<div style="border-bottom: 1px solid rgba(255,255,255,0.10); margin: 10px 0; padding-bottom: 8px;"><strong>🏘️ Zonas de Interés</strong></div>';

          // Obtener estadísticas actuales de zonas cercanas si están disponibles
          const estadisticasActuales = estadisticasZonasCercanas || {
            parques: 0,
            escuelas: 0,
            baldios: 0,
            bomberos: 0,
            iglesia: 0,
            otros: 0
          };

          const categoriasZonas = [
            { tipo: 'parque', nombre: 'Áreas Verdes/Parques', color: '#28a745', emoji: '🌳', cantidad: estadisticasActuales.parques },
            { tipo: 'escuela', nombre: 'Escuelas', color: '#ffc107', emoji: '🏫', cantidad: estadisticasActuales.escuelas },
            { tipo: 'baldio', nombre: 'Zonas Baldías', color: '#6c757d', emoji: '🏗️', cantidad: estadisticasActuales.baldios },
            { tipo: 'bomberos', nombre: 'Estación de Bomberos', color: '#dc3545', emoji: '🚒', cantidad: estadisticasActuales.bomberos },
            { tipo: 'iglesia', nombre: 'Iglesias', color: '#6f42c1', emoji: '🏠', cantidad: estadisticasActuales.iglesia },
            { tipo: 'otros', nombre: 'Zonas de Servicios', color: '#17a2b8', emoji: '📍', cantidad: estadisticasActuales.otros }
          ];

          // Mostrar todas las categorías, incluso si tienen 0 elementos
          categoriasZonas.forEach(item => {
            const cantidadTexto = item.cantidad > 0 ? `(${item.cantidad})` : '(0)';
            const estiloItem = item.cantidad === 0 ? 'opacity: 0.5;' : '';

            div.innerHTML += `
              <div class="leyenda-item" style="${estiloItem}">
                <div class="color-box" style="background: ${item.color}"></div>
                <span>${item.emoji} ${item.nombre} ${cantidadTexto}</span>
              </div>
            `;
          });

          // Nota informativa
          if (!mostrandoZonasCercanas) {
            div.innerHTML += '<div style="margin-top: 10px; padding: 8px; background: rgba(255,255,255,0.05); border-radius: 5px; font-size: 12px; color: var(--text-2); text-align: center;">💡 Activa "Zonas Cercanas" para ver estos elementos en el mapa</div>';
          }

          return div;
        };
        leyendaControl.addTo(map);

      } catch (error) {
        console.error('Error creando leyenda:', error);
      }
    }

    // Actualizar estadísticas
    function actualizarEstadisticas() {
      try {
        const totalDelitos = delitosData.length;
        const tiposDelitos = [...new Set(delitosData.map(d => d.tipoDelito))].length;
        const totalOriginales = delitosOriginales.length;

        document.getElementById('total-delitos-num').textContent = totalOriginales;
        document.getElementById('tipos-delitos-num').textContent = tiposDelitos;
        document.getElementById('delitos-mostrados').textContent = totalDelitos;
      } catch (error) {
        console.error('Error actualizando estadísticas:', error);
      }
    }

    // Event listeners
    function setupEventListeners() {
      try {
        document.getElementById('btn-centrar').addEventListener('click', function () {
          const poligonoLayer = L.geoJSON(poligonoElRisco, {
            style: { color: '#7DA9FF', fillOpacity: 0.1, weight: 3 }
          });
          map.fitBounds(poligonoLayer.getBounds());
          mostrarNotificacion('🎯 Mapa centrado en CTM El Risco');
        });

        document.getElementById('btn-toggle-puntos').addEventListener('click', function () {
          const botonEl = document.getElementById('btn-toggle-puntos');
          if (mostrandoPuntos) {
            map.removeLayer(puntosLayer);
            mostrandoPuntos = false;
            botonEl.classList.remove('activo');
            botonEl.classList.add('inactivo');
            mostrarNotificacion('📍 Puntos ocultados');
          } else {
            map.addLayer(puntosLayer);
            mostrandoPuntos = true;
            botonEl.classList.remove('inactivo');
            botonEl.classList.add('activo');
            mostrarNotificacion('📍 Puntos mostrados');
          }
        });

        document.getElementById('btn-toggle-zonas').addEventListener('click', function () {
          const botonEl = document.getElementById('btn-toggle-zonas');
          if (mostrandoZonas) {
            map.removeLayer(zonasRiesgoLayer);
            mostrandoZonas = false;
            botonEl.classList.remove('activo');
            botonEl.classList.add('inactivo');
            mostrarNotificacion('🔵 Zonas de riesgo ocultadas');
          } else {
            map.addLayer(zonasRiesgoLayer);
            mostrandoZonas = true;
            botonEl.classList.remove('inactivo');
            botonEl.classList.add('activo');
            mostrarNotificacion('🔵 Zonas de riesgo mostradas');
          }

          // Actualizar leyenda
          if (mostrandoZonasCercanas) {
            crearLeyendaZonasCercanas(estadisticasZonasCercanas);
          } else {
            crearLeyendaZonas();
          }
        });

        document.getElementById('btn-toggle-zonas-cercanas').addEventListener('click', function () {
          const botonEl = document.getElementById('btn-toggle-zonas-cercanas');
          if (mostrandoZonasCercanas) {
            map.removeLayer(zonasCercanasLayer);
            map.removeLayer(iconosZonasLayer);  // Remover iconos también
            mostrandoZonasCercanas = false;
            botonEl.classList.remove('activo');
            botonEl.classList.add('inactivo');
            mostrarNotificacion('🏘️ Zonas cercanas ocultadas');

            // Volver a la leyenda original de zonas de riesgo si están activas
            if (mostrandoZonas) {
              crearLeyendaZonas();
            } else if (mostrandoLeyenda) {
              // Crear leyenda básica con zonas de interés aunque no haya zonas de riesgo
              crearLeyendaZonas();
            }
          } else {
            map.addLayer(zonasCercanasLayer);
            map.addLayer(iconosZonasLayer);    // Agregar iconos también
            mostrandoZonasCercanas = true;
            botonEl.classList.remove('inactivo');
            botonEl.classList.add('activo');
            mostrarNotificacion('🏘️ Zonas cercanas e iconos mostrados');

            // Crear leyenda combinada
            crearLeyendaZonasCercanas(estadisticasZonasCercanas);
          }
        });

        // Event listener para aplicar filtros automáticamente al cambiar algunos campos
        document.getElementById('filtro-ano').addEventListener('change', aplicarFiltros);
        document.getElementById('nivel-riesgo').addEventListener('change', aplicarFiltros);

        // Event listener para cambiar tipo de mapa
        document.getElementById('btn-cambiar-mapa').addEventListener('click', cambiarTipoMapa);

        // Event listeners para toggle de estadísticas y leyenda
        document.getElementById('btn-toggle-estadisticas').addEventListener('click', toggleEstadisticas);
        document.getElementById('btn-toggle-leyenda').addEventListener('click', toggleLeyenda);

        // Event listener para fullscreen
        document.getElementById('btn-fullscreen').addEventListener('click', toggleFullscreen);

        // Event listener para tecla ESC
        document.addEventListener('keydown', manejarTeclaEscape);

      } catch (error) {
        console.error('Error configurando eventos:', error);
      }
    }

    // Inicialización principal
    function inicializar() {
      try {
        // Configurar estados iniciales según dispositivo
        configurarEstadosIniciales();

        // Verificar que las librerías estén disponibles
        if (!verificarLibrerias()) {
          setTimeout(inicializar, 1000); // Reintentar en 1 segundo
          return;
        }

        // Inicializar mapa
        if (!initMap()) return;

        // Añadir el polígono al mapa
        const poligonoLayer = L.geoJSON(poligonoElRisco, {
          style: {
            color: '#7DA9FF',
            fillOpacity: 0.1,
            weight: 3
          }
        }).addTo(map);

        // Ajustar la vista al polígono
        map.fitBounds(poligonoLayer.getBounds());

        // Procesar datos después de un pequeño retraso
        setTimeout(() => {
          procesarDelitos();
          setupEventListeners();
        }, 500);

      } catch (error) {
        mostrarError('Error de inicialización: ' + error.message);
      }
    }

    // Esperar a que el DOM esté listo
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', inicializar);
    } else {
      inicializar();
    }

    // Funciones para manejo de filtros
    function inicializarFiltros() {
      try {
        // Obtener todos los tipos de delito únicos
        const tiposUnicos = [...new Set(delitosOriginales.map(d => d.tipoDelito))].sort();
        const tiposContainer = document.getElementById('tipos-delito');
        tiposContainer.innerHTML = '';

        // Crear chip maestro para seleccionar/deseleccionar todos
        const chipMaestro = document.createElement('div');
        chipMaestro.className = 'chip maestro activo';
        chipMaestro.id = 'chip-maestro-tipos';
        chipMaestro.innerHTML = '✅ Todos los tipos';
        chipMaestro.addEventListener('click', function () {
          const estaActivo = this.classList.contains('activo');

          // Cambiar estado del chip maestro
          if (estaActivo) {
            this.classList.remove('activo');
            this.innerHTML = '❌ Ningún tipo';
          } else {
            this.classList.add('activo');
            this.innerHTML = '✅ Todos los tipos';
          }

          // Cambiar estado de todos los chips individuales
          const chipsIndividuales = document.querySelectorAll('.chip:not(.maestro):not(.limpiar)');
          chipsIndividuales.forEach(chip => {
            if (estaActivo) {
              chip.classList.remove('activo');
            } else {
              chip.classList.add('activo');
            }
          });

          // Aplicar filtros automáticamente
          aplicarFiltros();

          // Mostrar notificación
          if (!estaActivo) {
            mostrarNotificacion('✅ Todos los tipos de delito seleccionados');
          } else {
            mostrarNotificacion('❌ Todos los tipos de delito deseleccionados');
          }
        });
        tiposContainer.appendChild(chipMaestro);

        // Crear chip para limpiar todos los filtros
        const chipLimpiar = document.createElement('div');
        chipLimpiar.className = 'chip limpiar';
        chipLimpiar.innerHTML = '🧹 Resetear Todo';
        chipLimpiar.style.marginBottom = '8px';
        chipLimpiar.style.width = '100%';
        chipLimpiar.style.justifyContent = 'center';
        chipLimpiar.addEventListener('click', function () {
          limpiarFiltros();
        });
        tiposContainer.appendChild(chipLimpiar);

        // Crear chips individuales para cada tipo de delito
        tiposUnicos.forEach(tipo => {
          const chip = document.createElement('div');
          chip.className = 'chip activo';
          chip.dataset.tipo = tipo;
          chip.innerHTML = tipo;

          chip.addEventListener('click', function () {
            // Toggle del estado activo
            this.classList.toggle('activo');

            // Actualizar chip maestro
            actualizarChipMaestro();

            // Aplicar filtros automáticamente
            aplicarFiltros();
          });

          tiposContainer.appendChild(chip);
        });

        // Obtener años únicos
        const anos = [...new Set(delitosOriginales.map(d => {
          let ano;

          // Manejar diferentes formatos de fecha
          if (typeof d.fecha === 'string' && d.fecha.includes('/')) {
            // Formato DD/MM/YYYY
            const fecha = d.fecha.split('/');
            ano = fecha[2];
          } else if (typeof d.fecha === 'number') {
            // Timestamp
            const fechaObj = new Date(d.fecha);
            ano = fechaObj.getFullYear().toString();
          } else if (typeof d.fecha === 'string' && d.fecha.includes('-')) {
            // Formato YYYY-MM-DD
            ano = d.fecha.split('-')[0];
          } else {
            // Intentar crear fecha y extraer año
            try {
              const fechaObj = new Date(d.fecha);
              ano = fechaObj.getFullYear().toString();
            } catch (error) {
              console.warn('Formato de fecha no reconocido:', d.fecha);
              ano = 'Desconocido';
            }
          }

          return ano;
        }).filter(ano => ano && ano !== 'Desconocido' && ano !== 'NaN'))].sort();

        const anoSelect = document.getElementById('filtro-ano');
        // Limpiar opciones existentes excepto la primera
        while (anoSelect.children.length > 1) {
          anoSelect.removeChild(anoSelect.lastChild);
        }

        anos.forEach(ano => {
          const option = document.createElement('option');
          option.value = ano;
          option.textContent = ano;
          anoSelect.appendChild(option);
        });

        console.log('Años encontrados:', anos);
        console.log('Filtros inicializados correctamente con chips');
      } catch (error) {
        console.error('Error inicializando filtros:', error);
      }
    }

    // Nueva función para actualizar el estado del chip maestro
    function actualizarChipMaestro() {
      try {
        const chipMaestro = document.getElementById('chip-maestro-tipos');
        const chipsIndividuales = document.querySelectorAll('.chip:not(.maestro):not(.limpiar)');

        const todosActivos = Array.from(chipsIndividuales).every(chip => chip.classList.contains('activo'));
        const algunoActivo = Array.from(chipsIndividuales).some(chip => chip.classList.contains('activo'));

        if (todosActivos) {
          chipMaestro.classList.add('activo');
          chipMaestro.innerHTML = '✅ Todos los tipos';
        } else if (algunoActivo) {
          chipMaestro.classList.remove('activo');
          chipMaestro.innerHTML = '◐ Algunos tipos';
        } else {
          chipMaestro.classList.remove('activo');
          chipMaestro.innerHTML = '❌ Ningún tipo';
        }
      } catch (error) {
        console.error('Error actualizando chip maestro:', error);
      }
    }

    function aplicarFiltros() {
      try {
        const anoSeleccionado = document.getElementById('filtro-ano').value;
        const nivelRiesgo = parseInt(document.getElementById('nivel-riesgo').value);

        // Obtener tipos de delito seleccionados
        const tiposSeleccionados = [];
        document.querySelectorAll('#tipos-delito .chip.activo:not(.maestro)').forEach(chip => {
          tiposSeleccionados.push(chip.dataset.tipo);
        });

        console.log('Aplicando filtros:', {
          anoSeleccionado, nivelRiesgo,
          tiposSeleccionados: tiposSeleccionados.length
        });

        // Filtrar datos
        let datosFiltrados = delitosOriginales.filter(delito => {
          // Filtro por tipo de delito
          if (tiposSeleccionados.length > 0 && !tiposSeleccionados.includes(delito.tipoDelito)) {
            return false;
          }

          // Filtro por año
          if (anoSeleccionado) {
            let anoDelito;

            // Manejar diferentes formatos de fecha
            if (typeof delito.fecha === 'string' && delito.fecha.includes('/')) {
              // Formato DD/MM/YYYY
              anoDelito = delito.fecha.split('/')[2];
            } else if (typeof delito.fecha === 'number') {
              // Timestamp
              const fechaObj = new Date(delito.fecha);
              anoDelito = fechaObj.getFullYear().toString();
            } else if (typeof delito.fecha === 'string' && delito.fecha.includes('-')) {
              // Formato YYYY-MM-DD
              anoDelito = delito.fecha.split('-')[0];
            } else {
              // Intentar crear fecha y extraer año
              try {
                const fechaObj = new Date(delito.fecha);
                anoDelito = fechaObj.getFullYear().toString();
              } catch (error) {
                anoDelito = null;
              }
            }

            if (anoDelito !== anoSeleccionado) return false;
          }

          return true;
        });

        // Aplicar filtro de nivel de riesgo si está activo
        if (nivelRiesgo > 1) {
          datosFiltrados = filtrarPorNivelRiesgo(datosFiltrados, nivelRiesgo);
        }

        // Actualizar datos globales
        delitosData = datosFiltrados;

        // Limpiar capas existentes
        puntosLayer.clearLayers();
        zonasRiesgoLayer.clearLayers();
        zonasCercanasLayer.clearLayers();  // Limpiar zonas cercanas
        iconosZonasLayer.clearLayers();    // Limpiar iconos de zonas cercanas
        if (leyendaControl) {
          map.removeControl(leyendaControl);
        }

        // Recrear visualizaciones
        if (delitosData.length > 0) {
          crearPuntosDelitos();
          crearZonasRiesgoSimples();
          crearZonasCercanas();  // Recrear zonas cercanas
          actualizarEstadisticas();
        }

        // Mostrar resultados del filtro
        mostrarResultadosFiltro(datosFiltrados.length, delitosOriginales.length);

        console.log(`Filtros aplicados: ${datosFiltrados.length} de ${delitosOriginales.length} delitos`);
        mostrarNotificacion(`✨ Filtros aplicados: ${datosFiltrados.length} delitos mostrados`);
      } catch (error) {
        console.error('Error aplicando filtros:', error);
        mostrarError('Error aplicando filtros: ' + error.message);
      }
    }

    function limpiarFiltros() {
      try {
        // Restaurar datos originales
        delitosData = [...delitosOriginales];

        // Limpiar formulario
        document.getElementById('filtro-ano').value = '';
        document.getElementById('nivel-riesgo').value = '1';

        // Marcar todos los tipos de delito (incluyendo el maestro)
        document.querySelectorAll('#tipos-delito .chip:not(.limpiar)').forEach(chip => {
          chip.classList.add('activo');
        });

        // Asegurar que el chip maestro esté en el estado correcto
        const chipMaestro = document.getElementById('chip-maestro-tipos');
        if (chipMaestro) {
          chipMaestro.classList.add('activo');
          chipMaestro.innerHTML = '✅ Todos los tipos';
        }

        // Limpiar capas y recrear
        puntosLayer.clearLayers();
        zonasRiesgoLayer.clearLayers();
        zonasCercanasLayer.clearLayers();  // Limpiar zonas cercanas
        iconosZonasLayer.clearLayers();    // Limpiar iconos de zonas cercanas
        if (leyendaControl) {
          map.removeControl(leyendaControl);
        }

        crearPuntosDelitos();
        crearZonasRiesgoSimples();
        crearZonasCercanas();  // Recrear zonas cercanas
        actualizarEstadisticas();

        // Limpiar resultados
        document.getElementById('resultados-filtro').style.display = 'none';

        console.log('Filtros limpiados');
        mostrarNotificacion('🧹 Todos los filtros han sido limpiados');
      } catch (error) {
        console.error('Error limpiando filtros:', error);
      }
    }

    function mostrarResultadosFiltro(filtrados, total) {
      const porcentaje = ((filtrados / total) * 100).toFixed(1);
      const resultadosDiv = document.getElementById('resultados-filtro');
      resultadosDiv.style.display = 'block';
      resultadosDiv.innerHTML = `
        <strong>📊 Resultados del Filtro</strong><br>
        <br>Se muestran <span style="color: #7DA9FF; font-weight: bold;">${filtrados}</span> de ${total} delitos (${porcentaje}%)<br>
        <small>Los datos en el mapa han sido actualizados</small>
      `;
    }

    function filtrarPorNivelRiesgo(delitos, nivelMinimo) {
      try {
        // Agrupar delitos por proximidad (igual que en crearZonasRiesgoSimples)
        const grupos = [];
        const radio = 100; // 100 metros de radio

        delitos.forEach(delito => {
          let grupoEncontrado = false;

          for (let grupo of grupos) {
            const distancia = turf.distance(
              turf.point([delito.lng, delito.lat]),
              turf.point([grupo.centro.lng, grupo.centro.lat]),
              { units: 'meters' }
            );

            if (distancia <= radio) {
              grupo.delitos.push(delito);
              grupoEncontrado = true;
              break;
            }
          }

          if (!grupoEncontrado) {
            grupos.push({
              centro: { lat: delito.lat, lng: delito.lng },
              delitos: [delito]
            });
          }
        });

        // Filtrar grupos según el nivel mínimo y devolver los delitos
        const delitosFiltrados = [];
        grupos.forEach(grupo => {
          const cantidad = grupo.delitos.length;
          let nivelGrupo = 1; // Bajo por defecto

          if (cantidad >= 5) {
            nivelGrupo = 5; // Muy Alto
          } else if (cantidad >= 3) {
            nivelGrupo = 3; // Alto
          } else if (cantidad >= 2) {
            nivelGrupo = 2; // Medio
          }

          // Si el grupo cumple con el nivel mínimo, agregar sus delitos
          if (nivelGrupo >= nivelMinimo) {
            delitosFiltrados.push(...grupo.delitos);
          }
        });

        console.log(`Filtro nivel de riesgo: ${delitosFiltrados.length} delitos cumplen nivel ${nivelMinimo}`);
        return delitosFiltrados;

      } catch (error) {
        console.error('Error filtrando por nivel de riesgo:', error);
        return delitos; // Devolver datos originales en caso de error
      }
    }

    // Función para cambiar el tipo de mapa
    function cambiarTipoMapa() {
      try {
        // Cambiar al siguiente tipo de mapa
        tipoMapaActual = (tipoMapaActual + 1) % tiposMapas.length;

        // Remover la capa actual
        if (currentTileLayer) {
          map.removeLayer(currentTileLayer);
        }

        // Agregar la nueva capa
        currentTileLayer = L.tileLayer(tiposMapas[tipoMapaActual].url, {
          maxZoom: 20,
          attribution: tiposMapas[tipoMapaActual].attribution
        }).addTo(map);

        console.log('Mapa cambiado a:', tiposMapas[tipoMapaActual].nombre);

        // Mostrar notificación
        mostrarNotificacion(`🗺️ ${tiposMapas[tipoMapaActual].nombre}`);

      } catch (error) {
        console.error('Error cambiando tipo de mapa:', error);
        mostrarError('Error cambiando tipo de mapa: ' + error.message);
      }
    }

    // Event listeners para toggle de estadísticas y leyenda
    function toggleEstadisticas() {
      try {
        const estadisticasEl = document.getElementById('estadisticas');
        const botonEl = document.getElementById('btn-toggle-estadisticas');
        mostrandoEstadisticas = !mostrandoEstadisticas;

        if (mostrandoEstadisticas) {
          estadisticasEl.style.display = 'block';
          botonEl.classList.remove('inactivo');
          botonEl.classList.add('activo');
          mostrarNotificacion('📊 Estadísticas mostradas');
        } else {
          estadisticasEl.style.display = 'none';
          botonEl.classList.remove('activo');
          botonEl.classList.add('inactivo');
          mostrarNotificacion('📊 Estadísticas ocultadas');
        }
      } catch (error) {
        console.error('Error toggle estadísticas:', error);
      }
    }

    function toggleLeyenda() {
      try {
        const botonEl = document.getElementById('btn-toggle-leyenda');
        mostrandoLeyenda = !mostrandoLeyenda;

        if (mostrandoLeyenda) {
          // Recrear la leyenda apropiada según lo que esté visible
          if (mostrandoZonasCercanas) {
            crearLeyendaZonasCercanas(estadisticasZonasCercanas);
          } else {
            // Siempre crear la leyenda, incluso si no hay zonas de riesgo activas
            crearLeyendaZonas();
          }
          botonEl.classList.remove('inactivo');
          botonEl.classList.add('activo');
          mostrarNotificacion('🔍 Leyenda mostrada');
        } else {
          // Remover la leyenda
          if (leyendaControl) {
            map.removeControl(leyendaControl);
            leyendaControl = null;
          }
          botonEl.classList.remove('activo');
          botonEl.classList.add('inactivo');
          mostrarNotificacion('🔍 Leyenda ocultada');
        }
      } catch (error) {
        console.error('Error toggle leyenda:', error);
      }
    }

    // Función para inicializar el estado visual de los botones
    function inicializarEstadoBotones() {
      try {
        // Botón de puntos
        const btnPuntos = document.getElementById('btn-toggle-puntos');
        if (mostrandoPuntos) {
          btnPuntos.classList.add('activo');
          btnPuntos.classList.remove('inactivo');
        } else {
          btnPuntos.classList.add('inactivo');
          btnPuntos.classList.remove('activo');
        }

        // Botón de zonas
        const btnZonas = document.getElementById('btn-toggle-zonas');
        if (mostrandoZonas) {
          btnZonas.classList.add('activo');
          btnZonas.classList.remove('inactivo');
        } else {
          btnZonas.classList.add('inactivo');
          btnZonas.classList.remove('activo');
        }

        // Botón de estadísticas
        const btnEstadisticas = document.getElementById('btn-toggle-estadisticas');
        if (mostrandoEstadisticas) {
          btnEstadisticas.classList.add('activo');
          btnEstadisticas.classList.remove('inactivo');
        } else {
          btnEstadisticas.classList.add('inactivo');
          btnEstadisticas.classList.remove('activo');
        }

        // Botón de leyenda
        const btnLeyenda = document.getElementById('btn-toggle-leyenda');
        if (mostrandoLeyenda) {
          btnLeyenda.classList.add('activo');
          btnLeyenda.classList.remove('inactivo');
        } else {
          btnLeyenda.classList.add('inactivo');
          btnLeyenda.classList.remove('activo');
        }

        // Botón de zonas cercanas
        const btnZonasCercanas = document.getElementById('btn-toggle-zonas-cercanas');
        if (mostrandoZonasCercanas) {
          btnZonasCercanas.classList.add('activo');
          btnZonasCercanas.classList.remove('inactivo');
        } else {
          btnZonasCercanas.classList.add('inactivo');
          btnZonasCercanas.classList.remove('activo');
        }

        console.log('Estado inicial de botones configurado:', {
          puntos: mostrandoPuntos,
          zonas: mostrandoZonas,
          zonasCercanas: mostrandoZonasCercanas,
          estadisticas: mostrandoEstadisticas,
          leyenda: mostrandoLeyenda
        });

        // Informar al usuario sobre el estado inicial
        const estadoInicial = [];
        if (mostrandoZonas) estadoInicial.push('🔵 Zonas activas');
        if (mostrandoZonasCercanas) estadoInicial.push('🏘️ Zonas cercanas activas');
        if (mostrandoPuntos) estadoInicial.push('📍 Puntos activos');
        if (!mostrandoZonas && !mostrandoPuntos && !mostrandoZonasCercanas) estadoInicial.push('❌ Todo desactivado');

        if (estadoInicial.length > 0) {
          setTimeout(() => {
            mostrarNotificacion(`ℹ️ Estado inicial: ${estadoInicial.join(', ')}`, 4000);
          }, 2000);
        }

      } catch (error) {
        console.error('Error inicializando estado de botones:', error);
      }
    }

    // Función para ajustar automáticamente la altura si hay problemas de scroll
    function ajustarAlturaAutomaticamente() {
      try {
        // Verificar si estamos en móvil
        const esMobileLocal = esMobile();
        if (!esMobileLocal) return;

        // Medir la altura total de los elementos
        const header = document.querySelector('.header');
        const mapaContainer = document.querySelector('.mapa-container');

        if (!header || !mapaContainer) return;

        const alturaHeader = header.offsetHeight;
        const alturaViewport = window.innerHeight;
        const espacioDisponibleParaMapa = alturaViewport - alturaHeader - 40; // 40px para márgenes

        // Si el header ocupa más del 50% de la pantalla en móvil, hacer ajustes
        if (alturaHeader > alturaViewport * 0.5) {
          console.log('🔧 Ajustando interfaz: Header muy alto para móvil');

          // Aplicar ajustes de emergencia
          const style = document.createElement('style');
          style.textContent = `
            @media (max-width: 768px) {
              .tipos-chips { max-height: 120px !important; }
              .filtro-card { padding: 10px !important; }
              .filtro-card h3 { font-size: 0.9rem !important; margin-bottom: 6px !important; }
              .subtitle { margin-bottom: 8px !important; }
              .header h1 { margin-bottom: 4px !important; }
              .chip { padding: 6px 8px !important; font-size: 0.75rem !important; }
            }
          `;
          document.head.appendChild(style);

          mostrarNotificacion('🔧 Interfaz optimizada para tu pantalla', 3000);
        }

        // Ajustar altura del mapa
        const mapa = document.getElementById('map');
        if (mapa && espacioDisponibleParaMapa > 200) {
          // Nunca por debajo de 360px: un mapa de 200px no es usable
          const alturaMapaOptima = Math.max(360, Math.min(espacioDisponibleParaMapa, window.innerHeight * 0.6));
          mapa.style.height = alturaMapaOptima + 'px';
        }

        console.log(`📏 Ajuste automático - Header: ${alturaHeader}px, Viewport: ${alturaViewport}px`);

      } catch (error) {
        console.error('Error en ajuste automático:', error);
      }
    }

    // Ejecutar ajuste automático cuando todo esté cargado
    window.addEventListener('load', function () {
      setTimeout(ajustarAlturaAutomaticamente, 1000);
    });

    // Ejecutar también al cambiar orientación
    window.addEventListener('orientationchange', function () {
      setTimeout(ajustarAlturaAutomaticamente, 500);
    });

    // Ejecutar al redimensionar ventana
    window.addEventListener('resize', function () {
      clearTimeout(window.resizeTimer);
      window.resizeTimer = setTimeout(ajustarAlturaAutomaticamente, 300);
    });

    // Función para detectar dispositivos móviles
    function esMobile() {
      return window.innerWidth <= 768 || /Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    }

    // Función para configurar estados iniciales según dispositivo
    function configurarEstadosIniciales() {
      if (esMobile()) {
        mostrandoEstadisticas = false;  // Ocultar estadísticas en móvil
        mostrandoLeyenda = false;       // Ocultar leyenda en móvil
        console.log('📱 Dispositivo móvil detectado - Estadísticas y leyenda ocultas por defecto');
      } else {
        mostrandoEstadisticas = true;   // Mostrar estadísticas en desktop
        mostrandoLeyenda = true;        // Mostrar leyenda en desktop
        console.log('🖥️ Dispositivo desktop detectado - Estadísticas y leyenda visibles por defecto');
      }
    }

    // Funciones para modo fullscreen
    function toggleFullscreen() {
      if (enFullscreen) {
        salirFullscreen();
      } else {
        entrarFullscreen();
      }
    }

    function entrarFullscreen() {
      try {
        const mapaContainer = document.querySelector('.mapa-container');
        const botonFullscreen = document.getElementById('btn-fullscreen');

        // Agregar clase fullscreen
        mapaContainer.classList.add('fullscreen');
        enFullscreen = true;

        // Actualizar botón
        botonFullscreen.classList.add('fullscreen-activo');
        botonFullscreen.innerHTML = '🔲 Salir Pantalla Completa';

        // Invalidar tamaño del mapa para que se redibuje correctamente
        setTimeout(() => {
          if (map) {
            map.invalidateSize();
          }
        }, 100);

        // Ocultar scroll del body
        document.body.style.overflow = 'hidden';

        console.log('🔳 Modo fullscreen activado');
        mostrarNotificacion('🔳 Modo pantalla completa activado', 2000);

      } catch (error) {
        console.error('Error entrando a fullscreen:', error);
        mostrarNotificacion('❌ Error activando pantalla completa', 2000);
      }
    }

    function salirFullscreen() {
      try {
        const mapaContainer = document.querySelector('.mapa-container');
        const botonFullscreen = document.getElementById('btn-fullscreen');

        // Quitar clase fullscreen
        mapaContainer.classList.remove('fullscreen');
        enFullscreen = false;

        // Actualizar botón
        botonFullscreen.classList.remove('fullscreen-activo');
        botonFullscreen.innerHTML = '🔳 Pantalla Completa';

        // Invalidar tamaño del mapa para que se redibuje correctamente
        setTimeout(() => {
          if (map) {
            map.invalidateSize();
          }
        }, 100);

        // Restaurar scroll del body
        document.body.style.overflow = '';

        console.log('🔲 Modo fullscreen desactivado');
        mostrarNotificacion('🔲 Pantalla completa desactivada', 2000);

      } catch (error) {
        console.error('Error saliendo de fullscreen:', error);
        mostrarNotificacion('❌ Error desactivando pantalla completa', 2000);
      }
    }

    // Función para manejar la tecla ESC
    function manejarTeclaEscape(event) {
      if (event.key === 'Escape' && enFullscreen) {
        salirFullscreen();
      }
    }

    // Crear zonas cercanas desde el archivo poligonos_zonas.js
    function crearZonasCercanas() {
      try {
        // Verificar que el archivo esté cargado
        if (typeof poligonos === 'undefined' || !poligonos || poligonos.length === 0) {
          console.warn('Archivo poligonos_zonas.js no encontrado o vacío');
          mostrarNotificacion('⚠️ No se pudieron cargar las zonas cercanas', 3000);
          return;
        }

        // Limpiar la capa antes de agregar nuevos polígonos
        zonasCercanasLayer.clearLayers();
        iconosZonasLayer.clearLayers();  // Limpiar iconos también

        let poligonosAgregados = 0;
        const estadisticasZonas = {
          parques: 0,
          escuelas: 0,
          baldios: 0,
          bomberos: 0,
          iglesia: 0,
          otros: 0
        };

        // Función para categorizar polígonos por color
        function categorizarPorColor(fillColor) {
          const color = fillColor.toLowerCase();

          // Debug: mostrar el color original
          console.log('🎨 Analizando color:', fillColor, '-> normalizado:', color);

          // Verificaciones específicas para colores exactos que hemos visto
          if (color === '#4c9458') {
            console.log('🟢 DETECTADO COLOR ESPECÍFICO #4c9458 - ES PARQUE');
            return {
              tipo: 'parque',
              color: '#28a745',
              emoji: '🌳',
              nombre: 'Área Verde/Parque'
            };
          }

          if (color === '#fff') {
            console.log('⚪ DETECTADO COLOR ESPECÍFICO #fff - ES BALDÍO');
            return {
              tipo: 'baldio',
              color: '#6c757d',
              emoji: '🏗️',
              nombre: 'Zona Baldía'
            };
          }

          if (color === '#a5a654' || color === '#c4ca72' || color === '#828f42') {
            console.log('🟡 DETECTADO COLOR ESPECÍFICO DE ESCUELA');
            return {
              tipo: 'escuela',
              color: '#ffc107',
              emoji: '🏫',
              nombre: 'Escuela'
            };
          }

          // Verificar si es verde (parques/áreas verdes) - más flexible
          if (color.includes('green') || color.includes('verde') ||
            color.includes('#57985d') || color.includes('#488e49') || color.includes('#28802e') ||
            color.includes('#378b50') || color.includes('#388a3e') || color.includes('#43936a') ||
            color.includes('#50a551') || color.includes('#4d9d4f') || color.includes('#3b874e') ||
            color.includes('#347447') || color.includes('#3b883a') || color.includes('#3c8b5a') ||
            color.includes('#337a4e') || color.includes('#377647') || color.includes('#43845f') ||
            color.includes('#4b8b5e') || color.includes('#3f8d44') || color.includes('#52985e') ||
            color.includes('#4e9041') || color.includes('#4c944d') || color.includes('#4c9458') ||
            // Agregar más variaciones de verde
            color.includes('#2e7d32') || color.includes('#4caf50') || color.includes('#66bb6a') ||
            color.includes('#81c784') || color.includes('#a5d6a7') || color.includes('#c8e6c9')) {
            console.log('✅ DETECTADO COMO PARQUE por color verde');
            return {
              tipo: 'parque',
              color: '#28a745', // Verde consistente
              emoji: '🌳',
              nombre: 'Área Verde/Parque'
            };
          }

          // Verificar si es amarillo (escuelas) - más flexible
          if (color.includes('yellow') || color.includes('amarillo') ||
            color.includes('#a5a654') || color.includes('#c4ca72') || color.includes('#828f42') ||
            color.includes('#9fa14a') || color.includes('#c4ca72') ||
            // Agregar más variaciones de amarillo
            color.includes('#ffeb3b') || color.includes('#fff176') || color.includes('#ffee58') ||
            color.includes('#ffc107') || color.includes('#ffb300') || color.includes('#ffa000')) {
            console.log('✅ DETECTADO COMO ESCUELA por color amarillo');
            return {
              tipo: 'escuela',
              color: '#ffc107', // Amarillo consistente
              emoji: '🏫',
              nombre: 'Escuela'
            };
          }

          // Verificar si es gris/negro/blanco (zonas baldías) - más flexible
          if (color.includes('gray') || color.includes('grey') || color.includes('gris') ||
            color.includes('#2b2b36') || color.includes('#353741') || color.includes('#3f4150') ||
            color.includes('#fff') || color.includes('#ffffff') ||
            // Agregar más variaciones de gris
            color.includes('#9e9e9e') || color.includes('#757575') || color.includes('#616161') ||
            color.includes('#424242') || color.includes('#212121') || color.includes('#000000') ||
            color.includes('#f5f5f5') || color.includes('#eeeeee') || color.includes('#e0e0e0')) {
            console.log('✅ DETECTADO COMO BALDÍO por color gris/blanco');
            return {
              tipo: 'baldio',
              color: '#6c757d', // Gris consistente
              emoji: '🏗️',
              nombre: 'Zona Baldía'
            };
          }

          // Verificar si es rojo (bomberos) - más flexible
          if (color.includes('red') || color.includes('rojo') ||
            color.includes('#c34646') ||
            // Agregar más variaciones de rojo
            color.includes('#f44336') || color.includes('#e53935') || color.includes('#d32f2f') ||
            color.includes('#c62828') || color.includes('#b71c1c') || color.includes('#ff5722') ||
            color.includes('#dc3545') || color.includes('#ff1744')) {
            console.log('✅ DETECTADO COMO BOMBEROS por color rojo');
            return {
              tipo: 'bomberos',
              color: '#dc3545', // Rojo consistente
              emoji: '🚒',
              nombre: 'Estación de Bomberos'
            };
          }

          // Verificar si es morado/púrpura (iglesias) - más flexible
          if (color.includes('purple') || color.includes('violet') || color.includes('morado') ||
            color.includes('#594087') ||
            // Agregar más variaciones de morado
            color.includes('#9c27b0') || color.includes('#8e24aa') || color.includes('#7b1fa2') ||
            color.includes('#6a1b9a') || color.includes('#4a148c') || color.includes('#673ab7') ||
            color.includes('#6f42c1') || color.includes('#5e35b1')) {
            console.log('✅ DETECTADO COMO IGLESIA por color morado');
            return {
              tipo: 'iglesia',
              color: '#6f42c1', // Morado consistente
              emoji: '🏠',
              nombre: 'Iglesia'
            };
          }

          // Verificar si es azul (otros servicios) - más flexible
          if (color.includes('blue') || color.includes('azul') ||
            // Agregar variaciones de azul
            color.includes('#2196f3') || color.includes('#1976d2') || color.includes('#1565c0') ||
            color.includes('#0d47a1') || color.includes('#03a9f4') || color.includes('#00bcd4') ||
            color.includes('#17a2b8') || color.includes('#007bff')) {
            console.log('✅ DETECTADO COMO OTROS por color azul');
            return {
              tipo: 'otros',
              color: '#17a2b8', // Azul para otros
              emoji: '📍',
              nombre: 'Zona de Servicios'
            };
          }

          // Si no coincide con ningún color conocido, categorizar como "otros" y mostrar debug
          console.warn('❌ COLOR NO RECONOCIDO:', fillColor, '-> Categorizando como "otros"');
          return {
            tipo: 'otros',
            color: '#17a2b8', // Azul para otros
            emoji: '📍',
            nombre: 'Zona de Interés'
          };
        }

        // Procesar cada feature collection
        poligonos.forEach((featureCollection, index) => {
          if (featureCollection.features && Array.isArray(featureCollection.features)) {
            featureCollection.features.forEach((feature, featureIndex) => {
              try {
                if (feature.geometry && feature.geometry.type === 'Polygon') {

                  // Obtener propiedades del polígono
                  const properties = feature.properties || {};
                  const fillColorOriginal = properties.fill || '#3388ff';

                  // Debug detallado para cada polígono
                  console.log(`\n--- PROCESANDO POLÍGONO ${poligonosAgregados + 1} ---`);
                  console.log('Propiedades completas:', properties);
                  console.log('Color fill:', fillColorOriginal);
                  console.log('¿Tiene propiedad Escuela?', properties.hasOwnProperty('Escuela'), '- Valor:', properties.Escuela);
                  console.log('¿Tiene propiedad Parque?', properties.hasOwnProperty('Parque'), '- Valor:', properties.Parque);
                  console.log('¿Tiene propiedad parque?', properties.hasOwnProperty('parque'), '- Valor:', properties.parque);

                  // Función adicional para categorizar por propiedades
                  function categorizarPorPropiedades(props) {
                    // Buscar en todas las propiedades palabras clave
                    const propiedadesTexto = JSON.stringify(props).toLowerCase();

                    // Detectar escuelas - si la propiedad existe, es una escuela
                    if (props.hasOwnProperty('Escuela') || props.hasOwnProperty('escuela') ||
                      props.school ||
                      propiedadesTexto.includes('escuela') || propiedadesTexto.includes('school') ||
                      propiedadesTexto.includes('primaria') || propiedadesTexto.includes('secundaria') ||
                      propiedadesTexto.includes('colegio') || propiedadesTexto.includes('instituto')) {
                      console.log('✅ DETECTADO COMO ESCUELA por propiedades');
                      return {
                        tipo: 'escuela',
                        color: '#ffc107',
                        emoji: '🏫',
                        nombre: 'Escuela'
                      };
                    }

                    // Detectar parques - si la propiedad existe, es un parque
                    if (props.hasOwnProperty('Parque') || props.hasOwnProperty('parque') ||
                      props.park ||
                      propiedadesTexto.includes('parque') || propiedadesTexto.includes('park') ||
                      propiedadesTexto.includes('jardín') || propiedadesTexto.includes('jardin') ||
                      propiedadesTexto.includes('área verde') || propiedadesTexto.includes('verde')) {
                      console.log('✅ DETECTADO COMO PARQUE por propiedades');
                      return {
                        tipo: 'parque',
                        color: '#28a745',
                        emoji: '🌳',
                        nombre: 'Área Verde/Parque'
                      };
                    }

                    // Detectar bomberos
                    if (propiedadesTexto.includes('bombero') || propiedadesTexto.includes('fire') ||
                      propiedadesTexto.includes('emergencia') || propiedadesTexto.includes('rescate')) {
                      console.log('✅ DETECTADO COMO BOMBEROS por propiedades');
                      return {
                        tipo: 'bomberos',
                        color: '#dc3545',
                        emoji: '🚒',
                        nombre: 'Estación de Bomberos'
                      };
                    }

                    // Detectar iglesias
                    if (propiedadesTexto.includes('iglesia') || propiedadesTexto.includes('church') ||
                      propiedadesTexto.includes('templo') || propiedadesTexto.includes('capilla') ||
                      propiedadesTexto.includes('parroquia') || propiedadesTexto.includes('religioso')) {
                      console.log('✅ DETECTADO COMO IGLESIA por propiedades');
                      return {
                        tipo: 'iglesia',
                        color: '#6f42c1',
                        emoji: '🏠',
                        nombre: 'Iglesia'
                      };
                    }

                    console.log('❌ NO detectado por propiedades, intentando por color...');
                    return null; // No se encontró categoría por propiedades
                  }

                  // Intentar categorizar primero por propiedades, luego por color
                  let categoria = categorizarPorPropiedades(properties);
                  if (!categoria) {
                    categoria = categorizarPorColor(fillColorOriginal);
                    console.log('✅ CATEGORIZADO POR COLOR como:', categoria.tipo);
                  } else {
                    console.log('✅ CATEGORIZADO POR PROPIEDADES como:', categoria.tipo);
                  }

                  // Corregir el incremento de estadísticas
                  const tipoCategoria = categoria.tipo;
                  if (tipoCategoria === 'parque') {
                    estadisticasZonas.parques++;
                    console.log(`📊 INCREMENTANDO parques: ahora es ${estadisticasZonas.parques}`);
                  } else if (tipoCategoria === 'escuela') {
                    estadisticasZonas.escuelas++;
                    console.log(`📊 INCREMENTANDO escuelas: ahora es ${estadisticasZonas.escuelas}`);
                  } else if (tipoCategoria === 'baldio') {
                    estadisticasZonas.baldios++;
                    console.log(`📊 INCREMENTANDO baldios: ahora es ${estadisticasZonas.baldios}`);
                  } else if (tipoCategoria === 'bomberos') {
                    estadisticasZonas.bomberos++;
                    console.log(`📊 INCREMENTANDO bomberos: ahora es ${estadisticasZonas.bomberos}`);
                  } else if (tipoCategoria === 'iglesia') {
                    estadisticasZonas.iglesia++;
                    console.log(`📊 INCREMENTANDO iglesia: ahora es ${estadisticasZonas.iglesia}`);
                  } else if (tipoCategoria === 'otros') {
                    estadisticasZonas.otros++;
                    console.log(`📊 INCREMENTANDO otros: ahora es ${estadisticasZonas.otros}`);
                  }

                  console.log('📈 Estado actual de estadísticas:', estadisticasZonas);

                  // Crear el polígono de Leaflet con color categorizado
                  const polygon = L.polygon(feature.geometry.coordinates[0].map(coord => [coord[1], coord[0]]), {
                    fillColor: categoria.color,
                    color: categoria.color,
                    weight: 2,
                    opacity: 0.8,
                    fillOpacity: 0.4
                  });

                  // Crear popup con información categorizada
                  let popupContent = `
                    <div style="text-align: center; font-size: 14px;">
                      <strong>${categoria.emoji} ${categoria.nombre}</strong><br>
                      <span style="background: ${categoria.color}; color: white; padding: 2px 8px; border-radius: 5px; font-size: 12px;">
                        ${categoria.tipo.toUpperCase()}
                      </span><br><br>
                  `;

                  // Agregar propiedades específicas si existen
                  if (properties.Escuela && properties.Escuela.trim()) {
                    popupContent += `<br>🏫 Escuela: ${properties.Escuela}`;
                  }
                  if (properties.Parque || properties.parque) {
                    const nombreParque = properties.Parque || properties.parque;
                    if (nombreParque.trim()) {
                      popupContent += `<br>🌳 Parque: ${nombreParque}`;
                    }
                  }

                  popupContent += `
                      <br><br><small>Zona #${poligonosAgregados + 1} - Categorizada automáticamente</small>
                    </div>
                  `;

                  polygon.bindPopup(popupContent);

                  // Agregar tooltip al pasar el mouse
                  polygon.bindTooltip(`${categoria.emoji} ${categoria.nombre}`, {
                    permanent: false,
                    direction: 'center',
                    className: 'zona-tooltip'
                  });

                  // Agregar el polígono a la capa
                  zonasCercanasLayer.addLayer(polygon);

                  // Crear icono en el centro del polígono
                  try {
                    // Calcular el centroide del polígono
                    const coords = feature.geometry.coordinates[0];
                    let latSum = 0, lngSum = 0;

                    coords.forEach(coord => {
                      latSum += coord[1];
                      lngSum += coord[0];
                    });

                    const centroLat = latSum / coords.length;
                    const centroLng = lngSum / coords.length;

                    // Crear icono personalizado
                    const iconoPersonalizado = L.divIcon({
                      html: categoria.emoji,
                      className: `icono-zona icono-${categoria.tipo}`,
                      iconSize: [32, 32],
                      iconAnchor: [16, 16]
                    });

                    // Crear marker con el icono
                    const iconoMarker = L.marker([centroLat, centroLng], {
                      icon: iconoPersonalizado,
                      zIndexOffset: 1000
                    });

                    // Agregar tooltip al icono
                    iconoMarker.bindTooltip(`${categoria.emoji} ${categoria.nombre}`, {
                      permanent: false,
                      direction: 'top',
                      className: 'zona-tooltip'
                    });

                    // Agregar el mismo popup que el polígono
                    iconoMarker.bindPopup(popupContent);

                    // Agregar el icono a la capa de iconos
                    iconosZonasLayer.addLayer(iconoMarker);

                  } catch (iconError) {
                    console.warn('Error creando icono para polígono:', iconError);
                  }

                  poligonosAgregados++;
                }
              } catch (featureError) {
                console.warn(`Error procesando feature ${featureIndex}:`, featureError);
              }
            });
          }
        });

        console.log(`✅ Zonas cercanas creadas: ${poligonosAgregados} polígonos`);
        console.log('📊 Estadísticas por tipo:', estadisticasZonas);

        // Resumen detallado para debug
        console.log('🔍 RESUMEN DETALLADO DE ZONAS:');
        console.log(`🌳 Parques/Áreas Verdes: ${estadisticasZonas.parques}`);
        console.log(`🏫 Escuelas: ${estadisticasZonas.escuelas}`);
        console.log(`🏗️ Zonas Baldías: ${estadisticasZonas.baldios}`);
        console.log(`🚒 Estaciones de Bomberos: ${estadisticasZonas.bomberos}`);
        console.log(`🏠 Iglesias: ${estadisticasZonas.iglesia}`);
        console.log(`📍 Otros Servicios: ${estadisticasZonas.otros}`);
        console.log(`📊 Total procesado: ${poligonosAgregados} polígonos`);

        // Guardar estadísticas globalmente
        estadisticasZonasCercanas = estadisticasZonas;

        if (poligonosAgregados > 0) {
          mostrarNotificacion(`✅ ${poligonosAgregados} zonas cercanas cargadas con iconos`, 3000);

          // Crear leyenda específica para zonas cercanas
          crearLeyendaZonasCercanas(estadisticasZonas);
        } else {
          mostrarNotificacion('⚠️ No se encontraron zonas válidas', 3000);
        }

      } catch (error) {
        console.error('Error creando zonas cercanas:', error);
        mostrarNotificacion('❌ Error cargando zonas cercanas', 3000);
      }
    }

    // Crear leyenda específica para zonas cercanas
    function crearLeyendaZonasCercanas(estadisticas) {
      try {
        // Solo crear la leyenda si debe estar visible
        if (!mostrandoLeyenda) {
          return;
        }

        // Primero remover la leyenda existente
        if (leyendaControl) {
          map.removeControl(leyendaControl);
        }

        leyendaControl = L.control({ position: 'bottomleft' });
        leyendaControl.onAdd = function () {
          const div = L.DomUtil.create('div', 'leyenda');

          // Título principal
          div.innerHTML = '<h3>Leyenda del Mapa</h3>';

          // Sección de zonas de riesgo (delitos)
          if (mostrandoZonas) {
            div.innerHTML += '<div style="border-bottom: 1px solid rgba(255,255,255,0.10); margin-bottom: 10px; padding-bottom: 8px;"><strong>🔍 Niveles de Seguridad</strong></div>';

            const nivelesSeguridad = [
              { nivel: 'Seguro', color: '#26de81', desc: '1 delito', emoji: '🟢' },
              { nivel: 'Precaución', color: '#ffa726', desc: '2 delitos', emoji: '🟡' },
              { nivel: 'Peligroso', color: '#ff6b7a', desc: '3-4 delitos', emoji: '🟠' },
              { nivel: 'Muy Peligroso', color: '#ff4757', desc: '5+ delitos', emoji: '🔴' }
            ];

            nivelesSeguridad.forEach(item => {
              div.innerHTML += `
                <div class="leyenda-item">
                  <div class="color-box" style="background: ${item.color}"></div>
                  <span>${item.emoji} ${item.nivel} (${item.desc})</span>
                </div>
              `;
            });
          }

          // Sección de zonas cercanas
          if (mostrandoZonasCercanas) {
            div.innerHTML += '<div style="border-bottom: 1px solid rgba(255,255,255,0.10); margin: 10px 0; padding-bottom: 8px;"><strong>🏘️ Zonas de Interés</strong></div>';

            const categoriasZonas = [
              { tipo: 'parque', nombre: 'Áreas Verdes/Parques', color: '#28a745', emoji: '🌳', cantidad: estadisticas.parques },
              { tipo: 'escuela', nombre: 'Escuelas', color: '#ffc107', emoji: '🏫', cantidad: estadisticas.escuelas },
              { tipo: 'baldio', nombre: 'Zonas Baldías', color: '#6c757d', emoji: '🏗️', cantidad: estadisticas.baldios },
              { tipo: 'bomberos', nombre: 'Estación de Bomberos', color: '#dc3545', emoji: '🚒', cantidad: estadisticas.bomberos },
              { tipo: 'iglesia', nombre: 'Iglesias', color: '#6f42c1', emoji: '🏠', cantidad: estadisticas.iglesia },
              { tipo: 'otros', nombre: 'Zonas de Servicios', color: '#17a2b8', emoji: '📍', cantidad: estadisticas.otros }
            ];

            categoriasZonas.forEach(item => {
              // Mostrar todos los elementos para debug, incluso los que tienen 0
              const cantidadTexto = item.cantidad > 0 ? `(${item.cantidad})` : '(0)';
              const estiloItem = item.cantidad === 0 ? 'opacity: 0.5;' : '';

              div.innerHTML += `
                <div class="leyenda-item" style="${estiloItem}">
                  <div class="color-box" style="background: ${item.color}"></div>
                  <span>${item.emoji} ${item.nombre} ${cantidadTexto}</span>
                </div>
              `;
            });
          }

          // Si no hay nada que mostrar
          if (!mostrandoZonas && !mostrandoZonasCercanas) {
            div.innerHTML += '<div style="text-align: center; color: var(--text-2); font-style: italic;">Activa las capas para ver la leyenda</div>';
          }

          return div;
        };
        leyendaControl.addTo(map);

      } catch (error) {
        console.error('Error creando leyenda de zonas cercanas:', error);
      }
    }

    // Crear puntos de delitos individuales
