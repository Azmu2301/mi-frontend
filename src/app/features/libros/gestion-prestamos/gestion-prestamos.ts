import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { PrestamoService } from '../../../core/services/prestamo.service';
import { PageResponse } from '../../../core/models/page-response.model';
import { PrestamoRequest, PrestamoResponse } from '../../../core/models/prestamo.model';
import { PersonaService } from '../../../core/services/persona.service';
import { EjemplarService } from '../../../core/services/ejemplar.service';

type EstadoFiltro = 'Activos' | 'Bajas' | 'Todos';
type TipoMensaje = 'success' | 'error';

@Component({
  selector: 'app-gestion-prestamos',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './gestion-prestamos.html',
  styleUrl: './gestion-prestamos.css'
})
export class GestionPrestamosComponent implements OnInit, OnDestroy {
  prestamosPaginados: PrestamoResponse[] = [];
  prestamoSeleccionado: PrestamoResponse | null = null;
  cargando = false;

  filtroFechaInicio = '';
  filtroFechaFin = '';
  filtroEstudiante = '';
  filtroEstado: EstadoFiltro = 'Activos';

  readonly itemsPorPagina = 15;
  paginaActual = 1;
  totalPaginas = 1;
  paginasArray: number[] = [1];

  estudiantesCombo: { codper: number; nombreCompleto: string }[] = [];
  ejemplaresLibresCombo: { codinv: number; tituloTexto: string }[] = [];

  mostrarModal = false;
  mostrarConfirmacionGuardar = false;
  guardando = false;
  mensajeValidacion = '';
  fechaHoy = '';

  mostrarComprobante = false;
  prestamoComprobante: PrestamoResponse | null = null;

  nuevoPrestamo: Partial<PrestamoRequest> = {
    tipopres: 1
  };

  carritoDetalle: {
    codinv: number | null;
  }[] = [];

  mostrarConfirmacion = false;
  prestamoEstadoSel: PrestamoResponse | null = null;

