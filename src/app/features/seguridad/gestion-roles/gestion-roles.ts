import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RolService } from '../../../core/services/rol.service';
import { PageResponse } from '../../../core/models/page-response.model';
import { Rol } from '../../../core/models/rol.model';

@Component({
  selector: 'app-gestion-roles',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './gestion-roles.html',
  styleUrls: ['./gestion-roles.css']
})
export class GestionRolesComponent implements OnInit, OnDestroy {

  rolesPaginados: Rol[] = [];

  filtroNombre: string = '';
  filtroEstado: 'activos' | 'bajas' | 'todos' = 'activos';

  paginaActual: number = 1;
  itemsPorPagina: number = 15;
  totalPaginas: number = 1;
  paginasArray: number[] = [1];

  mostrarModalFormulario: boolean = false;
  modoEdicion: boolean = false;
  rolForm: Rol = { nombre: '' };
  mensajeValidacionRol: string = '';

  mostrarModalConfirmacion: boolean = false;
  mensajeConfirmacion: string = '';
  accionPendiente: 'guardar' | 'modificar' | 'eliminar' | 'habilitar' | null = null;
  rolSeleccionadoAccion: Rol | null = null;
  procesando: boolean = false;

  toastMensaje: string = '';
  toastTipo: 'success' | 'error' = 'success';
  mostrarToastFlag: boolean = false;
  private toastTimeout: ReturnType<typeof setTimeout> | null = null;

  constructor(private rolService: RolService) {}

  ngOnInit(): void {
    this.cargarRoles();
  }

  ngOnDestroy(): void {
    this.limpiarTemporizadorToast();
  }

  private obtenerParametroEstado(): number | null {
    if (this.filtroEstado === 'activos') return 1;
    if (this.filtroEstado === 'bajas') return 0;
    return null;
  }

  cargarRoles(): void {
    const pageBackend = Math.max(0, this.paginaActual - 1);

    this.rolService.listarRolesPaginado(
      pageBackend,
      this.itemsPorPagina,
      this.filtroNombre,
      this.obtenerParametroEstado()
    ).subscribe({
      next: (respuesta: PageResponse<Rol>) => {
        const contenido = respuesta?.content || [];
        const totalPaginasBackend = respuesta?.page?.totalPages ?? (respuesta as any)?.totalPages ?? 0;

        if (contenido.length === 0 && this.paginaActual > 1 && totalPaginasBackend > 0) {
          this.paginaActual = Math.min(this.paginaActual - 1, totalPaginasBackend);
          this.cargarRoles();
          return;
        }

        this.rolesPaginados = contenido;
        this.totalPaginas = totalPaginasBackend > 0 ? totalPaginasBackend : 1;
        this.paginasArray = Array.from({ length: this.totalPaginas }, (_, i) => i + 1);
      },
      error: (err: any) => {
        this.mostrarToast(
          this.obtenerMensajeError(err, 'Error al cargar la lista de roles.'),
          'error'
        );
      }
    });
  }

  aplicarFiltros(): void {
    this.paginaActual = 1;
    this.cargarRoles();
  }

  abrirModalNuevo(): void {
    this.modoEdicion = false;
    this.mensajeValidacionRol = '';
    this.rolForm = { nombre: '' };
    this.mostrarModalFormulario = true;
  }

  abrirModalEditar(rol: Rol): void {
    this.modoEdicion = true;
    this.mensajeValidacionRol = '';
    this.rolForm = { codr: rol.codr, nombre: rol.nombre, estado: rol.estado };
    this.mostrarModalFormulario = true;
  }

  cerrarModalFormulario(): void {
    if (this.procesando) return;
    this.mostrarModalFormulario = false;
    this.mensajeValidacionRol = '';
  }

  limpiarMensajeValidacionRol(): void {
    this.mensajeValidacionRol = '';
  }

  solicitarConfirmacionFormulario(): void {
    const nombreLimpio = (this.rolForm.nombre || '').trim();

    if (!nombreLimpio) {
      this.mensajeValidacionRol = 'El nombre del rol es obligatorio.';
      return;
    }

    if (nombreLimpio.length > 40) {
      this.mensajeValidacionRol = 'El nombre del rol no puede superar los 40 caracteres.';
      return;
    }

    this.rolForm.nombre = nombreLimpio;
    this.mensajeValidacionRol = '';

    if (this.modoEdicion) {
      this.accionPendiente = 'modificar';
      this.mensajeConfirmacion = '¿Seguro de modificar los datos del rol?';
    } else {
      this.accionPendiente = 'guardar';
      this.mensajeConfirmacion = '¿Seguro de guardar los datos del rol?';
    }
    this.mostrarModalConfirmacion = true;
  }

