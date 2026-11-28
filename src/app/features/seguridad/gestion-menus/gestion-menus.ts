import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MenuService } from '../../../core/services/menu.service';
import { PageResponse } from '../../../core/models/page-response.model';
import { Menu } from '../../../core/models/menu.model';

@Component({
  selector: 'app-gestion-menus',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './gestion-menus.html',
  styleUrls: ['./gestion-menus.css']
})
export class GestionMenusComponent implements OnInit, OnDestroy {

  menusPaginados: Menu[] = [];

  filtroNombre: string = '';
  filtroEstado: 'activos' | 'bajas' | 'todos' = 'activos';

  paginaActual: number = 1;
  itemsPorPagina: number = 10;
  totalPaginas: number = 1;
  paginasArray: number[] = [1];

  mostrarModalFormulario: boolean = false;
  modoEdicion: boolean = false;
  menuForm: Menu = { nombre: '' };
  mensajeValidacionMenu: string = '';

  mostrarModalConfirmacion: boolean = false;
  mensajeConfirmacion: string = '';
  accionPendiente: 'guardar' | 'modificar' | 'eliminar' | 'habilitar' | null = null;
  menuSeleccionadoAccion: Menu | null = null;
  procesando: boolean = false;

  toastMensaje: string = '';
  toastTipo: 'success' | 'error' = 'success';
  mostrarToastFlag: boolean = false;
  private toastTimeout: ReturnType<typeof setTimeout> | null = null;

  constructor(private menuService: MenuService) {}

  ngOnInit(): void {
    this.cargarMenus();
  }

  ngOnDestroy(): void {
    this.limpiarTemporizadorToast();
  }

  private obtenerParametroEstado(): number | null {
    if (this.filtroEstado === 'activos') return 1;
    if (this.filtroEstado === 'bajas') return 0;
    return null;
  }

  cargarMenus(): void {
    const pageBackend = Math.max(0, this.paginaActual - 1);

    this.menuService.listarMenusPaginado(
      pageBackend,
      this.itemsPorPagina,
      this.filtroNombre,
      this.obtenerParametroEstado()
    ).subscribe({
      next: (respuesta: PageResponse<Menu>) => {
        const contenido = respuesta?.content || [];
        const totalPaginasBackend = respuesta?.page?.totalPages ?? (respuesta as any)?.totalPages ?? 0;

        if (contenido.length === 0 && this.paginaActual > 1 && totalPaginasBackend > 0) {
          this.paginaActual = Math.min(this.paginaActual - 1, totalPaginasBackend);
          this.cargarMenus();
          return;
        }

        this.menusPaginados = contenido;
        this.totalPaginas = totalPaginasBackend > 0 ? totalPaginasBackend : 1;
        this.paginasArray = Array.from({ length: this.totalPaginas }, (_, i) => i + 1);
      },
      error: (err: any) => {
        this.mostrarToast(
          this.obtenerMensajeError(err, 'Error al cargar la lista de menús.'),
          'error'
        );
      }
    });
  }

  aplicarFiltros(): void {
    this.paginaActual = 1;
    this.cargarMenus();
  }

  abrirModalNuevo(): void {
    this.modoEdicion = false;
    this.mensajeValidacionMenu = '';
    this.menuForm = { nombre: '' };
    this.mostrarModalFormulario = true;
  }

  abrirModalEditar(menu: Menu): void {
    this.modoEdicion = true;
    this.mensajeValidacionMenu = '';
    this.menuForm = { codm: menu.codm, nombre: menu.nombre, estado: menu.estado };
    this.mostrarModalFormulario = true;
  }

  cerrarModalFormulario(): void {
    if (this.procesando) return;
    this.mostrarModalFormulario = false;
    this.mensajeValidacionMenu = '';
  }

  limpiarMensajeValidacionMenu(): void {
    this.mensajeValidacionMenu = '';
  }

  solicitarConfirmacionFormulario(): void {
    const nombreLimpio = (this.menuForm.nombre || '').trim();

    if (!nombreLimpio) {
      this.mensajeValidacionMenu = 'El nombre del menú es obligatorio.';
      return;
    }

    if (nombreLimpio.length > 40) {
      this.mensajeValidacionMenu = 'El nombre del menú no puede superar los 40 caracteres.';
      return;
    }

    this.menuForm.nombre = nombreLimpio;
    this.mensajeValidacionMenu = '';

    if (this.modoEdicion) {
      this.accionPendiente = 'modificar';
      this.mensajeConfirmacion = '¿Seguro de modificar los datos del menú?';
    } else {
      this.accionPendiente = 'guardar';
      this.mensajeConfirmacion = '¿Seguro de guardar los datos del menú?';
    }
    this.mostrarModalConfirmacion = true;
  }

