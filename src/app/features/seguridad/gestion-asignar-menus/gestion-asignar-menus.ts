import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { RolService } from '../../../core/services/rol.service';
import { MenuService } from '../../../core/services/menu.service';
import { PageResponse } from '../../../core/models/page-response.model';
import { Rol } from '../../../core/models/rol.model';
import { Menu } from '../../../core/models/menu.model';

@Component({
  selector: 'app-gestion-asignar-menus',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './gestion-asignar-menus.html',
  styleUrls: ['./gestion-asignar-menus.css']
})
export class GestionAsignarMenusComponent implements OnInit, OnDestroy {

  rolesPaginados: Rol[] = [];
  rolSeleccionado: Rol | null = null;
  filtroRol: string = '';
  paginaRol: number = 1;
  totalPaginasRol: number = 1;
  paginasRolArray: number[] = [1];

  menusPaginados: Menu[] = [];
  menusAsignadosIds: Set<number> = new Set<number>();
  filtroMenu: string = '';
  filtroAsignacion: 'todos' | 'si' | 'no' = 'todos';
  paginaMenu: number = 1;
  totalPaginasMenu: number = 1;
  paginasMenuArray: number[] = [1];
  cargandoMenus: boolean = false;

  itemsPorPagina: number = 10;
  procesandoIds: Set<number> = new Set<number>();

