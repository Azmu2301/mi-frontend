import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AreaService } from '../../../core/services/area.service';
import { PageResponse } from '../../../core/models/page-response.model';
import { Area } from '../../../core/models/area.model';

type EstadoFiltro = 'Activos' | 'Bajas' | 'Todos';
type TipoMensaje = 'success' | 'error';

@Component({
  selector: 'app-gestion-areas',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './gestion-areas.html',
  styleUrl: './gestion-areas.css',
})
export class GestionAreasComponent implements OnInit, OnDestroy {
  areasPaginadas: Area[] = [];

  filtroTexto = '';
  filtroEstado: EstadoFiltro = 'Activos';

  paginaActual = 1;
  readonly itemsPorPagina = 10;
  totalPaginas = 1;
  paginasArray: number[] = [1];

  mostrarModal = false;
  mostrarConfirmacionGuardar = false;
  modoEdicion = false;
  guardando = false;
  mensajeValidacion = '';
  areaActual: Area = { nombre: '' };

  mostrarConfirmacionEstado = false;
  areaSeleccionadaEstado: Area | null = null;
  estadoNuevo: 0 | 1 = 0;

  mensajeToast = '';
  tipoMensajeToast: TipoMensaje = 'success';
  private toastTimeout: ReturnType<typeof setTimeout> | null = null;

  constructor(private readonly areaService: AreaService) {}

  ngOnInit(): void {
    this.cargarAreas();
  }

  ngOnDestroy(): void {
    this.limpiarTemporizadorToast();
  }

  private obtenerParametroEstado(): number | null {
    if (this.filtroEstado === 'Activos') return 1;
    if (this.filtroEstado === 'Bajas') return 0;
    return null;
  }

  cargarAreas(): void {
    const pageBackend = Math.max(0, this.paginaActual - 1);

    this.areaService.listarAreasPaginado(
      pageBackend,
      this.itemsPorPagina,
      this.filtroTexto,
      this.obtenerParametroEstado()
    ).subscribe({
      next: (respuesta: PageResponse<Area>) => {
        const contenido = respuesta?.content || [];
        const totalPaginasBackend = respuesta?.page?.totalPages ?? (respuesta as any)?.totalPages ?? 0;

        if (contenido.length === 0 && this.paginaActual > 1 && totalPaginasBackend > 0) {
          this.paginaActual = Math.min(this.paginaActual - 1, totalPaginasBackend);
          this.cargarAreas();
          return;
        }

        this.areasPaginadas = contenido;
        this.totalPaginas = totalPaginasBackend > 0 ? totalPaginasBackend : 1;
        this.paginasArray = Array.from({ length: this.totalPaginas }, (_, index) => index + 1);
      },
      error: (error: any) => {
        this.mostrarToast(this.obtenerMensajeError(error, 'No se pudieron cargar las áreas.'), 'error');
      },
    });
  }

  aplicarFiltros(): void {
    this.paginaActual = 1;
    this.cargarAreas();
  }

  cambiarPagina(pagina: number): void {
    if (pagina < 1 || pagina > this.totalPaginas || pagina === this.paginaActual) return;
    this.paginaActual = pagina;
    this.cargarAreas();
  }

  abrirModalNuevo(): void {
    this.modoEdicion = false;
    this.mostrarConfirmacionGuardar = false;
    this.mensajeValidacion = '';
    this.areaActual = { nombre: '' };
    this.mostrarModal = true;
  }

  abrirModalModificar(area: Area): void {
    this.modoEdicion = true;
    this.mostrarConfirmacionGuardar = false;
    this.mensajeValidacion = '';
    this.areaActual = { ...area };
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

  solicitarConfirmacionGuardar(): void {
    if (this.guardando) return;

    const nombre = (this.areaActual.nombre || '').trim();
    if (!nombre) {
      this.mensajeValidacion = 'El nombre del área es obligatorio.';
      return;
    }

    if (nombre.length > 40) {
      this.mensajeValidacion = 'El nombre del área no puede superar los 40 caracteres.';
      return;
    }

    this.areaActual.nombre = nombre;
    this.mensajeValidacion = '';
    this.mostrarConfirmacionGuardar = true;
  }

  cancelarConfirmacionGuardar(): void {
    if (this.guardando) return;
    this.mostrarConfirmacionGuardar = false;
  }

  confirmarGuardarCambios(): void {
    if (this.guardando) return;

    const nombre = this.areaActual.nombre.trim();
    const area: Area = { ...this.areaActual, nombre };

    const operacion = this.modoEdicion
      ? this.areaActual.coda === undefined
        ? null
        : this.areaService.modificarArea(this.areaActual.coda, area)
      : this.areaService.guardarArea(area);

    if (!operacion) {
      this.mostrarConfirmacionGuardar = false;
      this.mensajeValidacion = 'No se pudo identificar el área que se desea modificar.';
      return;
    }

    this.guardando = true;
    operacion.subscribe({
      next: (resp) => {
        this.guardando = false;
        this.mostrarConfirmacionGuardar = false;
        this.mostrarModal = false;
        this.mostrarToast(resp.message);
        this.cargarAreas();
      },
      error: (error: any) => {
        this.guardando = false;
        this.mostrarConfirmacionGuardar = false;
        this.mensajeValidacion = this.obtenerMensajeError(
          error,
          this.modoEdicion ? 'No se pudo modificar el área.' : 'No se pudo guardar el área.'
        );
      },
    });
  }

  confirmarCambioEstado(area: Area, estado: 0 | 1): void {
    this.areaSeleccionadaEstado = area;
    this.estadoNuevo = estado;
    this.mostrarConfirmacionEstado = true;
  }

  cancelarCambioEstado(): void {
    if (this.guardando) return;
    this.mostrarConfirmacionEstado = false;
    this.areaSeleccionadaEstado = null;
  }

  ejecutarCambioEstado(): void {
    const area = this.areaSeleccionadaEstado;
    if (!area || this.guardando) return;
    if (area.coda === undefined) {
      this.cancelarCambioEstado();
      this.mostrarToast('No se pudo identificar el área seleccionada.', 'error');
      return;
    }

    this.guardando = true;
    this.areaService.cambiarEstado(area.coda, this.estadoNuevo).subscribe({
      next: (resp) => {
        this.guardando = false;
        this.mostrarConfirmacionEstado = false;
        this.areaSeleccionadaEstado = null;
        this.mostrarToast(resp.message);
        this.cargarAreas();
      },
      error: (error: any) => {
        this.guardando = false;
        this.mostrarConfirmacionEstado = false;
        this.areaSeleccionadaEstado = null;
        this.mostrarToast(this.obtenerMensajeError(error, 'No se pudo cambiar el estado del área.'), 'error');
      },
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
    console.error('[Gestión de Áreas]', error?.error ?? error?.message ?? error);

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
        return 'El área solicitada no fue encontrada.';
      case 409:
        return 'Conflicto: ya existe un área con ese nombre o ya se encuentra en ese estado.';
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