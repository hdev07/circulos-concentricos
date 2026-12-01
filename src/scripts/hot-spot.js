// Variables globales
    let map;
    let currentMapType = 'dark';
    let poligonoLayer;
    let circulos = [];
    let mostrandoCirculos = true;
    let mostrandoEstadisticas = false;
    let delitosOriginales = [];
    let delitosData = [];
    let filtrosActivos = {
      tiposDelito: [],
      ano: '',
      nivelAnalisis: 1
    };

    // Polígono de CTM El Risco
    const poligonoElRisco = {
      "type": "Feature",
      "properties": {
        "name": "CTM El Risco",
        "description": "Área de CTM El Risco"
      },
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

    // Configuración de mapas base
    const mapLayers = {
      dark: {
        layer: L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png?key=__CARTO_KEY__', {
          attribution: '© OpenStreetMap © CARTO'
        }),
        name: 'Carto Oscuro'
      },
      osm: {
        layer: L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '© OpenStreetMap contributors'
        }),
        name: 'OpenStreetMap'
      },
      satellite: {
        layer: L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
          attribution: '© Esri'
        }),
        name: 'Satélite'
      },
      terrain: {
        layer: L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
          attribution: '© OpenTopoMap contributors'
        }),
        name: 'Terreno'
      }
    };

    // Función para verificar si un punto está dentro del polígono
    function puntoEnPoligono(lat, lng, poligono) {
      const coords = poligono.geometry.coordinates[0];
      let dentro = false;

      for (let i = 0, j = coords.length - 1; i < coords.length; j = i++) {
        const xi = coords[i][0], yi = coords[i][1];
        const xj = coords[j][0], yj = coords[j][1];

        if (((yi > lat) !== (yj > lat)) && (lng < (xj - xi) * (lat - yi) / (yj - yi) + xi)) {
          dentro = !dentro;
        }
      }

      return dentro;
    }

    // Función para calcular los hot spots distribuidos uniformemente
    function calcularHotSpots() {
      console.log('📊 Calculando hot spots distribuidos...');

      // Obtener límites del polígono
      const coords = poligonoElRisco.geometry.coordinates[0];
      let minLat = Infinity, maxLat = -Infinity;
      let minLng = Infinity, maxLng = -Infinity;

      coords.forEach(coord => {
        const lng = coord[0];
        const lat = coord[1];
        minLat = Math.min(minLat, lat);
        maxLat = Math.max(maxLat, lat);
        minLng = Math.min(minLng, lng);
        maxLng = Math.max(maxLng, lng);
      });

      console.log(`📍 Límites del polígono: Lat(${minLat.toFixed(6)} - ${maxLat.toFixed(6)}), Lng(${minLng.toFixed(6)} - ${maxLng.toFixed(6)})`);

      // Crear cuadrícula más densa para mejor cobertura con círculos de 50m
      const hotSpots = [];
      const filas = 5; // Aumentado a 5 filas
      const columnas = 6; // Aumentado a 6 columnas = 30 puntos base

      const deltaLat = (maxLat - minLat) / (filas + 1);
      const deltaLng = (maxLng - minLng) / (columnas + 1);

      // Crear puntos en cuadrícula regular más densa
      for (let fila = 1; fila <= filas; fila++) {
        for (let col = 1; col <= columnas; col++) {
          const lat = minLat + (deltaLat * fila);
          const lng = minLng + (deltaLng * col);

          // Verificar si el punto está dentro del polígono
          if (puntoEnPoligono(lat, lng, poligonoElRisco)) {
            hotSpots.push({
              lat: lat,
              lng: lng,
              fila: fila,
              columna: col,
              id: `${fila}-${col}`
            });
          }
        }
      }

      // Agregar puntos adicionales en los bordes y esquinas para mejor cobertura
      const puntosAdicionales = [
        // Puntos en bordes superiores e inferiores
        { lat: minLat + deltaLat * 0.3, lng: minLng + deltaLng * 1.5, id: 'borde-sup-1' },
        { lat: minLat + deltaLat * 0.3, lng: minLng + deltaLng * 3, id: 'borde-sup-2' },
        { lat: minLat + deltaLat * 0.3, lng: minLng + deltaLng * 4.5, id: 'borde-sup-3' },
        { lat: minLat + deltaLat * 5.7, lng: minLng + deltaLng * 1.5, id: 'borde-inf-1' },
        { lat: minLat + deltaLat * 5.7, lng: minLng + deltaLng * 3, id: 'borde-inf-2' },
        { lat: minLat + deltaLat * 5.7, lng: minLng + deltaLng * 4.5, id: 'borde-inf-3' },

        // Puntos en bordes laterales
        { lat: minLat + deltaLat * 2, lng: minLng + deltaLng * 0.3, id: 'borde-izq-1' },
        { lat: minLat + deltaLat * 3, lng: minLng + deltaLng * 0.3, id: 'borde-izq-2' },
        { lat: minLat + deltaLat * 4, lng: minLng + deltaLng * 0.3, id: 'borde-izq-3' },
        { lat: minLat + deltaLat * 2, lng: minLng + deltaLng * 6.7, id: 'borde-der-1' },
        { lat: minLat + deltaLat * 3, lng: minLng + deltaLng * 6.7, id: 'borde-der-2' },
        { lat: minLat + deltaLat * 4, lng: minLng + deltaLng * 6.7, id: 'borde-der-3' },

        // Puntos intermedios para mejor cobertura
        { lat: minLat + deltaLat * 1.5, lng: minLng + deltaLng * 2.5, id: 'inter-1' },
        { lat: minLat + deltaLat * 2.5, lng: minLng + deltaLng * 1.5, id: 'inter-2' },
        { lat: minLat + deltaLat * 3.5, lng: minLng + deltaLng * 2.5, id: 'inter-3' },
        { lat: minLat + deltaLat * 4.5, lng: minLng + deltaLng * 3.5, id: 'inter-4' },
        { lat: minLat + deltaLat * 2.5, lng: minLng + deltaLng * 4.5, id: 'inter-5' },
        { lat: minLat + deltaLat * 3.5, lng: minLng + deltaLng * 5.5, id: 'inter-6' }
      ];

      puntosAdicionales.forEach(punto => {
        if (puntoEnPoligono(punto.lat, punto.lng, poligonoElRisco)) {
          hotSpots.push(punto);
        }
      });

      // Tomar los primeros 20 hot spots para mejor rendimiento
      const hotSpotsFinales = hotSpots.slice(0, 20);

      // Calcular delitos en cada hot spot (radio de 50 metros)
      const radioInfluencia = 0.00045; // Aproximadamente 50 metros

      hotSpotsFinales.forEach((hotSpot, index) => {
        const delitosEnZona = delitosData.filter(delito => {
          const distancia = Math.sqrt(
            Math.pow(delito.lat - hotSpot.lat, 2) +
            Math.pow(delito.lng - hotSpot.lng, 2)
          );
          return distancia <= radioInfluencia;
        });

        // Contar tipos de delitos
        const tiposDelitos = {};
        delitosEnZona.forEach(delito => {
          if (!tiposDelitos[delito.tipoDelito]) {
            tiposDelitos[delito.tipoDelito] = 0;
          }
          tiposDelitos[delito.tipoDelito]++;
        });

        // Encontrar el tipo más común
        const tipoMasComun = Object.keys(tiposDelitos).length > 0
          ? Object.keys(tiposDelitos).reduce((a, b) => tiposDelitos[a] > tiposDelitos[b] ? a : b)
          : 'Sin delitos';

        hotSpot.cantidad = delitosEnZona.length;
        hotSpot.tipos = tiposDelitos;
        hotSpot.tipoMasComun = tipoMasComun;
        hotSpot.numero = index + 1;

        console.log(`🎯 Hot Spot #${index + 1}: ${delitosEnZona.length} delitos en radio de 50m`);
      });

      // Filtrar hot spots según nivel de análisis
      let hotSpotsFiltrados = hotSpotsFinales;

      switch (filtrosActivos.nivelAnalisis) {
        case 2: // Hot spots con delitos
          hotSpotsFiltrados = hotSpotsFinales.filter(hs => hs.cantidad > 0);
          break;
        case 3: // Riesgo moderado+
          hotSpotsFiltrados = hotSpotsFinales.filter(hs => hs.cantidad >= 4);
          break;
        case 4: // Alto riesgo+
          hotSpotsFiltrados = hotSpotsFinales.filter(hs => hs.cantidad >= 7);
          break;
        case 5: // Muy peligrosos
          hotSpotsFiltrados = hotSpotsFinales.filter(hs => hs.cantidad >= 10);
          break;
        default: // Mostrar todos
          hotSpotsFiltrados = hotSpotsFinales;
      }

      // Ordenar por cantidad de delitos (mayor a menor) para referencia
      const hotSpotsOrdenados = [...hotSpotsFiltrados].sort((a, b) => b.cantidad - a.cantidad);

      console.log('🔥 Hot Spots ordenados por peligrosidad:');
      hotSpotsOrdenados.forEach((hs, i) => {
        console.log(`${i + 1}. Hot Spot #${hs.numero}: ${hs.cantidad} delitos - ${hs.tipoMasComun}`);
      });

      return hotSpotsFiltrados;
    }

    // Función para obtener color según cantidad de delitos
    function obtenerColorHotSpot(cantidad) {
      if (cantidad === 0) return '#4caf50'; // Verde - Sin delitos
      if (cantidad <= 2) return '#8bc34a'; // Verde claro - Muy pocos delitos
      if (cantidad <= 4) return '#ffeb3b'; // Amarillo - Pocos delitos
      if (cantidad <= 7) return '#ff9800'; // Naranja - Delitos moderados
      if (cantidad <= 10) return '#ff5722'; // Rojo naranja - Muchos delitos
      return '#f44336'; // Rojo intenso - Zona muy peligrosa
    }

    // Función para obtener nivel de riesgo
    function obtenerNivelRiesgo(cantidad) {
      if (cantidad === 0) return { nivel: 'Muy Seguro', emoji: '🟢' };
      if (cantidad <= 2) return { nivel: 'Seguro', emoji: '🟢' };
      if (cantidad <= 4) return { nivel: 'Precaución', emoji: '🟡' };
      if (cantidad <= 7) return { nivel: 'Riesgo Moderado', emoji: '🟠' };
      if (cantidad <= 10) return { nivel: 'Riesgo Alto', emoji: '🔴' };
      return { nivel: 'Muy Peligroso', emoji: '⚫' };
    }

    // Función para obtener emoji según tipo de delito más común
    function obtenerEmojiDelito(tipoDelito) {
      const emojis = {
        'Robo': '🔓',
        'Violencia Familiar': '👨‍👩‍👧‍👦',
        'Fraude': '💳',
        'Amenazas': '⚠️',
        'Narcomenudeo': '💊',
        'Abuso Sexual': '🚫',
        'Lesiones Dolosas': '🤕',
        'Usurpación': '🏠',
        'Daño A La Propiedad': '🔨',
        'Tentativa': '⚡',
        'Extorsión': '💰',
        'Despojo': '📦',
        'Abuso De Confianza': '🤝',
        'Encubrimiento': '🕵️',
        'Allanamiento': '🚪'
      };

      return emojis[tipoDelito] || '📍';
    }

    // Función para agregar hot spots
    function agregarHotSpots() {
      // Limpiar círculos existentes
      circulos.forEach(circulo => map.removeLayer(circulo));
      circulos = [];

      if (!mostrandoCirculos) return;

      const hotSpots = calcularHotSpots();

      if (hotSpots.length === 0) {
        console.log('⚠️ No se pudieron crear hot spots');
        return;
      }

      hotSpots.forEach((hotSpot, index) => {
        const color = obtenerColorHotSpot(hotSpot.cantidad);
        const riesgo = obtenerNivelRiesgo(hotSpot.cantidad);
        const emoji = obtenerEmojiDelito(hotSpot.tipoMasComun);
        const radio = 50; // Radio fijo de 50 metros

        // Crear círculo
        const circulo = L.circle([hotSpot.lat, hotSpot.lng], {
          color: color,
          fillColor: color,
          fillOpacity: 0.5,
          radius: radio,
          weight: 2
        });

        // Crear contenido del popup
        let tiposTexto = 'No hay delitos registrados en esta área';
        if (Object.keys(hotSpot.tipos).length > 0) {
          tiposTexto = Object.keys(hotSpot.tipos)
            .map(tipo => `• ${tipo}: ${hotSpot.tipos[tipo]} casos`)
            .join('<br>');
        }

        const popupContent = `
          <div style="text-align: center; padding: 12px; min-width: 240px;">
            <h3 style="margin: 0 0 10px 0; color: var(--text);">
               Hot Spot #${hotSpot.numero}
</h3>
            <div style="background: ${color}; color: white; padding: 10px; border-radius: 8px; margin-bottom: 12px;">
              <strong>${riesgo.emoji} ${riesgo.nivel}</strong><br>
              <span style="font-size: 1.1rem;">${hotSpot.cantidad} delitos en 50m de radio</span>
            </div>
            <div style="text-align: left; font-size: 0.9rem; background: rgba(255,255,255,0.05); color: var(--text-2); padding: 10px; border-radius: 6px;">
              <strong>📍 Cobertura:</strong><br>
              Radio de 50 metros (${hotSpot.id})
              <br><br>
              <strong>🔍 Análisis de seguridad:</strong><br>
              ${hotSpot.cantidad > 0 ?
            `Delito principal: ${emoji} ${hotSpot.tipoMasComun}<br><br><strong>Distribución:</strong><br>${tiposTexto}` :
            '✅ Área completamente segura<br>Sin delitos registrados'
          }
            </div>
          </div>
        `;

        circulo.bindPopup(popupContent);

        // Tooltip al pasar el mouse
        circulo.bindTooltip(
          `🎯 Hot Spot #${hotSpot.numero}: ${riesgo.emoji} ${hotSpot.cantidad} delitos (50m)`,
          { permanent: false, direction: 'top' }
        );

        // Agregar al mapa y al array
        circulo.addTo(map);
        circulos.push(circulo);
      });

      console.log(`✅ ${hotSpots.length} hot spots de 50m distribuidos agregados`);

      // Actualizar leyenda
      actualizarLeyendaHotSpots(hotSpots);
    }

    // Función para actualizar la leyenda de hot spots
    function actualizarLeyendaHotSpots(hotSpots) {
      const leyenda = document.getElementById('leyenda');

      let contenidoLeyenda = `
        <h3>Leyenda</h3>
        <div class="leyenda-item">
          <div class="color-box" style="background-color: rgba(125, 169, 255, 0.3); border-color: #7DA9FF;"></div>
          <span>CTM El Risco</span>
        </div>
      `;

      if (mostrandoCirculos && hotSpots.length > 0) {
        contenidoLeyenda += `
          <div style="margin-top: 15px; border-top: 1px solid rgba(255,255,255,0.10); padding-top: 10px;">
            <h4 style="margin: 0 0 10px 0;">Hot Spots (Radio: 50m)</h4>
        `;

        // Niveles de riesgo actualizados para 50m
        const niveles = [
          { cantidad: 0, color: '#4caf50', texto: 'Muy Seguro', emoji: '🟢', desc: '0 delitos' },
          { cantidad: 1, color: '#8bc34a', texto: 'Seguro', emoji: '🟢', desc: '1-2 delitos' },
          { cantidad: 3, color: '#ffeb3b', texto: 'Precaución', emoji: '🟡', desc: '3-4 delitos' },
          { cantidad: 5, color: '#ff9800', texto: 'Riesgo Moderado', emoji: '🟠', desc: '5-7 delitos' },
          { cantidad: 8, color: '#ff5722', texto: 'Riesgo Alto', emoji: '🔴', desc: '8-10 delitos' },
          { cantidad: 11, color: '#f44336', texto: 'Muy Peligroso', emoji: '⚫', desc: '11+ delitos' }
        ];

        niveles.forEach(nivel => {
          contenidoLeyenda += `
            <div class="leyenda-item">
              <div class="color-box" style="background-color: ${nivel.color};"></div>
              <span>${nivel.emoji} ${nivel.texto} (${nivel.desc})</span>
            </div>
          `;
        });

        // Estadísticas generales
        const totalDelitos = hotSpots.reduce((sum, hs) => sum + hs.cantidad, 0);
        const hotSpotMasPeligroso = hotSpots.length > 0 ? hotSpots.reduce((max, hs) => hs.cantidad > max.cantidad ? hs : max, hotSpots[0]) : null;
        const hotSpotsSeguras = hotSpots.filter(hs => hs.cantidad === 0).length;

        contenidoLeyenda += `
          <div style="margin-top: 12px; padding-top: 8px; border-top: 1px solid rgba(255,255,255,0.10); font-size: 0.8rem; color: var(--text-2);">
            <strong>📊 Estadísticas:</strong><br>
            • Total de delitos: ${totalDelitos}<br>
            ${hotSpotMasPeligroso ? `• Hot Spot más peligroso: #${hotSpotMasPeligroso.numero} (${hotSpotMasPeligroso.cantidad} delitos)<br>` : ''}
            • Zonas seguras: ${hotSpotsSeguras}/${hotSpots.length}<br>
            • Radio de análisis: 50 metros c/u
          </div>
        `;

        contenidoLeyenda += '</div>';

        // Actualizar estadísticas flotantes
        document.getElementById('zonas-seguras').textContent = hotSpotsSeguras;
        document.getElementById('hotspots-num').textContent = hotSpots.length;
      }

      leyenda.innerHTML = contenidoLeyenda;
    }

    // Inicializar mapa
    function initMap() {
      // Crear mapa centrado en CTM El Risco
      const center = [19.509, -99.095];
      map = L.map('map').setView(center, 15);

      // Agregar capa base inicial
      mapLayers[currentMapType].layer.addTo(map);

      // Inicializar filtros
      inicializarFiltros();

      // Agregar polígono
      addPolygon();

      // Agregar hot spots
      agregarHotSpots();

      // Configurar controles
      setupControls();

      // Actualizar estadísticas iniciales
      actualizarEstadisticas();
    }

    // Agregar polígono al mapa
    function addPolygon() {
      const style = {
        fillColor: '#7DA9FF',
        weight: 3,
        opacity: 1,
        color: '#7DA9FF',
        fillOpacity: 0.3
      };

      poligonoLayer = L.geoJSON(poligonoElRisco, {
        style: style,
        onEachFeature: function (feature, layer) {
          if (feature.properties && feature.properties.name) {
            layer.bindPopup(`
              <div style="text-align: center; padding: 10px;">
                <h3 style="margin: 0 0 10px 0; color: var(--text);">${feature.properties.name}</h3>
                <p style="margin: 0; color: #7f8c8d;">${feature.properties.description}</p>
              </div>
            `);
          }
        }
      }).addTo(map);

      // Ajustar vista al polígono
      map.fitBounds(poligonoLayer.getBounds(), { padding: [20, 20] });
    }

    // Configurar controles
    function setupControls() {
      // Botón centrar
      document.getElementById('btn-centrar').addEventListener('click', function () {
        if (poligonoLayer) {
          map.fitBounds(poligonoLayer.getBounds(), { padding: [20, 20] });
        }
      });

      // Botón cambiar mapa
      document.getElementById('btn-cambiar-mapa').addEventListener('click', function () {
        const mapTypes = Object.keys(mapLayers);
        const currentIndex = mapTypes.indexOf(currentMapType);
        const nextIndex = (currentIndex + 1) % mapTypes.length;
        currentMapType = mapTypes[nextIndex];

        // Remover capa actual
        map.eachLayer(function (layer) {
          if (layer instanceof L.TileLayer) {
            map.removeLayer(layer);
          }
        });

        // Agregar nueva capa
        mapLayers[currentMapType].layer.addTo(map);

        // Actualizar texto del botón
        this.innerHTML = `🗺️ ${mapLayers[currentMapType].name}`;
      });

      // Botón toggle leyenda
      document.getElementById('btn-toggle-leyenda').addEventListener('click', function () {
        const leyenda = document.getElementById('leyenda');
        if (leyenda.style.display === 'none') {
          leyenda.style.display = 'block';
          this.innerHTML = '🔍 Ocultar Leyenda';
        } else {
          leyenda.style.display = 'none';
          this.innerHTML = '🔍 Mostrar Leyenda';
        }
      });

      // Botón toggle círculos de calor
      document.getElementById('btn-toggle-circulos').addEventListener('click', function () {
        mostrandoCirculos = !mostrandoCirculos;

        if (mostrandoCirculos) {
          agregarHotSpots();
          this.innerHTML = '🎯 Ocultar Hot Spots';
        } else {
          circulos.forEach(circulo => map.removeLayer(circulo));
          circulos = [];
          this.innerHTML = '🎯 Mostrar Hot Spots';

          // Actualizar leyenda sin círculos
          const leyenda = document.getElementById('leyenda');
          leyenda.innerHTML = `
            <h3>Leyenda</h3>
            <div class="leyenda-item">
              <div class="color-box" style="background-color: rgba(125, 169, 255, 0.3); border-color: #7DA9FF;"></div>
              <span>CTM El Risco</span>
            </div>
          `;
        }
      });

      // Botón toggle estadísticas
      document.getElementById('btn-toggle-estadisticas').addEventListener('click', function () {
        mostrandoEstadisticas = !mostrandoEstadisticas;
        const estadisticas = document.getElementById('estadisticas');

        if (mostrandoEstadisticas) {
          estadisticas.style.display = 'block';
          this.innerHTML = '📊 Ocultar Estadísticas';
        } else {
          estadisticas.style.display = 'none';
          this.innerHTML = '📊 Mostrar Estadísticas';
        }
      });
    }

    // Inicializar cuando se carga la página
    document.addEventListener('DOMContentLoaded', function () {
      initMap();
    });

    // Función para obtener los datos de delitos
    function obtenerDelitosData() {
      try {
        if (typeof DELITOS_DATA !== 'undefined' && DELITOS_DATA.length > 0) {
          console.log(`📊 Delitos cargados: ${DELITOS_DATA.length}`);
          return DELITOS_DATA;
        } else {
          throw new Error('No se encontraron datos de delitos');
        }
      } catch (error) {
        console.error('❌ Error obteniendo datos de delitos:', error);
        return [];
      }
    }

    // Función para inicializar los filtros
    function inicializarFiltros() {
      delitosOriginales = obtenerDelitosData();
      delitosData = [...delitosOriginales];

      // Crear chips de tipos de delito
      crearChipsTiposDelito();

      // Llenar select de años
      llenarSelectAnos();

      // Configurar event listeners
      configurarEventListeners();

      console.log('🔧 Filtros inicializados');
    }

    // Función para crear chips de tipos de delito
    function crearChipsTiposDelito() {
      const tiposContainer = document.getElementById('tipos-delito');
      const tiposUnicos = [...new Set(delitosOriginales.map(d => d.tipoDelito))].sort();
      tiposContainer.innerHTML = '';

      // Chip maestro para seleccionar/deseleccionar todos
      const chipMaestro = document.createElement('div');
      chipMaestro.className = 'chip maestro activo';
      chipMaestro.id = 'chip-maestro-tipos';
      chipMaestro.innerHTML = '✅ Todos los tipos';
      chipMaestro.addEventListener('click', function () {
        const estaActivo = this.classList.contains('activo');

        if (estaActivo) {
          this.classList.remove('activo');
          this.innerHTML = '❌ Ningún tipo';
          // Deseleccionar todos
          const chipsIndividuales = document.querySelectorAll('.chip:not(.maestro):not(.limpiar)');
          chipsIndividuales.forEach(chip => chip.classList.remove('activo'));
          filtrosActivos.tiposDelito = [];
        } else {
          this.classList.add('activo');
          this.innerHTML = '✅ Todos los tipos';
          // Seleccionar todos
          const chipsIndividuales = document.querySelectorAll('.chip:not(.maestro):not(.limpiar)');
          filtrosActivos.tiposDelito = [];
          chipsIndividuales.forEach(chip => {
            chip.classList.add('activo');
            filtrosActivos.tiposDelito.push(chip.dataset.tipo);
          });
        }

        // Aplicar filtros automáticamente
        aplicarFiltros();

        // Mostrar notificación
        mostrarNotificacion(!estaActivo ? '✅ Todos los tipos seleccionados' : '❌ Todos los tipos deseleccionados');
      });
      tiposContainer.appendChild(chipMaestro);

      // Crear chip para limpiar todos los filtros
      const chipLimpiar = document.createElement('div');
      chipLimpiar.className = 'chip limpiar';
      chipLimpiar.innerHTML = '🧹 Resetear Todo';
      chipLimpiar.style.marginBottom = '8px';
      chipLimpiar.style.width = '100%';
      chipLimpiar.style.justifyContent = 'center';
      chipLimpiar.addEventListener('click', limpiarFiltros);
      tiposContainer.appendChild(chipLimpiar);

      // Chips individuales - todos activos por defecto
      tiposUnicos.forEach(tipo => {
        const chip = document.createElement('div');
        chip.className = 'chip activo';
        chip.dataset.tipo = tipo;
        chip.innerHTML = `${obtenerEmojiDelito(tipo)} ${tipo}`;
        chip.addEventListener('click', function () {
          this.classList.toggle('activo');

          if (this.classList.contains('activo')) {
            if (!filtrosActivos.tiposDelito.includes(tipo)) {
              filtrosActivos.tiposDelito.push(tipo);
            }
          } else {
            filtrosActivos.tiposDelito = filtrosActivos.tiposDelito.filter(t => t !== tipo);
          }

          // Actualizar chip maestro
          actualizarChipMaestro();

          // Aplicar filtros automáticamente
          aplicarFiltros();
        });
        tiposContainer.appendChild(chip);

        // Agregar al array de filtros activos
        filtrosActivos.tiposDelito.push(tipo);
      });
    }

    // Función para actualizar el estado del chip maestro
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

    // Función para llenar select de años
    function llenarSelectAnos() {
      const selectAno = document.getElementById('filtro-ano');
      const anos = [...new Set(delitosOriginales.map(d => {
        const fecha = d.fecha;
        if (typeof fecha === 'string' && fecha.includes('/')) {
          return fecha.split('/')[2];
        }
        return new Date(fecha).getFullYear().toString();
      }))].sort().reverse();

      anos.forEach(ano => {
        const option = document.createElement('option');
        option.value = ano;
        option.textContent = ano;
        selectAno.appendChild(option);
      });
    }

    // Función para configurar event listeners
    function configurarEventListeners() {
      // Botón aplicar filtros
      document.getElementById('btn-aplicar-filtros').addEventListener('click', aplicarFiltros);

      // Botón limpiar filtros
      document.getElementById('btn-limpiar-filtros').addEventListener('click', limpiarFiltros);

      // Select de año - aplicar filtros automáticamente
      document.getElementById('filtro-ano').addEventListener('change', (e) => {
        filtrosActivos.ano = e.target.value;
        aplicarFiltros();
      });

      // Select de nivel de análisis - aplicar filtros automáticamente
      document.getElementById('nivel-analisis').addEventListener('change', (e) => {
        filtrosActivos.nivelAnalisis = parseInt(e.target.value);
        aplicarFiltros();
      });
    }

    // Función para aplicar filtros
    function aplicarFiltros() {
      console.log('🔍 Aplicando filtros:', filtrosActivos);

      // Filtrar datos
      delitosData = delitosOriginales.filter(delito => {
        // Filtro por tipo de delito
        if (filtrosActivos.tiposDelito.length > 0 &&
          !filtrosActivos.tiposDelito.includes(delito.tipoDelito)) {
          return false;
        }

        // Filtro por año
        if (filtrosActivos.ano) {
          const anoDelito = typeof delito.fecha === 'string' && delito.fecha.includes('/')
            ? delito.fecha.split('/')[2]
            : new Date(delito.fecha).getFullYear().toString();

          if (anoDelito !== filtrosActivos.ano) {
            return false;
          }
        }

        return true;
      });

      // Actualizar hot spots con datos filtrados
      agregarHotSpots();

      // Mostrar resultados
      mostrarResultadosFiltros();

      // Actualizar estadísticas
      actualizarEstadisticas();
    }

    // Función para limpiar filtros
    function limpiarFiltros() {
      // Resetear filtros
      filtrosActivos = {
        tiposDelito: [],
        ano: '',
        nivelAnalisis: 1
      };

      // Limpiar UI - seleccionar todos los tipos
      document.querySelectorAll('#tipos-delito .chip:not(.limpiar)').forEach(chip => {
        chip.classList.add('activo');
      });

      // Actualizar chip maestro
      const chipMaestro = document.getElementById('chip-maestro-tipos');
      if (chipMaestro) {
        chipMaestro.classList.add('activo');
        chipMaestro.innerHTML = '✅ Todos los tipos';
      }

      // Resetear selects
      document.getElementById('filtro-ano').value = '';
      document.getElementById('nivel-analisis').value = '1';

      // Ocultar resultados de filtro
      document.getElementById('resultados-filtro').style.display = 'none';

      // Restaurar datos originales y llenar filtros activos
      delitosData = [...delitosOriginales];
      filtrosActivos.tiposDelito = [...new Set(delitosOriginales.map(d => d.tipoDelito))];

      // Actualizar mapa
      agregarHotSpots();
      actualizarEstadisticas();

      // Mostrar notificación
      mostrarNotificacion('🧹 Todos los filtros han sido limpiados');

      console.log('🧹 Filtros limpiados y datos restaurados');
    }

    // Función para mostrar resultados de filtros
    function mostrarResultadosFiltros() {
      const resultadosDiv = document.getElementById('resultados-filtro');
      const totalOriginal = delitosOriginales.length;
      const totalFiltrado = delitosData.length;

      if (filtrosActivos.tiposDelito.length > 0 || filtrosActivos.ano || filtrosActivos.nivelAnalisis > 1) {
        resultadosDiv.style.display = 'block';
        resultadosDiv.innerHTML = `
          <h3>Filtros Aplicados</h3>
          <p><strong>Delitos mostrados:</strong> ${totalFiltrado} de ${totalOriginal} totales</p>
          ${filtrosActivos.tiposDelito.length > 0 ? `<p><strong>Tipos:</strong> ${filtrosActivos.tiposDelito.join(', ')}</p>` : ''}
          ${filtrosActivos.ano ? `<p><strong>Año:</strong> ${filtrosActivos.ano}</p>` : ''}
          ${filtrosActivos.nivelAnalisis > 1 ? `<p><strong>Nivel de análisis:</strong> ${document.getElementById('nivel-analisis').selectedOptions[0].text}</p>` : ''}
        `;
      } else {
        resultadosDiv.style.display = 'none';
      }
    }

    // Función para actualizar estadísticas
    function actualizarEstadisticas() {
      document.getElementById('total-delitos-num').textContent = delitosOriginales.length;
      document.getElementById('delitos-filtrados').textContent = delitosData.length;
    }
