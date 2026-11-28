import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PrestamoService } from '../../../core/services/prestamo.service';
import { DevolucionService } from '../../../core/services/devolucion.service';
import { PageResponse } from '../../../core/models/page-response.model';
import { PrestamoResponse } from '../../../core/models/prestamo.model';
import { DevolucionRequest } from '../../../core/models/devolucion.model';

@Component({
  selector: 'app-gestion-devoluciones',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './gestion-devoluciones.html',
  styleUrls: ['./gestion-devoluciones.css']
})
export class GestionDevolucionesComponent implements OnInit, OnDestroy {

  prestamosPaginados: PrestamoResponse[] = [];
  prestamoSeleccionado: PrestamoResponse | null = null;
  cargando: boolean = false;

  ejemplaresMarcados: Set<number> = new Set<number>();

  filtroFechaInicio: string = '';
  filtroFechaFin: string = '';
  filtroEstudiante: string = '';
  filtroNro: string = '';
  filtroEstadoDevolucion: 'prestados' | 'devueltos' = 'prestados';

  paginaActual: number = 1;
  readonly itemsPorPagina: number = 15;
  totalPaginas: number = 1;
  paginasArray: number[] = [1];

  mostrarConfirmacion: boolean = false;
  guardando: boolean = false;

  toastMensaje: string = '';
  toastTipo: 'success' | 'error' = 'success';
  mostrarToastFlag: boolean = false;
  private toastTimeout: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private readonly prestamoService: PrestamoService,
    private readonly devolucionService: DevolucionService
  ) {}

  ngOnInit(): void {
    this.cargarPrestamos();
  }

  ngOnDestroy(): void {
    this.limpiarTemporizadorToast();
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
      1,
      this.filtroNro,
      this.filtroEstadoDevolucion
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
          const actualizado = contenido.find((p) => p.codp === this.prestamoSeleccionado?.codp);
          this.prestamoSeleccionado = actualizado || null;
          this.ejemplaresMarcados.clear();
        }

        this.cargando = false;
      },
      error: (err: any) => {
        this.cargando = false;
        this.mostrarToast(
          this.obtenerMensajeError(err, 'Error al cargar el listado de préstamos.'),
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
    this.ejemplaresMarcados.clear();
  }

  toggleEjemplar(codinv: number, event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    if (checked) {
      this.ejemplaresMarcados.add(codinv);
    } else {
      this.ejemplaresMarcados.delete(codinv);
    }
  }

  estaMarcado(codinv: number): boolean {
    return this.ejemplaresMarcados.has(codinv);
  }

  abrirConfirmacionGuardar(): void {
    if (!this.prestamoSeleccionado) {
      this.mostrarToast('Seleccione un préstamo primero.', 'error');
      return;
    }
    if (this.ejemplaresMarcados.size === 0) {
      this.mostrarToast('Debe marcar al menos un ejemplar con el Check Box para devolver.', 'error');
      return;
    }
    this.mostrarConfirmacion = true;
  }

  cancelarConfirmacion(): void {
    if (this.guardando) return;
    this.mostrarConfirmacion = false;
  }

  confirmarGuardarDevolucion(): void {
    if (!this.prestamoSeleccionado || this.ejemplaresMarcados.size === 0 || this.guardando) {
      return;
    }

    this.guardando = true;

    const request: DevolucionRequest = {
      codp: this.prestamoSeleccionado.codp,
      ejemplaresCodinv: Array.from(this.ejemplaresMarcados)
    };

    this.devolucionService.registrarDevolucion(request).subscribe({
      next: (resp) => {
        this.guardando = false;
        this.mostrarConfirmacion = false;
        this.ejemplaresMarcados.clear();
        this.mostrarToast(resp.message, 'success');
        this.cargarPrestamos();
      },
      error: (err: any) => {
        this.guardando = false;
        this.mostrarConfirmacion = false;
        this.mostrarToast(
          this.obtenerMensajeError(err, 'No se pudo registrar la devolución.'),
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
    console.error('[Gestión de Devoluciones]', error?.error ?? error?.message ?? error);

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
        return 'El préstamo o ejemplar solicitado no fue encontrado.';
      case 409:
        return 'Conflicto: el ejemplar ya fue devuelto o el préstamo se encuentra anulado.';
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