import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { EditorialService } from '../../../core/services/editorial.service';
import { PageResponse } from '../../../core/models/page-response.model';
import { Editorial } from '../../../core/models/editorial.model';

type EstadoFiltro = 'Activos' | 'Bajas' | 'Todos';
type TipoMensaje = 'success' | 'error';

@Component({
  selector: 'app-gestion-editoriales',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './gestion-editoriales.html',
  styleUrl: './gestion-editoriales.css',
})
export class GestionEditorialesComponent implements OnInit, OnDestroy {
  editorialesPaginadas: Editorial[] = [];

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
  editorialActual: Editorial = { nombre: '' };

  mostrarConfirmacionEstado = false;
  editorialSeleccionadaEstado: Editorial | null = null;
  estadoNuevo: 0 | 1 = 0;

  mensajeToast = '';
  tipoMensajeToast: TipoMensaje = 'success';
  private toastTimeout: ReturnType<typeof setTimeout> | null = null;

  constructor(private readonly editorialService: EditorialService) {}

  ngOnInit(): void {
    this.cargarEditoriales();
  }

  ngOnDestroy(): void {
    this.limpiarTemporizadorToast();
  }

  private obtenerParametroEstado(): number | null {
    if (this.filtroEstado === 'Activos') return 1;
    if (this.filtroEstado === 'Bajas') return 0;
    return null;
  }

  cargarEditoriales(): void {
    const pageBackend = Math.max(0, this.paginaActual - 1);

    this.editorialService.listarEditorialesPaginado(
      pageBackend,
      this.itemsPorPagina,
      this.filtroTexto,
      this.obtenerParametroEstado()
    ).subscribe({
      next: (respuesta: PageResponse<Editorial>) => {
        const contenido = respuesta?.content || [];
        const totalPaginasBackend = respuesta?.page?.totalPages ?? (respuesta as any)?.totalPages ?? 0;

        if (contenido.length === 0 && this.paginaActual > 1 && totalPaginasBackend > 0) {
          this.paginaActual = Math.min(this.paginaActual - 1, totalPaginasBackend);
          this.cargarEditoriales();
          return;
        }

        this.editorialesPaginadas = contenido;
        this.totalPaginas = totalPaginasBackend > 0 ? totalPaginasBackend : 1;
        this.paginasArray = Array.from({ length: this.totalPaginas }, (_, index) => index + 1);
      },
      error: (error: any) => {
        this.mostrarToast(this.obtenerMensajeError(error, 'No se pudieron cargar las editoriales.'), 'error');
      },
    });
  }

  aplicarFiltros(): void {
    this.paginaActual = 1;
    this.cargarEditoriales();
  }

  cambiarPagina(pagina: number): void {
    if (pagina < 1 || pagina > this.totalPaginas || pagina === this.paginaActual) return;
    this.paginaActual = pagina;
    this.cargarEditoriales();
  }

  abrirModalNuevo(): void {
    this.modoEdicion = false;
    this.mostrarConfirmacionGuardar = false;
    this.mensajeValidacion = '';
    this.editorialActual = { nombre: '' };
    this.mostrarModal = true;
  }

  abrirModalModificar(editorial: Editorial): void {
    this.modoEdicion = true;
    this.mostrarConfirmacionGuardar = false;
    this.mensajeValidacion = '';
    this.editorialActual = { ...editorial };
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

    const nombre = (this.editorialActual.nombre || '').trim();
    if (!nombre) {
      this.mensajeValidacion = 'El nombre de la editorial es obligatorio.';
      return;
    }

    if (nombre.length > 40) {
      this.mensajeValidacion = 'El nombre de la editorial no puede superar los 40 caracteres.';
      return;
    }

    this.editorialActual.nombre = nombre;
    this.mensajeValidacion = '';
    this.mostrarConfirmacionGuardar = true;
  }

  cancelarConfirmacionGuardar(): void {
    if (this.guardando) return;
    this.mostrarConfirmacionGuardar = false;
  }

  confirmarGuardarCambios(): void {
    if (this.guardando) return;

    const nombre = this.editorialActual.nombre.trim();
    const editorial: Editorial = { ...this.editorialActual, nombre };

    const operacion = this.modoEdicion
      ? this.editorialActual.code === undefined
        ? null
        : this.editorialService.modificarEditorial(this.editorialActual.code, editorial)
      : this.editorialService.guardarEditorial(editorial);

    if (!operacion) {
      this.mostrarConfirmacionGuardar = false;
      this.mensajeValidacion = 'No se pudo identificar la editorial que se desea modificar.';
      return;
    }

    this.guardando = true;
    operacion.subscribe({
      next: (resp) => {
        this.guardando = false;
        this.mostrarConfirmacionGuardar = false;
        this.mostrarModal = false;
        this.mostrarToast(resp.message);
        this.cargarEditoriales();
      },
      error: (error: any) => {
        this.guardando = false;
        this.mostrarConfirmacionGuardar = false;
        this.mensajeValidacion = this.obtenerMensajeError(
          error,
          this.modoEdicion ? 'No se pudo modificar la editorial.' : 'No se pudo guardar la editorial.'
        );
      },
    });
  }

  confirmarCambioEstado(editorial: Editorial, estado: 0 | 1): void {
    this.editorialSeleccionadaEstado = editorial;
    this.estadoNuevo = estado;
    this.mostrarConfirmacionEstado = true;
  }

  cancelarCambioEstado(): void {
    if (this.guardando) return;
    this.mostrarConfirmacionEstado = false;
    this.editorialSeleccionadaEstado = null;
  }

  ejecutarCambioEstado(): void {
    const editorial = this.editorialSeleccionadaEstado;
    if (!editorial || this.guardando) return;
    if (editorial.code === undefined) {
      this.cancelarCambioEstado();
      this.mostrarToast('No se pudo identificar la editorial seleccionada.', 'error');
      return;
    }

    this.guardando = true;
    this.editorialService.cambiarEstado(editorial.code, this.estadoNuevo).subscribe({
      next: (resp) => {
        this.guardando = false;
        this.mostrarConfirmacionEstado = false;
        this.editorialSeleccionadaEstado = null;
        this.mostrarToast(resp.message);
        this.cargarEditoriales();
      },
      error: (error: any) => {
        this.guardando = false;
        this.mostrarConfirmacionEstado = false;
        this.editorialSeleccionadaEstado = null;
        this.mostrarToast(this.obtenerMensajeError(error, 'No se pudo cambiar el estado de la editorial.'), 'error');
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
    console.error('[Gestión de Editoriales]', error?.error ?? error?.message ?? error);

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
        return 'La editorial solicitada no fue encontrada.';
      case 409:
        return 'Conflicto: ya existe una editorial con ese nombre o ya se encuentra en ese estado.';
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