  abrirModalEliminar(menu: Menu): void {
    if (menu.estado === 0) return;
    this.menuSeleccionadoAccion = menu;
    this.accionPendiente = 'eliminar';
    this.mensajeConfirmacion = '¿Seguro de dar de baja el menú?';
    this.mostrarModalConfirmacion = true;
  }

  abrirModalHabilitar(menu: Menu): void {
    if (menu.estado === 1) return;
    this.menuSeleccionadoAccion = menu;
    this.accionPendiente = 'habilitar';
    this.mensajeConfirmacion = '¿Seguro de habilitar el menú?';
    this.mostrarModalConfirmacion = true;
  }

  cancelarConfirmacion(): void {
    if (this.procesando) return;
    this.mostrarModalConfirmacion = false;
    this.accionPendiente = null;
    this.menuSeleccionadoAccion = null;
  }

  confirmarAccion(): void {
    if (this.procesando || !this.accionPendiente) return;

    if (this.accionPendiente === 'guardar') {
      this.procesando = true;
      this.menuService.crearMenu(this.menuForm).subscribe({
        next: (resp) => this.finalizarExito(resp.message),
        error: (err: any) => this.finalizarErrorFormulario(err, 'No se pudo guardar el menú.')
      });
      return;
    }

    if (this.accionPendiente === 'modificar' && this.menuForm.codm) {
      this.procesando = true;
      this.menuService.modificarMenu(this.menuForm.codm, this.menuForm).subscribe({
        next: (resp) => this.finalizarExito(resp.message),
        error: (err: any) => this.finalizarErrorFormulario(err, 'No se pudo modificar el menú.')
      });
      return;
    }

    if (this.accionPendiente === 'eliminar' && this.menuSeleccionadoAccion?.codm) {
      this.procesando = true;
      this.menuService.eliminarMenu(this.menuSeleccionadoAccion.codm).subscribe({
        next: (resp) => this.finalizarExito(resp.message),
        error: (err: any) => this.finalizarErrorToast(err, 'No se pudo dar de baja el menú.')
      });
      return;
    }

    if (this.accionPendiente === 'habilitar' && this.menuSeleccionadoAccion?.codm) {
      this.procesando = true;
      this.menuService.habilitarMenu(this.menuSeleccionadoAccion.codm).subscribe({
        next: (resp) => this.finalizarExito(resp.message),
        error: (err: any) => this.finalizarErrorToast(err, 'No se pudo habilitar el menú.')
      });
    }
  }

  private finalizarExito(mensaje: string): void {
    this.procesando = false;
    this.mostrarModalConfirmacion = false;
    this.mostrarModalFormulario = false;
    this.mensajeValidacionMenu = '';
    this.accionPendiente = null;
    this.menuSeleccionadoAccion = null;
    this.mostrarToast(mensaje, 'success');
    this.cargarMenus();
  }

  private finalizarErrorFormulario(error: any, mensajePredeterminado: string): void {
    this.procesando = false;
    this.mostrarModalConfirmacion = false;
    this.accionPendiente = null;
    this.mensajeValidacionMenu = this.obtenerMensajeError(error, mensajePredeterminado);
  }

  private finalizarErrorToast(error: any, mensajePredeterminado: string): void {
    this.procesando = false;
    this.mostrarModalConfirmacion = false;
    this.accionPendiente = null;
    this.menuSeleccionadoAccion = null;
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
    console.error('[Gestión de Menús]', error?.error ?? error?.message ?? error);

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
        return 'El menú solicitado no fue encontrado.';
      case 409:
        return 'Conflicto: ya existe un menú con esos datos o ya se encuentra en ese estado.';
      default:
        return mensajePredeterminado;
    }
  }

  cambiarPagina(pagina: number): void {
    if (pagina < 1 || pagina > this.totalPaginas || pagina === this.paginaActual) return;
    this.paginaActual = pagina;
    this.cargarMenus();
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