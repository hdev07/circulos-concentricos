let delitosOriginales = [];
    let delitosFiltrados = [];
    let paginaActual = 1;
    let elementosPorPagina = 20;

    // Inicializar la aplicación
    document.addEventListener('DOMContentLoaded', function () {
      cargarDelitos();
    });

    function cargarDelitos() {
      try {
        delitosOriginales = DELITOS_DATA.map((delito, index) => ({
          ...delito,
          id: index + 1
        }));

        delitosFiltrados = [...delitosOriginales];
        inicializarFiltros();
        actualizarEstadisticas();
        mostrarDelitos();
      } catch (error) {
        console.error('Error al cargar los datos:', error);
        document.getElementById('delitosContainer').innerHTML =
          '<div class="no-results">Error al cargar los datos de delitos.</div>';
      }
    }

    function inicializarFiltros() {
      // Llenar filtro de tipos
      const tipos = [...new Set(delitosOriginales.map(d => d.tipoDelito))].sort();
      const tipoSelect = document.getElementById('tipoFilter');
      tipos.forEach(tipo => {
        const option = document.createElement('option');
        option.value = tipo;
        option.textContent = tipo;
        tipoSelect.appendChild(option);
      });

      // Llenar filtro de años
      const años = [...new Set(delitosOriginales.map(d => {
        const fecha = d.fecha;
        if (typeof fecha === 'string' && fecha.includes('/')) {
          return fecha.split('/')[2];
        } else if (typeof fecha === 'number') {
          return new Date(fecha).getFullYear().toString();
        }
        return '2022'; // valor por defecto
      }))].sort();

      const yearSelect = document.getElementById('yearFilter');
      años.forEach(año => {
        const option = document.createElement('option');
        option.value = año;
        option.textContent = año;
        yearSelect.appendChild(option);
      });
    }

    function aplicarFiltros() {
      const tipoFiltro = document.getElementById('tipoFilter').value;
      const yearFiltro = document.getElementById('yearFilter').value;
      const textoBusqueda = document.getElementById('searchText').value.toLowerCase();

      delitosFiltrados = delitosOriginales.filter(delito => {
        // Filtro por tipo
        if (tipoFiltro && delito.tipoDelito !== tipoFiltro) return false;

        // Filtro por año
        if (yearFiltro) {
          const fechaDelito = delito.fecha;
          let añoDelito;
          if (typeof fechaDelito === 'string' && fechaDelito.includes('/')) {
            añoDelito = fechaDelito.split('/')[2];
          } else if (typeof fechaDelito === 'number') {
            añoDelito = new Date(fechaDelito).getFullYear().toString();
          } else {
            añoDelito = '2022';
          }
          if (añoDelito !== yearFiltro) return false;
        }

        // Filtro por texto
        if (textoBusqueda) {
          const textoDelito = `${delito.tipoDelito} ${delito.fecha}`.toLowerCase();
          if (!textoDelito.includes(textoBusqueda)) return false;
        }

        return true;
      });

      paginaActual = 1;
      actualizarEstadisticas();
      mostrarDelitos();
    }

    function limpiarFiltros() {
      document.getElementById('tipoFilter').value = '';
      document.getElementById('yearFilter').value = '';
      document.getElementById('searchText').value = '';
      document.getElementById('itemsPerPage').value = '20';

      delitosFiltrados = [...delitosOriginales];
      elementosPorPagina = 20;
      paginaActual = 1;
      actualizarEstadisticas();
      mostrarDelitos();
    }

    function actualizarEstadisticas() {
      const totalDelitos = delitosOriginales.length;
      const tiposUnicos = new Set(delitosOriginales.map(d => d.tipoDelito)).size;
      const delitosMostrados = delitosFiltrados.length;

      // Calcular rango de fechas
      const fechas = delitosOriginales.map(d => {
        if (typeof d.fecha === 'string' && d.fecha.includes('/')) {
          const partes = d.fecha.split('/');
          return new Date(partes[2], partes[1] - 1, partes[0]);
        } else if (typeof d.fecha === 'number') {
          return new Date(d.fecha);
        }
        return new Date('2022-01-01');
      }).sort();

      const fechaMin = fechas[0].getFullYear();
      const fechaMax = fechas[fechas.length - 1].getFullYear();
      const rangoFechas = fechaMin === fechaMax ? fechaMin : `${fechaMin}-${fechaMax}`;

      document.getElementById('totalDelitos').textContent = totalDelitos.toLocaleString();
      document.getElementById('tiposUnicos').textContent = tiposUnicos;
      document.getElementById('delitosMostrados').textContent = delitosMostrados.toLocaleString();
      document.getElementById('rangoFechas').textContent = rangoFechas;
    }

    function mostrarDelitos() {
      const itemsPerPageValue = document.getElementById('itemsPerPage').value;
      elementosPorPagina = itemsPerPageValue === 'all' ? delitosFiltrados.length : parseInt(itemsPerPageValue);

      const inicio = (paginaActual - 1) * elementosPorPagina;
      const fin = itemsPerPageValue === 'all' ? delitosFiltrados.length : inicio + elementosPorPagina;
      const delitosParaMostrar = delitosFiltrados.slice(inicio, fin);

      const container = document.getElementById('delitosContainer');

      if (delitosParaMostrar.length === 0) {
        container.innerHTML = '<div class="no-results">No se encontraron delitos con los filtros aplicados.</div>';
        document.getElementById('pagination').style.display = 'none';
        return;
      }

      const html = `
        <div class="delitos-grid">
          ${delitosParaMostrar.map(delito => crearCardDelito(delito)).join('')}
        </div>
      `;

      container.innerHTML = html;

      // Mostrar paginación solo si hay más de una página
      const totalPaginas = Math.ceil(delitosFiltrados.length / elementosPorPagina);
      if (totalPaginas > 1 && itemsPerPageValue !== 'all') {
        mostrarPaginacion(totalPaginas);
      } else {
        document.getElementById('pagination').style.display = 'none';
      }
    }

    function crearCardDelito(delito) {
      const fechaFormateada = formatearFecha(delito.fecha);
      const coordenadas = `${delito.lat.toFixed(6)}, ${delito.lng.toFixed(6)}`;

      return `
        <div class="delito-card">
          <div class="delito-header">
            <div class="delito-tipo">${delito.tipoDelito}</div>
            <div class="delito-id">#${delito.id}</div>
          </div>
          <div class="delito-info">
            <div class="info-item">
              <span class="info-label">Fecha</span>
              <span class="info-value">${fechaFormateada}</span>
            </div>
            <div class="info-item">
              <span class="info-label">Hora</span>
              <span class="info-value">${delito.hora}</span>
            </div>
          </div>
          <div class="delito-location">
            <div class="location-title">📍 Coordenadas Geográficas</div>
            <div class="coordinates">
              <span>Lat: ${delito.lat.toFixed(6)}</span>
              <span>Lng: ${delito.lng.toFixed(6)}</span>
            </div>
          </div>
        </div>
      `;
    }

    function formatearFecha(fecha) {
      if (typeof fecha === 'string' && fecha.includes('/')) {
        return fecha;
      } else if (typeof fecha === 'number') {
        return new Date(fecha).toLocaleDateString('es-ES');
      }
      return fecha;
    }

    function mostrarPaginacion(totalPaginas) {
      document.getElementById('pagination').style.display = 'flex';
      document.getElementById('pageInfo').textContent = `Página ${paginaActual} de ${totalPaginas}`;
      document.getElementById('prevBtn').disabled = paginaActual === 1;
      document.getElementById('nextBtn').disabled = paginaActual === totalPaginas;
    }

    function cambiarPagina(direccion) {
      const totalPaginas = Math.ceil(delitosFiltrados.length / elementosPorPagina);

      if (direccion === 'prev' && paginaActual > 1) {
        paginaActual--;
      } else if (direccion === 'next' && paginaActual < totalPaginas) {
        paginaActual++;
      }

      mostrarDelitos();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    // Event listeners
    document.getElementById('itemsPerPage').addEventListener('change', function () {
      paginaActual = 1;
      mostrarDelitos();
    });

    // Aplicar filtros automáticamente cuando cambie el tipo
    document.getElementById('tipoFilter').addEventListener('change', aplicarFiltros);

    // Aplicar filtros automáticamente cuando cambie el año
    document.getElementById('yearFilter').addEventListener('change', aplicarFiltros);

    // Aplicar filtros automáticamente cuando se escriba en la búsqueda
    document.getElementById('searchText').addEventListener('input', aplicarFiltros);

    document.getElementById('searchText').addEventListener('keypress', function (e) {
      if (e.key === 'Enter') {
        aplicarFiltros();
      }
    });
