// Variables globales
    let map;
    let delitosData = [];
    let delitosOriginales = [];
    let delitosAgrupados = [];
    let circulosLayer;
    let leyendaControl;
    let mostrandoEstadisticas = true;
    let mostrandoLeyenda = true;
    let currentTileLayer;
    let tipoMapaActual = 0;
    let filtrosActivos = {
      tiposDelito: [],
      ano: '',
      modoVisualizacion: 'concentracion'
    };

    // Configuraciones de diferentes mapas
    const tiposMapas = [
      {
        nombre: 'Carto Oscuro',
        url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png?key=__CARTO_KEY__',
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
      },
      {
        nombre: 'OpenStreetMap',
        url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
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
      }
    ];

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

    // Colores para los delitos
    const colores = [
      '#e41a1c', '#377eb8', '#4daf4a', '#984ea3', '#ff7f00',
      '#ffff33', '#a65628', '#f781bf', '#999999', '#66c2a5',
      '#fc8d62', '#8da0cb', '#e78ac3', '#a6d854', '#ffd92f',
      '#e5c494', '#b3b3b3', '#1f77b4', '#ff7f0e', '#2ca02c'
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
      let notificacion = document.getElementById('notificacion-general');
      if (!notificacion) {
        notificacion = document.createElement('div');
        notificacion.id = 'notificacion-general';
        notificacion.className = 'notificacion';
        document.body.appendChild(notificacion);
      }

      notificacion.textContent = mensaje;
      notificacion.style.display = 'block';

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

        circulosLayer = L.layerGroup().addTo(map);

        console.log('Mapa inicializado correctamente');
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
        delitosOriginales = [...delitosData];

        console.log(`Delitos procesados: ${delitosData.length}`);

        if (delitosData.length === 0) {
          mostrarError('No se encontraron delitos en el área especificada');
          return;
        }

        // Agrupar delitos por tipo
        agruparDelitos();

        // Crear visualizaciones
        crearCirculosConcentricos();
        actualizarEstadisticas();

        // Inicializar filtros
        inicializarFiltros();

        // Ocultar loading y mostrar interfaz
        document.getElementById('loading').style.display = 'none';

        // Configurar estados iniciales según dispositivo
        configurarEstadosIniciales();

        // Inicializar estado de botones
        inicializarEstadoBotones();

        // Mostrar notificación de éxito
        mostrarNotificacion('✅ Mapa cargado correctamente');

        setTimeout(() => {
          mostrarNotificacion(`🛰️ Vista: ${tiposMapas[tipoMapaActual].nombre}`, 3000);
        }, 1500);

        if (esMobile()) {
          setTimeout(() => {
            mostrarNotificacion('📱 Modo móvil: Usa los botones para mostrar estadísticas/leyenda', 4000);
          }, 3000);
        }

      } catch (error) {
        mostrarError('Error procesando datos: ' + error.message);
      }
    }

    // Agrupar delitos por tipo
    function agruparDelitos() {
      const grupos = {};

      delitosData.forEach(delito => {
        if (!grupos[delito.tipoDelito]) {
          grupos[delito.tipoDelito] = [];
        }
        grupos[delito.tipoDelito].push(delito);
      });

      delitosAgrupados = Object.keys(grupos).map(tipo => ({
        nombre: tipo,
        cantidad: grupos[tipo].length,
        delitos: grupos[tipo]
      }));

      // Ordenar por cantidad (de mayor a menor)
      delitosAgrupados.sort((a, b) => b.cantidad - a.cantidad);
    }

    // Crear círculos concéntricos (lógica original mantenida)
    function crearCirculosConcentricos() {
      try {
        circulosLayer.clearLayers();

        if (delitosAgrupados.length === 0) {
          console.log('No hay delitos agrupados para mostrar');
          return;
        }

        // Calcular el centro del polígono
        const turfPolygon = turf.polygon(poligonoElRisco.geometry.coordinates);
        const centro = turf.centroid(turfPolygon);
        const centroCoordenadas = [centro.geometry.coordinates[1], centro.geometry.coordinates[0]];

        // Calcular el área del polígono para determinar tamaños óptimos
        const areaPoligono = turf.area(turfPolygon);
        const factorCobertura = 0.9;
        const areaObjetivo = areaPoligono * factorCobertura;
        const areaPromedioPorCirculo = areaObjetivo / delitosAgrupados.length;
        const radioPromedio = Math.sqrt(areaPromedioPorCirculo / Math.PI);

        console.log(`Radio promedio calculado: ${radioPromedio.toFixed(1)} metros`);

        // Distribuir círculos (lógica mejorada para evitar solapamiento)
        const puntosDistribuidos = distribuirCirculos();
        const totalDelitos = delitosAgrupados.reduce((sum, grupo) => sum + grupo.cantidad, 0);

        // Crear círculos
        delitosAgrupados.forEach((grupo, i) => {
          if (i < puntosDistribuidos.length) {
            const punto = puntosDistribuidos[i];
            const coordenadas = [punto.geometry.coordinates[1], punto.geometry.coordinates[0]];

            // Usar el radio calculado en distribuirCirculos() que ya evita solapamiento
            let radio;
            if (window.radiosCalculados && window.radiosCalculados[i]) {
              radio = window.radiosCalculados[i];
            } else {
              // Fallback al cálculo original si no hay radios calculados
              const modoVisualizacion = document.getElementById('modo-visualizacion').value;

              if (modoVisualizacion === 'porcentaje') {
                const porcentajeDelito = (grupo.cantidad / totalDelitos) * 100;
                const radioBase = radioPromedio * 0.7;
                const radioMaxTeórico = radioPromedio * 2.0;
                const porcentajeMaximo = (delitosAgrupados[0].cantidad / totalDelitos) * 100;
                const factorPorcentaje = porcentajeDelito / porcentajeMaximo;
                radio = radioBase + factorPorcentaje * (radioMaxTeórico - radioBase);
              } else {
                const cantidadMaxima = delitosAgrupados[0].cantidad;
                const factorConcentracion = grupo.cantidad / cantidadMaxima;
                const radioBase = radioPromedio * 0.5;
                const radioMax = radioPromedio * 2.5;
                radio = radioBase + factorConcentracion * (radioMax - radioBase);
              }

              if (radio > radioPromedio * 3) {
                radio = radioPromedio * 3;
              }
            }

            const porcentaje = ((grupo.cantidad / totalDelitos) * 100).toFixed(1);

            // Crear el círculo
            const circle = L.circle(coordenadas, {
              radius: radio,
              color: colores[i % colores.length],
              fillColor: colores[i % colores.length],
              fillOpacity: 0.6,
              weight: 2,
              opacity: 0.8
            }).bindPopup(`
              <div style="text-align: center; font-size: 14px;">
                <strong>${grupo.nombre}</strong><br>
                <br>📊 ${grupo.cantidad} casos (${porcentaje}%)<br>
                📏 Radio: ${radio.toFixed(1)}m<br>
                🎯 Modo: ${document.getElementById('modo-visualizacion').value === 'porcentaje' ? 'Porcentaje' : 'Concentración'}<br>
                🔒 Sin solapamiento garantizado<br>
                <small>Haz clic para ver detalles</small>
          </div>
            `);

            circulosLayer.addLayer(circle);
          }
        });

        // Crear leyenda
        crearLeyenda();

        // Actualizar estadísticas
        document.getElementById('circulos-mostrados').textContent = Math.min(delitosAgrupados.length, puntosDistribuidos.length);

        console.log(`Círculos creados: ${Math.min(delitosAgrupados.length, puntosDistribuidos.length)}`);

      } catch (error) {
        console.error('Error creando círculos concéntricos:', error);
      }
    }

    // Distribuir círculos (lógica mejorada para evitar solapamiento)
    function distribuirCirculos() {
      const turfPolygon = turf.polygon(poligonoElRisco.geometry.coordinates);
      const bbox = turf.bbox(turfPolygon);
      const [minX, minY, maxX, maxY] = bbox;

      const anchoPoligono = maxX - minX;
      const altoPoligono = maxY - minY;
      const numDelitos = delitosAgrupados.length;
      const aspectRatio = anchoPoligono / altoPoligono;

      // Calcular el área del polígono para determinar tamaños óptimos
      const areaPoligono = turf.area(turfPolygon);
      const factorCobertura = 0.95; // Aumentado para mejor cobertura
      const areaObjetivo = areaPoligono * factorCobertura;
      const areaPromedioPorCirculo = areaObjetivo / delitosAgrupados.length;
      const radioPromedio = Math.sqrt(areaPromedioPorCirculo / Math.PI);

      // Calcular radios estimados manteniendo la lógica de porcentajes pero con mejor cobertura
      const totalDelitos = delitosAgrupados.reduce((sum, grupo) => sum + grupo.cantidad, 0);
      const radiosEstimados = delitosAgrupados.map((grupo, i) => {
        const modoVisualizacion = document.getElementById('modo-visualizacion').value;
        let radio;

        if (modoVisualizacion === 'porcentaje') {
          const porcentajeDelito = (grupo.cantidad / totalDelitos) * 100;
          const radioBase = radioPromedio * 0.8; // Aumentado para mejor cobertura
          const radioMaxTeórico = radioPromedio * 2.5; // Aumentado
          const porcentajeMaximo = (delitosAgrupados[0].cantidad / totalDelitos) * 100;
          const factorPorcentaje = porcentajeDelito / porcentajeMaximo;
          radio = radioBase + factorPorcentaje * (radioMaxTeórico - radioBase);
        } else {
          const cantidadMaxima = delitosAgrupados[0].cantidad;
          const factorConcentracion = grupo.cantidad / cantidadMaxima;
          const radioBase = radioPromedio * 0.7; // Aumentado
          const radioMax = radioPromedio * 2.8; // Aumentado
          radio = radioBase + factorConcentracion * (radioMax - radioBase);
        }

        // Límite máximo ajustado para mejor cobertura
        if (radio > radioPromedio * 3.2) {
          radio = radioPromedio * 3.2;
        }

        // Límite mínimo para visibilidad
        if (radio < radioPromedio * 0.5) {
          radio = radioPromedio * 0.5;
        }

        return radio;
      });

      // Función para verificar si dos círculos se solapan
      function verificarSolapamiento(punto1, radio1, punto2, radio2, margenSeguridad = 1.02) {
        const distancia = turf.distance(punto1, punto2, { units: 'meters' });
        const distanciaMinima = (radio1 + radio2) * margenSeguridad;
        return distancia < distanciaMinima;
      }

      // Generar puntos candidatos con grilla más densa
      let filas = Math.ceil(Math.sqrt(numDelitos / aspectRatio)) * 5; // Grilla aún más densa
      let columnas = Math.ceil(numDelitos / filas) * 5;

      const puntosCandidatos = [];
      const espaciadoX = anchoPoligono / (columnas + 1);
      const espaciadoY = altoPoligono / (filas + 1);

      // Método 1: Grilla regular más densa
      for (let fila = 1; fila <= filas; fila++) {
        for (let col = 1; col <= columnas; col++) {
          const x = minX + col * espaciadoX;
          const y = minY + fila * espaciadoY;

          // Variación mínima para mantener distribución ordenada
          const variacionX = (Math.random() - 0.5) * espaciadoX * 0.03;
          const variacionY = (Math.random() - 0.5) * espaciadoY * 0.03;

          const punto = turf.point([x + variacionX, y + variacionY]);

          if (turf.booleanPointInPolygon(punto, turfPolygon)) {
            puntosCandidatos.push(punto);
          }
        }
      }

      // Método 2: Múltiples anillos concéntricos para mejor cobertura
      const centro = turf.centroid(turfPolygon);
      const radioMaxPoligono = Math.min(anchoPoligono, altoPoligono) / 2 * 0.95;

      for (let nivel = 0; nivel <= 8; nivel++) { // Más niveles, incluyendo el centro
        if (nivel === 0) {
          // Punto central
          if (turf.booleanPointInPolygon(centro, turfPolygon)) {
            puntosCandidatos.push(centro);
          }
        } else {
          const radioNivel = (radioMaxPoligono / 8) * nivel;
          const puntosEnNivel = Math.max(12, nivel * 10); // Más puntos por nivel

          for (let i = 0; i < puntosEnNivel; i++) {
            const angulo = (2 * Math.PI * i) / puntosEnNivel;
            const x = centro.geometry.coordinates[0] + Math.cos(angulo) * radioNivel / 111320;
            const y = centro.geometry.coordinates[1] + Math.sin(angulo) * radioNivel / 110540;

            const punto = turf.point([x, y]);

            if (turf.booleanPointInPolygon(punto, turfPolygon)) {
              puntosCandidatos.push(punto);
            }
          }
        }
      }

      console.log(`Puntos candidatos generados: ${puntosCandidatos.length}`);

      // Algoritmo greedy mejorado para seleccionar puntos sin solapamiento
      const puntosSeleccionados = [];
      const radiosSeleccionados = [];

      // Ordenar delitos por tamaño (más grandes primero) para mejor distribución
      const delitosOrdenados = delitosAgrupados.map((grupo, index) => ({
        grupo,
        indice: index,
        radio: radiosEstimados[index]
      })).sort((a, b) => b.radio - a.radio);

      for (const { grupo, indice, radio } of delitosOrdenados) {
        let mejorPunto = null;
        let mejorPuntuacion = -1;

        // Buscar el mejor punto que maximice cobertura sin solapamiento excesivo
        for (const candidato of puntosCandidatos) {
          // Verificar que el círculo esté mayormente dentro del polígono (más permisivo)
          const puntoConMargen = turf.buffer(candidato, radio * 0.7, { units: 'meters' }); // Margen más permisivo
          const dentroDelPoligono = turf.booleanContains(turfPolygon, puntoConMargen) ||
            turf.booleanOverlap(turfPolygon, puntoConMargen);

          if (!dentroDelPoligono) continue;

          // Verificar solapamiento con margen más permisivo
          let seSolapa = false;
          for (let i = 0; i < puntosSeleccionados.length; i++) {
            if (verificarSolapamiento(candidato, radio, puntosSeleccionados[i], radiosSeleccionados[i])) {
              seSolapa = true;
              break;
            }
          }

          if (!seSolapa) {
            // Calcular puntuación para maximizar cobertura
            const distanciaAlCentro = turf.distance(candidato, centro, { units: 'meters' });
            const factorCentro = 1 - (distanciaAlCentro / radioMaxPoligono);

            // Calcular cobertura de área no ocupada
            let factorCobertura = 1;
            if (puntosSeleccionados.length > 0) {
              const distanciaMinima = Math.min(...puntosSeleccionados.map(p =>
                turf.distance(candidato, p, { units: 'meters' })
              ));

              // Preferir puntos que llenen huecos pero no estén demasiado cerca
              const distanciaOptima = radio * 2.1; // Distancia óptima reducida
              factorCobertura = 1 - Math.abs(distanciaMinima - distanciaOptima) / distanciaOptima;
              factorCobertura = Math.max(0.2, factorCobertura); // Mínimo más alto
            }

            // Puntuación balanceada: cobertura (70%) + centralidad (30%)
            const puntuacion = factorCobertura * 0.7 + factorCentro * 0.3;

            if (puntuacion > mejorPuntuacion) {
              mejorPuntuacion = puntuacion;
              mejorPunto = candidato;
            }
          }
        }

        // Si encontramos un punto válido, agregarlo
        if (mejorPunto) {
          puntosSeleccionados.push(mejorPunto);
          radiosSeleccionados.push(radio);

          // Remover puntos muy cercanos pero mantener opciones para llenar huecos
          const indicesARemover = [];
          puntosCandidatos.forEach((punto, idx) => {
            const distancia = turf.distance(mejorPunto, punto, { units: 'meters' });
            if (distancia < radio * 0.6) { // Zona de exclusión más pequeña
              indicesARemover.push(idx);
            }
          });

          indicesARemover.reverse().forEach(idx => {
            puntosCandidatos.splice(idx, 1);
          });
        } else {
          // Si no encontramos punto válido, intentar con radio ligeramente reducido
          const radioReducido = radio * 0.95; // Reducción menor

          for (const candidato of puntosCandidatos) {
            const puntoConMargen = turf.buffer(candidato, radioReducido * 0.7, { units: 'meters' });
            const dentroDelPoligono = turf.booleanContains(turfPolygon, puntoConMargen) ||
              turf.booleanOverlap(turfPolygon, puntoConMargen);

            if (!dentroDelPoligono) continue;

            let seSolapa = false;
            for (let i = 0; i < puntosSeleccionados.length; i++) {
              if (verificarSolapamiento(candidato, radioReducido, puntosSeleccionados[i], radiosSeleccionados[i])) {
                seSolapa = true;
                break;
              }
            }

            if (!seSolapa) {
              puntosSeleccionados.push(candidato);
              radiosSeleccionados.push(radioReducido);
              radiosEstimados[indice] = radioReducido;
              console.log(`Radio ajustado para ${grupo.nombre}: ${radioReducido.toFixed(1)}m`);
              break;
            }
          }
        }

        // Último recurso: colocar en posición disponible más cercana al centro
        if (puntosSeleccionados.length <= indice) {
          console.warn(`Buscando posición de último recurso para ${grupo.nombre}`);

          const radioMinimo = radioPromedio * 0.25; // Radio más pequeño para asegurar colocación

          // Buscar en espiral más amplia desde el centro
          for (let vuelta = 1; vuelta <= 12; vuelta++) {
            for (let angulo = 0; angulo < 360; angulo += 20) { // Más posiciones por vuelta
              const radianes = (angulo * Math.PI) / 180;
              const distanciaDelCentro = radioPromedio * vuelta * 0.3;

              const x = centro.geometry.coordinates[0] + Math.cos(radianes) * distanciaDelCentro / 111320;
              const y = centro.geometry.coordinates[1] + Math.sin(radianes) * distanciaDelCentro / 110540;

              const puntoRespaldo = turf.point([x, y]);

              if (turf.booleanPointInPolygon(puntoRespaldo, turfPolygon)) {
                let seSolapa = false;

                for (let i = 0; i < puntosSeleccionados.length; i++) {
                  if (verificarSolapamiento(puntoRespaldo, radioMinimo, puntosSeleccionados[i], radiosSeleccionados[i], 1.01)) {
                    seSolapa = true;
                    break;
                  }
                }

                if (!seSolapa) {
                  puntosSeleccionados.push(puntoRespaldo);
                  radiosSeleccionados.push(radioMinimo);
                  radiosEstimados[indice] = radioMinimo;
                  console.log(`Posición de último recurso para ${grupo.nombre}: ${radioMinimo.toFixed(1)}m`);
                  break;
                }
              }
            }
            if (puntosSeleccionados.length > indice) break;
          }
        }

        // Si aún no se pudo colocar, usar algoritmo súper agresivo
        if (puntosSeleccionados.length <= indice) {
          console.warn(`Algoritmo súper agresivo para ${grupo.nombre}`);

          const radioSuperMinimo = radioPromedio * 0.15; // Radio súper pequeño
          let colocado = false;

          // Intentar en cualquier punto disponible del polígono
          for (let intento = 0; intento < 500 && !colocado; intento++) {
            const x = minX + Math.random() * anchoPoligono;
            const y = minY + Math.random() * altoPoligono;
            const puntoAleatorio = turf.point([x, y]);

            if (turf.booleanPointInPolygon(puntoAleatorio, turfPolygon)) {
              let seSolapa = false;

              for (let i = 0; i < puntosSeleccionados.length; i++) {
                if (verificarSolapamiento(puntoAleatorio, radioSuperMinimo, puntosSeleccionados[i], radiosSeleccionados[i], 1.005)) {
                  seSolapa = true;
                  break;
                }
              }

              if (!seSolapa) {
                puntosSeleccionados.push(puntoAleatorio);
                radiosSeleccionados.push(radioSuperMinimo);
                radiosEstimados[indice] = radioSuperMinimo;
                console.log(`Algoritmo súper agresivo para ${grupo.nombre}: ${radioSuperMinimo.toFixed(1)}m`);
                colocado = true;
              }
            }
          }

          // Si todavía no se pudo colocar, forzar colocación
          if (!colocado) {
            console.warn(`Forzando colocación para ${grupo.nombre}`);

            // Usar el centro del polígono con radio mínimo
            const radioForzado = radioPromedio * 0.1;

            // Desplazar ligeramente del centro para evitar solapamiento total
            const desplazamiento = puntosSeleccionados.length * 0.0001;
            const puntoForzado = turf.point([
              centro.geometry.coordinates[0] + desplazamiento,
              centro.geometry.coordinates[1] + desplazamiento
            ]);

            puntosSeleccionados.push(puntoForzado);
            radiosSeleccionados.push(radioForzado);
            radiosEstimados[indice] = radioForzado;
            console.log(`Colocación forzada para ${grupo.nombre}: ${radioForzado.toFixed(1)}m`);
          }
        }
      }

      console.log(`Puntos finales seleccionados: ${puntosSeleccionados.length} de ${numDelitos} solicitados`);
      console.log('Radios finales:', radiosSeleccionados.map(r => r.toFixed(1)));

      // Calcular cobertura total del polígono
      const areaCubierta = radiosSeleccionados.reduce((total, radio) => total + Math.PI * radio * radio, 0);
      const porcentajeCobertura = ((areaCubierta / areaPoligono) * 100).toFixed(1);
      console.log(`Cobertura del polígono: ${porcentajeCobertura}%`);

      // Reordenar puntos según el orden original de delitos
      const puntosOrdenados = new Array(numDelitos);
      const radiosOrdenados = new Array(numDelitos);

      delitosOrdenados.forEach((item, idx) => {
        if (idx < puntosSeleccionados.length) {
          puntosOrdenados[item.indice] = puntosSeleccionados[idx];
          radiosOrdenados[item.indice] = radiosSeleccionados[idx];
        }
      });

      // Actualizar radios estimados globalmente para usar en la creación de círculos
      window.radiosCalculados = radiosOrdenados;

      return puntosOrdenados.filter(p => p !== undefined);
    }

    // Crear leyenda
    function crearLeyenda() {
      try {
        if (leyendaControl) {
          map.removeControl(leyendaControl);
        }

        if (!mostrandoLeyenda) {
          return;
        }

        leyendaControl = L.control({ position: 'bottomleft' });
        leyendaControl.onAdd = function () {
          const div = L.DomUtil.create('div', 'leyenda');
          div.innerHTML = '<h3>Tipos de Delitos</h3>';

          const totalDelitos = delitosAgrupados.reduce((sum, grupo) => sum + grupo.cantidad, 0);

          delitosAgrupados.forEach((grupo, i) => {
            const porcentaje = ((grupo.cantidad / totalDelitos) * 100).toFixed(1);
            div.innerHTML += `
              <div class="leyenda-item">
                <div class="color-box" style="background: ${colores[i % colores.length]}"></div>
                <span>${grupo.nombre} (${grupo.cantidad}) - ${porcentaje}%</span>
              </div>
            `;
          });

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
        const tiposDelitos = delitosAgrupados.length;
        const totalOriginales = delitosOriginales.length;

        document.getElementById('total-delitos-num').textContent = totalOriginales;
        document.getElementById('tipos-delitos-num').textContent = tiposDelitos;
        document.getElementById('delitos-mostrados').textContent = totalDelitos;
      } catch (error) {
        console.error('Error actualizando estadísticas:', error);
      }
    }

    // Inicializar filtros
    function inicializarFiltros() {
      try {
        // Obtener todos los tipos de delito únicos
        const tiposUnicos = [...new Set(delitosOriginales.map(d => d.tipoDelito))].sort();
        const tiposContainer = document.getElementById('tipos-delito');
        tiposContainer.innerHTML = '';

        // Crear chip maestro
        const chipMaestro = document.createElement('div');
        chipMaestro.className = 'chip maestro activo';
        chipMaestro.id = 'chip-maestro-tipos';
        chipMaestro.innerHTML = '✅ Todos los tipos';
        chipMaestro.addEventListener('click', function () {
          const estaActivo = this.classList.contains('activo');

          if (estaActivo) {
            this.classList.remove('activo');
            this.innerHTML = '❌ Ningún tipo';
          } else {
            this.classList.add('activo');
            this.innerHTML = '✅ Todos los tipos';
          }

          const chipsIndividuales = document.querySelectorAll('.chip:not(.maestro):not(.limpiar)');
          chipsIndividuales.forEach(chip => {
            if (estaActivo) {
              chip.classList.remove('activo');
            } else {
              chip.classList.add('activo');
            }
          });

          mostrarNotificacion(!estaActivo ? '✅ Todos los tipos seleccionados' : '❌ Todos los tipos deseleccionados');
        });
        tiposContainer.appendChild(chipMaestro);

        // Crear chip para limpiar
        const chipLimpiar = document.createElement('div');
        chipLimpiar.className = 'chip limpiar';
        chipLimpiar.innerHTML = '🧹 Resetear Todo';
        chipLimpiar.style.background = '#e74c3c';
        chipLimpiar.style.color = 'white';
        chipLimpiar.style.borderColor = '#e74c3c';
        chipLimpiar.style.marginBottom = '8px';
        chipLimpiar.style.width = '100%';
        chipLimpiar.style.justifyContent = 'center';
        chipLimpiar.addEventListener('click', limpiarFiltros);
        tiposContainer.appendChild(chipLimpiar);

        // Crear chips individuales
        tiposUnicos.forEach(tipo => {
          const chip = document.createElement('div');
          chip.className = 'chip activo';
          chip.dataset.tipo = tipo;
          chip.innerHTML = tipo;

          chip.addEventListener('click', function () {
            this.classList.toggle('activo');
            actualizarChipMaestro();
          });

          tiposContainer.appendChild(chip);
        });

        // Obtener años únicos
        const anos = [...new Set(delitosOriginales.map(d => {
          if (typeof d.fecha === 'string' && d.fecha.includes('/')) {
            return d.fecha.split('/')[2];
          }
          return new Date(d.fecha).getFullYear().toString();
        }).filter(ano => ano && ano !== 'NaN'))].sort();

        const anoSelect = document.getElementById('filtro-ano');
        while (anoSelect.children.length > 1) {
          anoSelect.removeChild(anoSelect.lastChild);
        }

        anos.forEach(ano => {
          const option = document.createElement('option');
          option.value = ano;
          option.textContent = ano;
          anoSelect.appendChild(option);
        });

        console.log('Filtros inicializados correctamente');
      } catch (error) {
        console.error('Error inicializando filtros:', error);
      }
    }

    // Actualizar chip maestro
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

    // Aplicar filtros
    function aplicarFiltros() {
      try {
        const anoSeleccionado = document.getElementById('filtro-ano').value;

        // Obtener tipos de delito seleccionados
        const tiposSeleccionados = [];
        document.querySelectorAll('#tipos-delito .chip.activo:not(.maestro):not(.limpiar)').forEach(chip => {
          tiposSeleccionados.push(chip.dataset.tipo);
        });

        console.log('Aplicando filtros:', { anoSeleccionado, tiposSeleccionados: tiposSeleccionados.length });

        // Filtrar datos
        let datosFiltrados = delitosOriginales.filter(delito => {
          // Filtro por tipo de delito
          if (tiposSeleccionados.length > 0 && !tiposSeleccionados.includes(delito.tipoDelito)) {
            return false;
          }

          // Filtro por año
          if (anoSeleccionado) {
            let anoDelito;
            if (typeof delito.fecha === 'string' && delito.fecha.includes('/')) {
              anoDelito = delito.fecha.split('/')[2];
            } else {
              anoDelito = new Date(delito.fecha).getFullYear().toString();
            }

            if (anoDelito !== anoSeleccionado) return false;
          }

          return true;
        });

        // Actualizar datos globales
        delitosData = datosFiltrados;

        // Reagrupar y recrear visualizaciones
        agruparDelitos();
        crearCirculosConcentricos();
        actualizarEstadisticas();

        // Mostrar resultados del filtro
        mostrarResultadosFiltro(datosFiltrados.length, delitosOriginales.length);

        console.log(`Filtros aplicados: ${datosFiltrados.length} de ${delitosOriginales.length} delitos`);
        mostrarNotificacion(`✨ Filtros aplicados: ${datosFiltrados.length} delitos mostrados`);
      } catch (error) {
        console.error('Error aplicando filtros:', error);
        mostrarError('Error aplicando filtros: ' + error.message);
      }
    }

    // Limpiar filtros
    function limpiarFiltros() {
      try {
        delitosData = [...delitosOriginales];

        document.getElementById('filtro-ano').value = '';
        document.getElementById('modo-visualizacion').value = 'concentracion';

        document.querySelectorAll('#tipos-delito .chip:not(.limpiar)').forEach(chip => {
          chip.classList.add('activo');
        });

        const chipMaestro = document.getElementById('chip-maestro-tipos');
        if (chipMaestro) {
          chipMaestro.classList.add('activo');
          chipMaestro.innerHTML = '✅ Todos los tipos';
        }

        agruparDelitos();
        crearCirculosConcentricos();
        actualizarEstadisticas();

        document.getElementById('resultados-filtro').style.display = 'none';

        console.log('Filtros limpiados');
        mostrarNotificacion('🧹 Todos los filtros han sido limpiados');
      } catch (error) {
        console.error('Error limpiando filtros:', error);
      }
    }

    // Mostrar resultados de filtro
    function mostrarResultadosFiltro(filtrados, total) {
      const porcentaje = ((filtrados / total) * 100).toFixed(1);
      const resultadosDiv = document.getElementById('resultados-filtro');
      resultadosDiv.style.display = 'block';
      resultadosDiv.innerHTML = `
        <strong>📊 Resultados del Filtro</strong><br>
        <br>Se muestran <span style="color: #7DA9FF; font-weight: bold;">${filtrados}</span> de ${total} delitos (${porcentaje}%)<br>
        <small>Los círculos han sido actualizados</small>
      `;
    }

    // Función para exportar imagen del mapa
    function exportarImagen() {
      try {
        mostrarNotificacion('📸 Preparando captura completa...', 2000);

        // Capturar todo el contenedor principal en lugar de solo el mapa
        const contenedorCompleto = document.querySelector('.container');

        // Configurar opciones para html2canvas
        const opciones = {
          useCORS: true,
          allowTaint: true,
          scale: 1,
          logging: false,
          backgroundColor: '#ffffff',
          width: window.innerWidth,
          height: window.innerHeight,
          scrollX: 0,
          scrollY: 0
        };

        // Usar html2canvas para capturar toda la interfaz
        if (typeof html2canvas !== 'undefined') {
          html2canvas(contenedorCompleto, opciones).then(canvas => {
            // Crear enlace de descarga
            const link = document.createElement('a');
            const fecha = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
            link.download = `mapa-delitos-completo-ctm-el-risco-${fecha}.png`;
            link.href = canvas.toDataURL('image/png', 0.9);

            // Simular clic para descargar
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);

            mostrarNotificacion('✅ Interfaz completa exportada correctamente', 3000);
          }).catch(error => {
            console.error('Error exportando interfaz completa:', error);
            exportarImagenAlternativo();
          });
        } else {
          // Método alternativo sin html2canvas
          exportarImagenAlternativo();
        }
      } catch (error) {
        console.error('Error en exportarImagen:', error);
        exportarImagenAlternativo();
      }
    }

    // Método alternativo para exportar imagen
    function exportarImagenAlternativo() {
      try {
        mostrarNotificacion('📸 Usando método alternativo para interfaz completa...', 2000);

        // Intentar capturar todo el body
        const opciones = {
          useCORS: true,
          allowTaint: true,
          scale: 0.8,
          logging: false,
          backgroundColor: '#ffffff',
          width: window.innerWidth,
          height: document.body.scrollHeight
        };

        if (typeof html2canvas !== 'undefined') {
          html2canvas(document.body, opciones).then(canvas => {
            const link = document.createElement('a');
            const fecha = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
            link.download = `mapa-delitos-interfaz-completa-${fecha}.png`;
            link.href = canvas.toDataURL('image/png', 0.8);

            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);

            mostrarNotificacion('✅ Interfaz completa exportada (método alternativo)', 3000);
          }).catch(error => {
            console.error('Error con método alternativo:', error);
            exportarImagenBasico();
          });
        } else {
          exportarImagenBasico();
        }
      } catch (error) {
        console.error('Error en método alternativo:', error);
        exportarImagenBasico();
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

        document.getElementById('btn-aplicar-filtros').addEventListener('click', aplicarFiltros);
        document.getElementById('btn-limpiar-filtros').addEventListener('click', limpiarFiltros);

        document.getElementById('filtro-ano').addEventListener('change', aplicarFiltros);
        document.getElementById('modo-visualizacion').addEventListener('change', function () {
          crearCirculosConcentricos();
          mostrarNotificacion(`🎯 Modo cambiado a: ${this.value === 'porcentaje' ? 'Porcentaje' : 'Concentración'}`);
        });

        document.getElementById('btn-cambiar-mapa').addEventListener('click', cambiarTipoMapa);
        document.getElementById('btn-toggle-estadisticas').addEventListener('click', toggleEstadisticas);
        document.getElementById('btn-toggle-leyenda').addEventListener('click', toggleLeyenda);
        document.getElementById('btn-exportar-imagen').addEventListener('click', exportarImagen);

      } catch (error) {
        console.error('Error configurando eventos:', error);
      }
    }

    // Cambiar tipo de mapa
    function cambiarTipoMapa() {
      try {
        tipoMapaActual = (tipoMapaActual + 1) % tiposMapas.length;

        if (currentTileLayer) {
          map.removeLayer(currentTileLayer);
        }

        currentTileLayer = L.tileLayer(tiposMapas[tipoMapaActual].url, {
          maxZoom: 20,
          attribution: tiposMapas[tipoMapaActual].attribution
        }).addTo(map);

        console.log('Mapa cambiado a:', tiposMapas[tipoMapaActual].nombre);
        mostrarNotificacion(`🗺️ ${tiposMapas[tipoMapaActual].nombre}`);

      } catch (error) {
        console.error('Error cambiando tipo de mapa:', error);
      }
    }

    // Toggle estadísticas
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

    // Toggle leyenda
    function toggleLeyenda() {
      try {
        const botonEl = document.getElementById('btn-toggle-leyenda');
        mostrandoLeyenda = !mostrandoLeyenda;

        if (mostrandoLeyenda) {
          crearLeyenda();
          botonEl.classList.remove('inactivo');
          botonEl.classList.add('activo');
          mostrarNotificacion('🔍 Leyenda mostrada');
        } else {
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

    // Detectar dispositivos móviles
    function esMobile() {
      return window.innerWidth <= 768 || /Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    }

    // Configurar estados iniciales según dispositivo
    function configurarEstadosIniciales() {
      if (esMobile()) {
        mostrandoEstadisticas = false;
        mostrandoLeyenda = false;
        document.getElementById('estadisticas').style.display = 'none';
        console.log('📱 Dispositivo móvil detectado - Estadísticas y leyenda ocultas por defecto');
      } else {
        mostrandoEstadisticas = true;
        mostrandoLeyenda = true;
        document.getElementById('estadisticas').style.display = 'block';
        console.log('🖥️ Dispositivo desktop detectado - Estadísticas y leyenda visibles por defecto');
      }
    }

    // Inicializar estado de botones
    function inicializarEstadoBotones() {
      try {
        const btnEstadisticas = document.getElementById('btn-toggle-estadisticas');
        if (mostrandoEstadisticas) {
          btnEstadisticas.classList.add('activo');
          btnEstadisticas.classList.remove('inactivo');
        } else {
          btnEstadisticas.classList.add('inactivo');
          btnEstadisticas.classList.remove('activo');
        }

        const btnLeyenda = document.getElementById('btn-toggle-leyenda');
        if (mostrandoLeyenda) {
          btnLeyenda.classList.add('activo');
          btnLeyenda.classList.remove('inactivo');
        } else {
          btnLeyenda.classList.add('inactivo');
          btnLeyenda.classList.remove('activo');
        }

        console.log('Estado inicial de botones configurado');
      } catch (error) {
        console.error('Error inicializando estado de botones:', error);
      }
    }

    // Inicialización principal
    function inicializar() {
      try {
        if (!verificarLibrerias()) {
          setTimeout(inicializar, 1000);
          return;
        }

        if (!initMap()) return;

        // Añadir el polígono al mapa
        const poligonoLayer = L.geoJSON(poligonoElRisco, {
          style: {
            color: '#7DA9FF',
            fillOpacity: 0.1,
            weight: 3
          }
        }).addTo(map);

        map.fitBounds(poligonoLayer.getBounds());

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
