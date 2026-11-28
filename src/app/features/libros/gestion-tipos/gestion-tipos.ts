import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TipoService } from '../../../core/services/tipo.service';
import { PageResponse } from '../../../core/models/page-response.model';
import { Tipo } from '../../../core/models/tipo.model';

type EstadoFiltro = 'Activos' | 'Bajas' | 'Todos';
type TipoMensaje = 'success' | 'error';

@Component({
  selector: 'app-gestion-tipos',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './gestion-tipos.html',
  styleUrl: './gestion-tipos.css',
})
export class GestionTiposComponent implements OnInit, OnDestroy {
  tiposPaginados: Tipo[] = [];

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
  tipoActual: Tipo = { nombre: '', sw: 0 };
  conDocumentoCheck = false;

  mostrarConfirmacionEstado = false;
  tipoSeleccionadoEstado: Tipo | null = null;
  estadoNuevo: 0 | 1 = 0;

  mensajeToast = '';
  tipoMensajeToast: TipoMensaje = 'success';
  private toastTimeout: ReturnType<typeof setTimeout> | null = null;

  constructor(private readonly tipoService: TipoService) {}

  ngOnInit(): void {
    this.cargarTipos();
  }

  ngOnDestroy(): void {
    this.limpiarTemporizadorToast();
  }

  private obtenerParametroEstado(): number | null {
    if (this.filtroEstado === 'Activos') return 1;
    if (this.filtroEstado === 'Bajas') return 0;
    return null;
  }

  cargarTipos(): void {
    const pageBackend = Math.max(0, this.paginaActual - 1);

    this.tipoService.listarTiposPaginado(
      pageBackend,
      this.itemsPorPagina,
      this.filtroTexto,
      this.obtenerParametroEstado()
    ).subscribe({
      next: (respuesta: PageResponse<Tipo>) => {
        const contenido = respuesta?.content || [];
        const totalPaginasBackend = respuesta?.page?.totalPages ?? (respuesta as any)?.totalPages ?? 0;

        if (contenido.length === 0 && this.paginaActual > 1 && totalPaginasBackend > 0) {
          this.paginaActual = Math.min(this.paginaActual - 1, totalPaginasBackend);
          this.cargarTipos();
          return;
        }

        this.tiposPaginados = contenido;
        this.totalPaginas = totalPaginasBackend > 0 ? totalPaginasBackend : 1;
        this.paginasArray = Array.from({ length: this.totalPaginas }, (_, index) => index + 1);
      },
      error: (error: any) => {
        this.mostrarToast(this.obtenerMensajeError(error, 'No se pudieron cargar los tipos.'), 'error');
      },
    });
  }

  aplicarFiltros(): void {
    this.paginaActual = 1;
    this.cargarTipos();
  }

  cambiarPagina(pagina: number): void {
    if (pagina < 1 || pagina > this.totalPaginas || pagina === this.paginaActual) return;
    this.paginaActual = pagina;
    this.cargarTipos();
  }

  abrirModalNuevo(): void {
    this.modoEdicion = false;
    this.mostrarConfirmacionGuardar = false;
    this.mensajeValidacion = '';
    this.tipoActual = { nombre: '', sw: 0 };
    this.conDocumentoCheck = false;
    this.mostrarModal = true;
  }

  abrirModalModificar(tipo: Tipo): void {
    this.modoEdicion = true;
    this.mostrarConfirmacionGuardar = false;
    this.mensajeValidacion = '';
    this.tipoActual = { ...tipo };
    this.conDocumentoCheck = tipo.sw === 1;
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

    const nombre = (this.tipoActual.nombre || '').trim();
    if (!nombre) {
      this.mensajeValidacion = 'El nombre del tipo es obligatorio.';
      return;
    }

    if (nombre.length > 40) {
      this.mensajeValidacion = 'El nombre del tipo no puede superar los 40 caracteres.';
      return;
    }

    this.tipoActual.nombre = nombre;
    this.mensajeValidacion = '';
    this.mostrarConfirmacionGuardar = true;
  }

  cancelarConfirmacionGuardar(): void {
    if (this.guardando) return;
    this.mostrarConfirmacionGuardar = false;
  }

  confirmarGuardarCambios(): void {
    if (this.guardando) return;

    const nombre = this.tipoActual.nombre.trim();
    const tipo: Tipo = { ...this.tipoActual, nombre, sw: this.conDocumentoCheck ? 1 : 0 };

    const operacion = this.modoEdicion
      ? tipo.codtipo === undefined
        ? null
        : this.tipoService.modificarTipo(tipo.codtipo, tipo)
      : this.tipoService.guardarTipo(tipo);

    if (!operacion) {
      this.mostrarConfirmacionGuardar = false;
      this.mensajeValidacion = 'No se pudo identificar el tipo que se desea modificar.';
      return;
    }

    this.guardando = true;
    operacion.subscribe({
      next: (resp) => {
        this.guardando = false;
        this.mostrarConfirmacionGuardar = false;
        this.mostrarModal = false;
        this.mostrarToast(resp.message);
        this.cargarTipos();
      },
      error: (error: any) => {
        this.guardando = false;
        this.mostrarConfirmacionGuardar = false;
        this.mensajeValidacion = this.obtenerMensajeError(
          error,
          this.modoEdicion ? 'No se pudo modificar el tipo.' : 'No se pudo guardar el tipo.'
        );
      },
    });
  }

  confirmarCambioEstado(tipo: Tipo, estado: 0 | 1): void {
    this.tipoSeleccionadoEstado = tipo;
    this.estadoNuevo = estado;
    this.mostrarConfirmacionEstado = true;
  }

  cancelarCambioEstado(): void {
    if (this.guardando) return;
    this.mostrarConfirmacionEstado = false;
    this.tipoSeleccionadoEstado = null;
  }

  ejecutarCambioEstado(): void {
    const tipo = this.tipoSeleccionadoEstado;
    if (!tipo || this.guardando) return;
    if (tipo.codtipo === undefined) {
      this.cancelarCambioEstado();
      this.mostrarToast('No se pudo identificar el tipo seleccionado.', 'error');
      return;
    }

    this.guardando = true;
    this.tipoService.cambiarEstado(tipo.codtipo, this.estadoNuevo).subscribe({
      next: (resp) => {
        this.guardando = false;
        this.mostrarConfirmacionEstado = false;
        this.tipoSeleccionadoEstado = null;
        this.mostrarToast(resp.message);
        this.cargarTipos();
      },
      error: (error: any) => {
        this.guardando = false;
        this.mostrarConfirmacionEstado = false;
        this.tipoSeleccionadoEstado = null;
        this.mostrarToast(this.obtenerMensajeError(error, 'No se pudo cambiar el estado del tipo.'), 'error');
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
    console.error('[Gestión de Tipos]', error?.error ?? error?.message ?? error);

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
        return 'El tipo de material solicitado no fue encontrado.';
      case 409:
        return 'Conflicto: ya existe un tipo de material con ese nombre o ya se encuentra en ese estado.';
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