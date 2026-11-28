import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DevolucionService } from '../../../core/services/devolucion.service';
import { PageResponse } from '../../../core/models/page-response.model';
import { DevolucionResponse } from '../../../core/models/devolucion.model';

@Component({
  selector: 'app-gestion-anular-devoluciones',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './gestion-anular-devoluciones.html',
  styleUrls: ['./gestion-anular-devoluciones.css']
})
export class GestionAnularDevolucionesComponent implements OnInit, OnDestroy {

  devolucionesPaginadas: DevolucionResponse[] = [];
  devolucionSeleccionada: DevolucionResponse | null = null;
  cargando: boolean = false;

  filtroFechaInicio: string = '';
  filtroFechaFin: string = '';
  filtroEstudiante: string = '';
  filtroEstado: 'activos' | 'bajas' | 'todos' = 'activos';

  paginaActual: number = 1;
  readonly itemsPorPagina: number = 15;
  totalPaginas: number = 1;
  paginasArray: number[] = [1];

  mostrarConfirmacion: boolean = false;
  devolucionParaAnular: DevolucionResponse | null = null;
  procesando: boolean = false;

  toastMensaje: string = '';
  toastTipo: 'success' | 'error' = 'success';
  mostrarToastFlag: boolean = false;
  private toastTimeout: ReturnType<typeof setTimeout> | null = null;

  constructor(private readonly devolucionService: DevolucionService) {}

  ngOnInit(): void {
    this.cargarDevoluciones();
  }

  ngOnDestroy(): void {
    this.limpiarTemporizadorToast();
  }

  private obtenerParametroEstado(): number | null {
    if (this.filtroEstado === 'activos') return 1;
    if (this.filtroEstado === 'bajas') return 0;
    return null;
  }

  cargarDevoluciones(): void {
    if (this.filtroFechaInicio && this.filtroFechaFin && this.filtroFechaInicio > this.filtroFechaFin) {
      this.mostrarToast('La fecha inicial no puede ser posterior a la fecha final.', 'error');
      return;
    }

    const pageBackend = Math.max(0, this.paginaActual - 1);
    this.cargando = true;

    this.devolucionService.listarDevolucionesPaginado(
      pageBackend,
      this.itemsPorPagina,
      this.filtroEstudiante,
      this.filtroFechaInicio,
      this.filtroFechaFin,
      this.obtenerParametroEstado()
    ).subscribe({
      next: (respuesta: PageResponse<DevolucionResponse>) => {
        const contenido = respuesta?.content || [];
        const totalPaginasBackend = respuesta?.page?.totalPages ?? (respuesta as any)?.totalPages ?? 0;

        if (contenido.length === 0 && this.paginaActual > 1 && totalPaginasBackend > 0) {
          this.paginaActual = Math.min(this.paginaActual - 1, totalPaginasBackend);
          this.cargarDevoluciones();
          return;
        }

        this.devolucionesPaginadas = contenido;
        this.totalPaginas = totalPaginasBackend > 0 ? totalPaginasBackend : 1;
        this.paginasArray = Array.from({ length: this.totalPaginas }, (_, i) => i + 1);

        if (this.devolucionSeleccionada) {
          const encontrada = contenido.find((d) => d.codd === this.devolucionSeleccionada?.codd);
          this.devolucionSeleccionada = encontrada || null;
        }

        this.cargando = false;
      },
      error: (err: any) => {
        this.cargando = false;
        this.mostrarToast(
          this.obtenerMensajeError(err, 'Error al cargar la lista de devoluciones.'),
          'error'
        );
      }
    });
  }

  aplicarFiltros(): void {
    this.paginaActual = 1;
    this.cargarDevoluciones();
  }

  cambiarPagina(pagina: number): void {
    if (pagina < 1 || pagina > this.totalPaginas || pagina === this.paginaActual) return;
    this.paginaActual = pagina;
    this.cargarDevoluciones();
  }

  seleccionarDevolucion(dev: DevolucionResponse): void {
    this.devolucionSeleccionada = dev;
  }

  confirmarAnulacion(dev: DevolucionResponse): void {
    if (this.procesando || dev.estado === 0) return;
    this.devolucionParaAnular = dev;
    this.mostrarConfirmacion = true;
  }

  cancelarAnulacion(): void {
    if (this.procesando) return;
    this.mostrarConfirmacion = false;
    this.devolucionParaAnular = null;
  }

  ejecutarAnulacion(): void {
    if (!this.devolucionParaAnular || this.procesando) return;

    this.procesando = true;
    const codd = this.devolucionParaAnular.codd;

    this.devolucionService.eliminarDevolucion(codd).subscribe({
      next: (resp) => {
        this.procesando = false;
        this.mostrarConfirmacion = false;
        this.devolucionParaAnular = null;
        this.mostrarToast(resp.message, 'success');
        this.cargarDevoluciones();
      },
      error: (err: any) => {
        this.procesando = false;
        this.mostrarConfirmacion = false;
        this.devolucionParaAnular = null;
        this.mostrarToast(
          this.obtenerMensajeError(err, 'No se pudo anular la devolución.'),
          'error'
        );
      }
    });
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
    console.error('[Anular Devoluciones]', error?.error ?? error?.message ?? error);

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
        return 'La devolución solicitada no fue encontrada.';
      case 409:
        return 'Conflicto: la devolución ya está anulada o alguno de sus ejemplares fue prestado nuevamente o dado de baja.';
      default:
        return mensajePredeterminado;
    }
  }

  mostrarToast(mensaje: string, tipo: 'success' | 'error' = 'success'): void {
    this.limpiarTemporizadorToast();
    this.toastMensaje = mensaje;
    this.toastTipo = tipo;
    this.mostrarToastFlag = true;
    if (tipo === 'success') {
      this.toastTimeout = setTimeout(() => this.cerrarToast(), 2500);
    }
  }

  cerrarToast(): void {
    this.limpiarTemporizadorToast();
    this.mostrarToastFlag = false;
  }

  private limpiarTemporizadorToast(): void {
    if (this.toastTimeout !== null) {
      clearTimeout(this.toastTimeout);
      this.toastTimeout = null;
    }
  }
}