  mensajeToast = '';
  tipoMensajeToast: TipoMensaje = 'success';
  private toastTimeout: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private readonly prestamoService: PrestamoService,
    private readonly personaService: PersonaService,
    private readonly ejemplarService: EjemplarService
  ) {}

  ngOnInit(): void {
    this.cargarPrestamos();
    this.cargarCatalogos();
  }

  ngOnDestroy(): void {
    this.limpiarTemporizadorToast();
  }

  cargarCatalogos(): void {
    this.personaService.listarPersonas().subscribe({
      next: (data: any[]) => {
        this.estudiantesCombo = (data || [])
          .filter((p: any) => p.codper !== null && p.codper !== undefined && (p.estado === undefined || p.estado === 1))
          .map((p: any) => ({
            codper: Number(p.codper),
            nombreCompleto: p.apellidosNombres
          }));
      },
      error: (err: any) => {
        this.mostrarToast(this.obtenerMensajeError(err, 'No se pudieron cargar los estudiantes.'), 'error');
      }
    });

    this.cargarEjemplaresLibres();
  }

  private cargarEjemplaresLibres(): void {
    this.ejemplarService.listarEjemplares().subscribe({
      next: (data: any[]) => {
        this.ejemplaresLibresCombo = (data || [])
          .filter((e: any) => e.disponible === 1 && e.estado === 1)
          .map((e: any) => ({
            codinv: Number(e.codinv),
            tituloTexto: e.tituloTexto || (e.texto ? e.texto.titulo : `Ejemplar #${e.codinv}`)
          }));
      },
      error: (err: any) => {
        this.mostrarToast(this.obtenerMensajeError(err, 'No se pudieron cargar los ejemplares disponibles.'), 'error');
      }
    });
  }

  private obtenerParametroEstado(): number | null {
    if (this.filtroEstado === 'Activos') return 1;
    if (this.filtroEstado === 'Bajas') return 0;
    return null;
  }

  cargarPrestamos(): void {
    if (this.filtroFechaInicio && this.filtroFechaFin && this.filtroFechaInicio > this.filtroFechaFin) {
      this.mostrarToast('La fecha inicial no puede ser posterior a la fecha final.', 'error');
      return;
    }

    const pageBackend = Math.max(0, this.paginaActual - 1);
    this.cargando = true;

    this.prestamoService.listarPrestamosPaginado(
      pageBackend,
      this.itemsPorPagina,
      this.filtroEstudiante,
      this.filtroFechaInicio,
      this.filtroFechaFin,
      null,
      this.obtenerParametroEstado()
    ).subscribe({
      next: (respuesta: PageResponse<PrestamoResponse>) => {
        const contenido = respuesta?.content || [];
        const totalPaginasBackend = respuesta?.page?.totalPages ?? (respuesta as any)?.totalPages ?? 0;

        if (contenido.length === 0 && this.paginaActual > 1 && totalPaginasBackend > 0) {
          this.paginaActual = Math.min(this.paginaActual - 1, totalPaginasBackend);
          this.cargarPrestamos();
          return;
        }

        this.prestamosPaginados = contenido;
        this.totalPaginas = totalPaginasBackend > 0 ? totalPaginasBackend : 1;
        this.paginasArray = Array.from({ length: this.totalPaginas }, (_, i) => i + 1);

        if (this.prestamoSeleccionado) {
          this.prestamoSeleccionado =
            contenido.find((p) => p.codp === this.prestamoSeleccionado?.codp) ?? null;
        }

        this.cargando = false;
      },
      error: (err: any) => {
        this.cargando = false;
        this.mostrarToast(
          this.obtenerMensajeError(err, 'Error al cargar el historial de préstamos.'),
          'error'
        );
      }
    });
  }

  aplicarFiltros(): void {
    this.paginaActual = 1;
    this.cargarPrestamos();
  }

  cambiarPagina(pagina: number): void {
    if (pagina < 1 || pagina > this.totalPaginas || pagina === this.paginaActual) return;
    this.paginaActual = pagina;
    this.cargarPrestamos();
  }

  seleccionarPrestamo(prestamo: PrestamoResponse): void {
    this.prestamoSeleccionado = prestamo;
  }

  abrirModalNuevo(): void {
    this.mostrarConfirmacionGuardar = false;
    this.mensajeValidacion = '';
    this.fechaHoy = this.obtenerFechaHoy();
    this.nuevoPrestamo = { tipopres: 1, fini: this.fechaHoy, ffin: this.fechaHoy, codper: undefined };
    this.carritoDetalle = [];
    this.agregarFila();
    this.cargarEjemplaresLibres();
    this.mostrarModal = true;
  }

  cerrarModal(): void {
    if (this.guardando) return;
    this.mostrarConfirmacionGuardar = false;
    this.mostrarModal = false;
    this.mensajeValidacion = '';
  }

  limpiarMensajeValidacion(): void {
    this.mensajeValidacion = '';
  }

  agregarFila(): void {
    this.carritoDetalle.push({ codinv: null });
    this.limpiarMensajeValidacion();
  }

  eliminarFila(index: number): void {
    if (this.carritoDetalle.length <= 1) return;
    this.carritoDetalle.splice(index, 1);
    this.limpiarMensajeValidacion();
  }

  obtenerNombreEstudianteSeleccionado(): string {
    const id = Number(this.nuevoPrestamo.codper);
    return this.estudiantesCombo.find((e) => e.codper === id)?.nombreCompleto ?? '';
  }

  obtenerCantidadEjemplaresValidos(): number {
    return this.carritoDetalle.filter((fila) => fila.codinv !== null && Number(fila.codinv) > 0).length;
  }

  solicitarConfirmacionGuardar(): void {
    if (this.guardando) return;

    if (!this.nuevoPrestamo.codper) {
      this.mensajeValidacion = 'Debe seleccionar un estudiante para registrar el préstamo.';
      return;
    }
    if (!this.nuevoPrestamo.fini || !this.nuevoPrestamo.ffin) {
      this.mensajeValidacion = 'Las fechas de inicio y fin del préstamo son obligatorias.';
      return;
    }
    if (this.nuevoPrestamo.ffin < this.nuevoPrestamo.fini) {
      this.mensajeValidacion = 'La fecha de fin no puede ser anterior a la fecha de inicio.';
      return;
    }
    if (!this.nuevoPrestamo.tipopres) {
      this.mensajeValidacion = 'Debe seleccionar el tipo de préstamo.';
      return;
    }

    const ejemplaresValidos = this.carritoDetalle
      .filter((fila) => fila.codinv !== null && Number(fila.codinv) > 0)
      .map((fila) => Number(fila.codinv));

    if (ejemplaresValidos.length === 0) {
      this.mensajeValidacion = 'Debe seleccionar al menos un ejemplar válido.';
      return;
    }

    const duplicados = ejemplaresValidos.filter((item, index) => ejemplaresValidos.indexOf(item) !== index);
    if (duplicados.length > 0) {
      this.mensajeValidacion = 'Ha seleccionado el mismo ejemplar más de una vez.';
      return;
    }

    this.mensajeValidacion = '';
    this.mostrarConfirmacionGuardar = true;
  }

  cancelarConfirmacionGuardar(): void {
    if (this.guardando) return;
    this.mostrarConfirmacionGuardar = false;
  }

  confirmarGuardarPrestamo(): void {
    if (this.guardando) return;

    const ejemplaresValidos = this.carritoDetalle
      .filter((fila) => fila.codinv !== null && Number(fila.codinv) > 0)
      .map((fila) => Number(fila.codinv));

    const requestDTO: PrestamoRequest = {
      codper: Number(this.nuevoPrestamo.codper),
      fini: this.nuevoPrestamo.fini!,
      ffin: this.nuevoPrestamo.ffin!,
      tipopres: Number(this.nuevoPrestamo.tipopres),
      ejemplaresCodinv: ejemplaresValidos
    };

    this.guardando = true;
    this.prestamoService.registrarPrestamo(requestDTO).subscribe({
      next: (resp) => {
        this.guardando = false;
        this.mostrarConfirmacionGuardar = false;
        this.mostrarModal = false;
        this.mostrarToast(resp.message);
        this.cargarPrestamos();
        this.cargarEjemplaresLibres();
        console.log('Préstamo registrado con éxito:', resp);
      },
      error: (err: any) => {
        this.guardando = false;
        this.mostrarConfirmacionGuardar = false;
        this.mensajeValidacion = this.obtenerMensajeError(
          err,
          'Error al procesar el préstamo. Verifique que los ejemplares existan y estén libres.'
        );
      }
    });
  }

  private obtenerFechaHoy(): string {
    const hoy = new Date();
    const anio = hoy.getFullYear();
    const mes = String(hoy.getMonth() + 1).padStart(2, '0');
    const dia = String(hoy.getDate()).padStart(2, '0');
    return `${anio}-${mes}-${dia}`;
  }

  tieneEjemplaresPendientes(prestamo: PrestamoResponse): boolean {
    return (prestamo.detalles || []).some((d) => d.estado === 1);
  }

  confirmarEliminacion(prestamo: PrestamoResponse): void {
    if (this.guardando || prestamo.estado === 0) return;

    if (this.tieneEjemplaresPendientes(prestamo)) {
      this.mostrarToast(
        'No se puede dar de baja el préstamo porque todavía tiene ejemplares pendientes de devolución.',
        'error'
      );
      return;
    }

    this.prestamoEstadoSel = prestamo;
    this.mostrarConfirmacion = true;
  }

  cancelarEliminacion(): void {
    if (this.guardando) return;
    this.mostrarConfirmacion = false;
    this.prestamoEstadoSel = null;
  }

  ejecutarEliminacion(): void {
    const prestamo = this.prestamoEstadoSel;
    if (!prestamo || this.guardando) return;

    this.guardando = true;
    this.prestamoService.eliminarPrestamo(prestamo.codp).subscribe({
      next: (resp) => {
        this.guardando = false;
        this.mostrarConfirmacion = false;
        this.prestamoEstadoSel = null;
        this.mostrarToast(resp.message);
        this.cargarPrestamos();
        console.log('Préstamo eliminado con éxito:', resp);
      },
      error: (error: any) => {
        this.guardando = false;
        this.mostrarConfirmacion = false;
        this.prestamoEstadoSel = null;
        this.mostrarToast(this.obtenerMensajeError(error, 'No se pudo dar de baja el préstamo.'), 'error');
      }
    });
  }

  verComprobante(prestamo: PrestamoResponse): void {
    this.prestamoComprobante = prestamo;
    this.mostrarComprobante = true;
  }

  cerrarComprobante(): void {
    this.mostrarComprobante = false;
    this.prestamoComprobante = null;
  }

  imprimirComprobante(): void {
    const prestamo = this.prestamoComprobante;
    if (!prestamo) return;

    const ventanaImpresion = window.open('', '', 'height=650,width=820');
    if (!ventanaImpresion) {
      this.mostrarToast(
        'El navegador bloqueó la ventana de impresión. Permite las ventanas emergentes e inténtalo de nuevo.',
        'error'
      );
      return;
    }

    const escapar = (valor: unknown): string =>
      String(valor ?? '').replace(/[&<>"']/g, (caracter) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      })[caracter] ?? caracter);

    const formatearFecha = (fecha?: string): string => {
      if (!fecha) return 'No registrada';
      const partes = fecha.slice(0, 10).split('-');
      return partes.length === 3 ? `${partes[2]}/${partes[1]}/${partes[0]}` : fecha;
    };

    const filasEjemplares = prestamo.detalles?.length
      ? prestamo.detalles
          .map(
            (det, i) => `
              <tr>
                <td class="centro">${i + 1}</td>
                <td class="centro"><strong>${escapar(det.codinv)}</strong></td>
                <td>${escapar(det.titulo || 'Sin título')}</td>
              </tr>`
          )
          .join('')
      : `<tr><td colspan="3" class="centro">No hay ejemplares listados.</td></tr>`;

    const tipoTexto = prestamo.tipopres === 1 ? 'En Sala' : 'Domicilio';

    ventanaImpresion.document.write(`
      <!doctype html>
      <html lang="es">
        <head>
          <meta charset="utf-8">
          <title>Comprobante de Préstamo N.º ${escapar(prestamo.codp)}</title>
          <style>
            @page { size: A4; margin: 18mm; }
            * { box-sizing: border-box; }
            body { margin: 0; color: #24364d; font-family: Arial, sans-serif; font-size: 11pt; }
            article { border: 1px solid #cbd5e1; padding: 24px; }
            header { text-align: center; padding-bottom: 12px; margin-bottom: 18px; border-bottom: 2px solid #16376e; }
            header h1 { margin: 0 0 4px; font-size: 18pt; text-transform: uppercase; }
            header p { margin: 0; color: #52647b; font-size: 11.5pt; }
            dl { display: grid; grid-template-columns: 165px 1fr; margin: 0 0 18px; }
            dt, dd { margin: 0; padding: 8px; border-bottom: 1px solid #e5eaf0; overflow-wrap: anywhere; }
            dt { color: #52647b; font-weight: bold; }
            h2 { margin: 16px 0 8px; font-size: 12pt; color: #16376e; }
            table { width: 100%; border-collapse: collapse; margin-bottom: 36px; }
            th, td { padding: 8px; border: 1px solid #cbd5e1; text-align: left; }
            th { background: #f8fafc; color: #334155; text-align: center; }
            .centro { text-align: center; }
            .firmas { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; margin-top: 48px; text-align: center; }
            .firma-linea { border-top: 1px solid #24364d; padding-top: 6px; font-size: 10pt; }
            .firma-sub { display: block; margin-top: 2px; color: #52647b; font-size: 9pt; }
          </style>
        </head>
        <body>
          <article>
            <header>
              <h1>Biblioteca Universitaria</h1>
              <p>Comprobante de Préstamo N.º ${escapar(prestamo.codp)}</p>
            </header>

            <dl>
              <dt>Lector</dt><dd>${escapar(prestamo.nombreLector || 'No registrado')}</dd>
              <dt>CI / Carnet</dt><dd>${escapar(prestamo.ci ?? 'No registrado')}</dd>
              <dt>Fecha de registro</dt><dd>${escapar(formatearFecha(prestamo.fecha))}</dd>
              <dt>Vigencia</dt><dd>Del ${escapar(formatearFecha(prestamo.fini))} al ${escapar(formatearFecha(prestamo.ffin))}</dd>
              <dt>Tipo de préstamo</dt><dd>${escapar(tipoTexto)}</dd>
              <dt>Estado</dt><dd>${prestamo.estado === 1 ? 'Activo' : 'Anulado / Finalizado'}</dd>
            </dl>

            <h2>Ejemplares entregados</h2>
            <table>
              <thead>
                <tr>
                  <th style="width: 10%;">#</th>
                  <th style="width: 28%;">Cód. Inventario</th>
                  <th style="width: 62%;">Título del Ejemplar</th>
                </tr>
              </thead>
              <tbody>
                ${filasEjemplares}
              </tbody>
            </table>

            <div class="firmas">
              <div class="firma-linea">
                <strong>Firma del Lector</strong>
              </div>
              <div class="firma-linea">
                <strong>Firma del Bibliotecario</strong>
                <span class="firma-sub">${escapar(prestamo.loginBibliotecario || '')}</span>
              </div>
            </div>
          </article>
          <script>
            window.onload = () => {
              window.print();
              window.close();
            };
          </script>
        </body>
      </html>
    `);
    ventanaImpresion.document.close();
  }

  private extraerMensajeBackend(error: any): string | null {
    const cuerpo = error?.error;
    if (!cuerpo) return null;

    if (typeof cuerpo === 'object' && typeof cuerpo.message === 'string' && cuerpo.message.trim()) {
      return cuerpo.message.trim();
    }

    if (typeof cuerpo === 'string') {
      const texto = cuerpo.trim();
      if (texto.startsWith('{') && texto.endsWith('}')) {
        const coincidencia = texto.match(/"message"\s*:\s*"((?:[^"\\]|\\.)*)"/);
        if (coincidencia?.[1]) {
          return coincidencia[1].replace(/\\"/g, '"').replace(/\\\\/g, '\\');
        }
      }
      return texto || null;
    }

    return null;
  }

  private obtenerMensajeError(error: any, mensajePredeterminado: string): string {
    console.error('[Gestión de Préstamos]', error?.error ?? error?.message ?? error);

    if (error?.status === 0) {
      return 'No se pudo conectar con el servidor. Verifica tu conexión o que el backend esté activo.';
    }

    const mensajeBackend = this.extraerMensajeBackend(error);
    if (mensajeBackend) {
      return mensajeBackend;
    }

    switch (error?.status) {
      case 401:
        return 'Tu sesión ha expirado. Vuelve a iniciar sesión.';
      case 403:
        return 'No tienes permisos para realizar esta acción.';
      case 404:
        return 'El préstamo, lector o ejemplar solicitado no fue encontrado.';
      case 409:
        return 'Conflicto: alguno de los ejemplares no está disponible o el préstamo aún tiene ejemplares pendientes de devolución.';
      default:
        return mensajePredeterminado;
    }
  }

  cerrarMensajeToast(): void {
    this.limpiarTemporizadorToast();
    this.mensajeToast = '';
  }

  private mostrarToast(mensaje: string, tipo: TipoMensaje = 'success'): void {
    this.limpiarTemporizadorToast();
    this.mensajeToast = mensaje;
    this.tipoMensajeToast = tipo;
    if (tipo === 'success') {
      this.toastTimeout = setTimeout(() => this.cerrarMensajeToast(), 2500);
    }
  }

  private limpiarTemporizadorToast(): void {
    if (this.toastTimeout !== null) {
      clearTimeout(this.toastTimeout);
      this.toastTimeout = null;
    }
  }
}