  abrirModalEliminar(rol: Rol): void {
    if (rol.estado === 0) return;
    this.rolSeleccionadoAccion = rol;
    this.accionPendiente = 'eliminar';
    this.mensajeConfirmacion = '¿Seguro de dar de baja el rol?';
    this.mostrarModalConfirmacion = true;
  }

  abrirModalHabilitar(rol: Rol): void {
    if (rol.estado === 1) return;
    this.rolSeleccionadoAccion = rol;
    this.accionPendiente = 'habilitar';
    this.mensajeConfirmacion = '¿Seguro de habilitar el rol?';
    this.mostrarModalConfirmacion = true;
  }

  cancelarConfirmacion(): void {
    if (this.procesando) return;
    this.mostrarModalConfirmacion = false;
    this.accionPendiente = null;
    this.rolSeleccionadoAccion = null;
  }

  confirmarAccion(): void {
    if (this.procesando || !this.accionPendiente) return;

    if (this.accionPendiente === 'guardar') {
      this.procesando = true;
      this.rolService.crearRol(this.rolForm).subscribe({
        next: (resp) => this.finalizarExito(resp.message),
        error: (err: any) => this.finalizarErrorFormulario(err, 'No se pudo guardar el rol.')
      });
      return;
    }

    if (this.accionPendiente === 'modificar' && this.rolForm.codr) {
      this.procesando = true;
      this.rolService.modificarRol(this.rolForm.codr, this.rolForm).subscribe({
        next: (resp) => this.finalizarExito(resp.message),
        error: (err: any) => this.finalizarErrorFormulario(err, 'No se pudo modificar el rol.')
      });
      return;
    }

    if (this.accionPendiente === 'eliminar' && this.rolSeleccionadoAccion?.codr) {
      this.procesando = true;
      this.rolService.eliminarRol(this.rolSeleccionadoAccion.codr).subscribe({
        next: (resp) => this.finalizarExito(resp.message),
        error: (err: any) => this.finalizarErrorToast(err, 'No se pudo dar de baja el rol.')
      });
      return;
    }

    if (this.accionPendiente === 'habilitar' && this.rolSeleccionadoAccion?.codr) {
      this.procesando = true;
      this.rolService.habilitarRol(this.rolSeleccionadoAccion.codr).subscribe({
        next: (resp) => this.finalizarExito(resp.message),
        error: (err: any) => this.finalizarErrorToast(err, 'No se pudo habilitar el rol.')
      });
    }
  }

  private finalizarExito(mensaje: string): void {
    this.procesando = false;
    this.mostrarModalConfirmacion = false;
    this.mostrarModalFormulario = false;
    this.mensajeValidacionRol = '';
    this.accionPendiente = null;
    this.rolSeleccionadoAccion = null;
    this.mostrarToast(mensaje, 'success');
    this.cargarRoles();
  }

  private finalizarErrorFormulario(error: any, mensajePredeterminado: string): void {
    this.procesando = false;
    this.mostrarModalConfirmacion = false;
    this.accionPendiente = null;
    this.mensajeValidacionRol = this.obtenerMensajeError(error, mensajePredeterminado);
  }

  private finalizarErrorToast(error: any, mensajePredeterminado: string): void {
    this.procesando = false;
    this.mostrarModalConfirmacion = false;
    this.accionPendiente = null;
    this.rolSeleccionadoAccion = null;
    this.mostrarToast(this.obtenerMensajeError(error, mensajePredeterminado), 'error');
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
    console.error('[Gestión de Roles]', error?.error ?? error?.message ?? error);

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
        return 'El rol solicitado no fue encontrado.';
      case 409:
        return 'Conflicto: ya existe un rol con esos datos o ya se encuentra en ese estado.';
      default:
        return mensajePredeterminado;
    }
  }

  cambiarPagina(pagina: number): void {
    if (pagina < 1 || pagina > this.totalPaginas || pagina === this.paginaActual) return;
    this.paginaActual = pagina;
    this.cargarRoles();
  }

  mostrarToast(mensaje: string, tipo: 'success' | 'error' = 'success'): void {
    this.limpiarTemporizadorToast();
    this.toastMensaje = mensaje;
    this.toastTipo = tipo;
    this.mostrarToastFlag = true;

    if (tipo === 'success') {
      this.toastTimeout = setTimeout(() => {
        this.cerrarToast();
      }, 2500);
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