  toastMensaje: string = '';
  toastTipo: 'success' | 'error' = 'success';
  mostrarToastFlag: boolean = false;
  private toastTimeout: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private rolService: RolService,
    private menuService: MenuService
  ) {}

  ngOnInit(): void {
    this.cargarRoles();
  }

  ngOnDestroy(): void {
    this.limpiarTemporizadorToast();
  }

  cargarRoles(): void {
    const pageBackend = Math.max(0, this.paginaRol - 1);

    this.rolService.listarRolesPaginado(
      pageBackend,
      this.itemsPorPagina,
      this.filtroRol,
      1
    ).subscribe({
      next: (respuesta: PageResponse<Rol>) => {
        const contenido = respuesta?.content || [];
        const totalPaginasBackend = respuesta?.page?.totalPages ?? (respuesta as any)?.totalPages ?? 0;

        if (contenido.length === 0 && this.paginaRol > 1 && totalPaginasBackend > 0) {
          this.paginaRol = Math.min(this.paginaRol - 1, totalPaginasBackend);
          this.cargarRoles();
          return;
        }

        this.rolesPaginados = contenido;
        this.totalPaginasRol = totalPaginasBackend > 0 ? totalPaginasBackend : 1;
        this.paginasRolArray = Array.from({ length: this.totalPaginasRol }, (_, i) => i + 1);
      },
      error: (err: any) => this.mostrarToast(
        this.obtenerMensajeError(err, 'Error al cargar la lista de roles.'),
        'error'
      )
    });
  }

  aplicarFiltroRoles(): void {
    this.paginaRol = 1;
    this.cargarRoles();
  }

  cambiarPaginaRol(pag: number): void {
    if (pag < 1 || pag > this.totalPaginasRol || pag === this.paginaRol) return;
    this.paginaRol = pag;
    this.cargarRoles();
  }

  seleccionarRol(rol: Rol): void {
    if (!rol.codr) return;

    const codrSeleccionado = rol.codr;
    this.rolSeleccionado = rol;
    this.menusAsignadosIds = new Set<number>();
    this.menusPaginados = [];
    this.paginaMenu = 1;
    this.totalPaginasMenu = 1;
    this.paginasMenuArray = [1];
    this.cargandoMenus = true;

    forkJoin({
      ids: this.rolService.obtenerMenusPorRol(codrSeleccionado),
      pagina: this.menuService.listarMenusPorRolPaginado(
        codrSeleccionado,
        0,
        this.itemsPorPagina,
        this.filtroMenu,
        this.filtroAsignacion
      )
    }).subscribe({
      next: ({ ids, pagina }) => {
        if (this.rolSeleccionado?.codr !== codrSeleccionado) return;
        this.menusAsignadosIds = new Set<number>(ids || []);
        this.actualizarEstadoPaginaMenus(pagina);
        this.cargandoMenus = false;
      },
      error: (err: any) => {
        if (this.rolSeleccionado?.codr !== codrSeleccionado) return;
        this.cargandoMenus = false;
        this.mostrarToast(
          this.obtenerMensajeError(err, 'No se pudieron cargar los menús del rol.'),
          'error'
        );
      }
    });
  }

  cargarMenusPaginados(): void {
    if (!this.rolSeleccionado?.codr) {
      this.menusPaginados = [];
      this.paginaMenu = 1;
      this.totalPaginasMenu = 1;
      this.paginasMenuArray = [1];
      return;
    }

    const codrSeleccionado = this.rolSeleccionado.codr;
    const pageBackend = Math.max(0, this.paginaMenu - 1);
    this.cargandoMenus = true;

    this.menuService.listarMenusPorRolPaginado(
      codrSeleccionado,
      pageBackend,
      this.itemsPorPagina,
      this.filtroMenu,
      this.filtroAsignacion
    ).subscribe({
      next: (respuesta: PageResponse<Menu>) => {
        if (this.rolSeleccionado?.codr !== codrSeleccionado) return;

        const contenido = respuesta?.content || [];
        const totalPaginasBackend = respuesta?.page?.totalPages ?? (respuesta as any)?.totalPages ?? 0;

        if (contenido.length === 0 && this.paginaMenu > 1 && totalPaginasBackend > 0) {
          this.paginaMenu = Math.min(this.paginaMenu - 1, totalPaginasBackend);
          this.cargarMenusPaginados();
          return;
        }

        this.actualizarEstadoPaginaMenus(respuesta);
        this.cargandoMenus = false;
      },
      error: (err: any) => {
        if (this.rolSeleccionado?.codr !== codrSeleccionado) return;
        this.cargandoMenus = false;
        this.mostrarToast(
          this.obtenerMensajeError(err, 'Error al cargar la lista de menús.'),
          'error'
        );
      }
    });
  }

  private actualizarEstadoPaginaMenus(respuesta: PageResponse<Menu>): void {
    const contenido = respuesta?.content || [];
    const totalPaginasBackend = respuesta?.page?.totalPages ?? (respuesta as any)?.totalPages ?? 0;

    this.menusPaginados = contenido;
    this.totalPaginasMenu = totalPaginasBackend > 0 ? totalPaginasBackend : 1;
    this.paginasMenuArray = Array.from({ length: this.totalPaginasMenu }, (_, i) => i + 1);
  }

  aplicarFiltroMenus(): void {
    if (!this.rolSeleccionado) {
      this.menusPaginados = [];
      this.paginaMenu = 1;
      this.totalPaginasMenu = 1;
      this.paginasMenuArray = [1];
      return;
    }

    this.paginaMenu = 1;
    this.cargarMenusPaginados();
  }

  cambiarPaginaMenu(pag: number): void {
    if (!this.rolSeleccionado || pag < 1 || pag > this.totalPaginasMenu || pag === this.paginaMenu) return;
    this.paginaMenu = pag;
    this.cargarMenusPaginados();
  }

  estaAsignado(codm?: number): boolean {
    return codm !== undefined && this.menusAsignadosIds.has(codm);
  }

  toggleMenu(menu: Menu, event: Event): void {
    const input = event.target as HTMLInputElement;

    if (!this.rolSeleccionado || !this.rolSeleccionado.codr || !menu.codm) {
      input.checked = false;
      this.mostrarToast('Seleccione primero un rol de la lista izquierda.', 'error');
      return;
    }

    const codr = this.rolSeleccionado.codr;
    const codm = menu.codm;
    const marcar = input.checked;

    this.procesandoIds.add(codm);

    if (marcar) {
      this.rolService.asignarMenu(codr, codm).subscribe({
        next: (resp) => {
          this.menusAsignadosIds.add(codm);
          this.procesandoIds.delete(codm);
          if (this.filtroAsignacion !== 'todos') {
            this.cargarMenusPaginados();
          }
          this.mostrarToast(resp.message, 'success');
        },
        error: (err: any) => {
          input.checked = false;
          this.procesandoIds.delete(codm);
          this.mostrarToast(
            this.obtenerMensajeError(err, 'Error al asignar el menú.'),
            'error'
          );
        }
      });
    } else {
      this.rolService.desasignarMenu(codr, codm).subscribe({
        next: (resp) => {
          this.menusAsignadosIds.delete(codm);
          this.procesandoIds.delete(codm);
          if (this.filtroAsignacion !== 'todos') {
            this.cargarMenusPaginados();
          }
          this.mostrarToast(resp.message, 'success');
        },
        error: (err: any) => {
          input.checked = true;
          this.procesandoIds.delete(codm);
          this.mostrarToast(
            this.obtenerMensajeError(err, 'Error al desasignar el menú.'),
            'error'
          );
        }
      });
    }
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
    console.error('[Asignación Menús a Rol]', error?.error ?? error?.message ?? error);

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
        return 'El rol o menú solicitado no fue encontrado.';
      case 409:
        return 'Conflicto al actualizar la asignación de menús.';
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