import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { UsuarioService } from '../../../core/services/usuario.service';
import { RolService } from '../../../core/services/rol.service';
import { PageResponse } from '../../../core/models/page-response.model';
import { Usuario } from '../../../core/models/usuario.model';
import { Rol } from '../../../core/models/rol.model';

@Component({
  selector: 'app-gestion-asignar-roles-usuario',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './gestion-asignar-roles.html',
  styleUrls: ['./gestion-asignar-roles.css']
})
export class GestionAsignarRolesComponent implements OnInit, OnDestroy {

  usuariosPaginados: Usuario[] = [];
  usuarioSeleccionado: Usuario | null = null;
  filtroUsuario: string = '';
  paginaUsuario: number = 1;
  totalPaginasUsuario: number = 1;
  paginasUsuarioArray: number[] = [1];

  rolesPaginados: Rol[] = [];
  rolesAsignadosIds: Set<number> = new Set<number>();
  filtroRol: string = '';
  filtroAsignacion: 'todos' | 'si' | 'no' = 'todos';
  paginaRol: number = 1;
  totalPaginasRol: number = 1;
  paginasRolArray: number[] = [1];
  cargandoRoles: boolean = false;

  itemsPorPagina: number = 10;
  procesandoIds: Set<number> = new Set<number>();

  toastMensaje: string = '';
  toastTipo: 'success' | 'error' = 'success';
  mostrarToastFlag: boolean = false;
  private toastTimeout: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private usuarioService: UsuarioService,
    private rolService: RolService
  ) {}

  ngOnInit(): void {
    this.cargarUsuarios();
  }

  ngOnDestroy(): void {
    this.limpiarTemporizadorToast();
  }

  cargarUsuarios(): void {
    const pageBackend = Math.max(0, this.paginaUsuario - 1);

    this.usuarioService.listarUsuariosPaginado(
      pageBackend,
      this.itemsPorPagina,
      this.filtroUsuario
    ).subscribe({
      next: (respuesta: PageResponse<Usuario>) => {
        const contenido = respuesta?.content || [];
        const totalPaginasBackend = respuesta?.page?.totalPages ?? (respuesta as any)?.totalPages ?? 0;

        if (contenido.length === 0 && this.paginaUsuario > 1 && totalPaginasBackend > 0) {
          this.paginaUsuario = Math.min(this.paginaUsuario - 1, totalPaginasBackend);
          this.cargarUsuarios();
          return;
        }

        this.usuariosPaginados = contenido;
        this.totalPaginasUsuario = totalPaginasBackend > 0 ? totalPaginasBackend : 1;
        this.paginasUsuarioArray = Array.from({ length: this.totalPaginasUsuario }, (_, i) => i + 1);
      },
      error: (err: any) => this.mostrarToast(
        this.obtenerMensajeError(err, 'Error al cargar la lista de usuarios.'),
        'error'
      )
    });
  }

  aplicarFiltroUsuarios(): void {
    this.paginaUsuario = 1;
    this.cargarUsuarios();
  }

  cambiarPaginaUsuario(pag: number): void {
    if (pag < 1 || pag > this.totalPaginasUsuario || pag === this.paginaUsuario) return;
    this.paginaUsuario = pag;
    this.cargarUsuarios();
  }

  seleccionarUsuario(usuario: Usuario): void {
    if (!usuario.login) return;

    const loginSeleccionado = usuario.login;
    this.usuarioSeleccionado = usuario;
    this.rolesAsignadosIds = new Set<number>();
    this.rolesPaginados = [];
    this.paginaRol = 1;
    this.totalPaginasRol = 1;
    this.paginasRolArray = [1];
    this.cargandoRoles = true;

    forkJoin({
      ids: this.usuarioService.obtenerRolesPorUsuario(loginSeleccionado),
      pagina: this.rolService.listarRolesPorUsuarioPaginado(
        loginSeleccionado,
        0,
        this.itemsPorPagina,
        this.filtroRol,
        this.filtroAsignacion
      )
    }).subscribe({
      next: ({ ids, pagina }) => {
        if (this.usuarioSeleccionado?.login !== loginSeleccionado) return;
        this.rolesAsignadosIds = new Set<number>(ids || []);
        this.actualizarEstadoPaginaRoles(pagina);
        this.cargandoRoles = false;
      },
      error: (err: any) => {
        if (this.usuarioSeleccionado?.login !== loginSeleccionado) return;
        this.cargandoRoles = false;
        this.mostrarToast(
          this.obtenerMensajeError(err, 'No se pudieron cargar los roles del usuario.'),
          'error'
        );
      }
    });
  }

  cargarRolesPaginados(): void {
    if (!this.usuarioSeleccionado?.login) {
      this.rolesPaginados = [];
      this.paginaRol = 1;
      this.totalPaginasRol = 1;
      this.paginasRolArray = [1];
      return;
    }

    const loginSeleccionado = this.usuarioSeleccionado.login;
    const pageBackend = Math.max(0, this.paginaRol - 1);
    this.cargandoRoles = true;

    this.rolService.listarRolesPorUsuarioPaginado(
      loginSeleccionado,
      pageBackend,
      this.itemsPorPagina,
      this.filtroRol,
      this.filtroAsignacion
    ).subscribe({
      next: (respuesta: PageResponse<Rol>) => {
        if (this.usuarioSeleccionado?.login !== loginSeleccionado) return;

        const contenido = respuesta?.content || [];
        const totalPaginasBackend = respuesta?.page?.totalPages ?? (respuesta as any)?.totalPages ?? 0;

        if (contenido.length === 0 && this.paginaRol > 1 && totalPaginasBackend > 0) {
          this.paginaRol = Math.min(this.paginaRol - 1, totalPaginasBackend);
          this.cargarRolesPaginados();
          return;
        }

        this.actualizarEstadoPaginaRoles(respuesta);
        this.cargandoRoles = false;
      },
      error: (err: any) => {
        if (this.usuarioSeleccionado?.login !== loginSeleccionado) return;
        this.cargandoRoles = false;
        this.mostrarToast(
          this.obtenerMensajeError(err, 'Error al cargar la lista de roles.'),
          'error'
        );
      }
    });
  }

  private actualizarEstadoPaginaRoles(respuesta: PageResponse<Rol>): void {
    const contenido = respuesta?.content || [];
    const totalPaginasBackend = respuesta?.page?.totalPages ?? (respuesta as any)?.totalPages ?? 0;

    this.rolesPaginados = contenido;
    this.totalPaginasRol = totalPaginasBackend > 0 ? totalPaginasBackend : 1;
    this.paginasRolArray = Array.from({ length: this.totalPaginasRol }, (_, i) => i + 1);
  }

  aplicarFiltroRoles(): void {
    if (!this.usuarioSeleccionado) {
      this.rolesPaginados = [];
      this.paginaRol = 1;
      this.totalPaginasRol = 1;
      this.paginasRolArray = [1];
      return;
    }

    this.paginaRol = 1;
    this.cargarRolesPaginados();
  }

  cambiarPaginaRol(pag: number): void {
    if (!this.usuarioSeleccionado || pag < 1 || pag > this.totalPaginasRol || pag === this.paginaRol) return;
    this.paginaRol = pag;
    this.cargarRolesPaginados();
  }

  estaAsignado(codr?: number): boolean {
    return codr !== undefined && this.rolesAsignadosIds.has(codr);
  }

  toggleRol(rol: Rol, event: Event): void {
    const input = event.target as HTMLInputElement;

    if (!this.usuarioSeleccionado || !this.usuarioSeleccionado.login || !rol.codr) {
      input.checked = false;
      this.mostrarToast('Seleccione primero un usuario de la lista izquierda.', 'error');
      return;
    }

    const login = this.usuarioSeleccionado.login;
    const codr = rol.codr;
    const marcar = input.checked;

    this.procesandoIds.add(codr);

    if (marcar) {
      this.usuarioService.asignarRol(login, codr).subscribe({
        next: (resp) => {
          this.rolesAsignadosIds.add(codr);
          this.procesandoIds.delete(codr);
          if (this.filtroAsignacion !== 'todos') {
            this.cargarRolesPaginados();
          }
          this.mostrarToast(resp.message, 'success');
        },
        error: (err: any) => {
          input.checked = false;
          this.procesandoIds.delete(codr);
          this.mostrarToast(
            this.obtenerMensajeError(err, 'Error al asignar el rol.'),
            'error'
          );
        }
      });
    } else {
      this.usuarioService.desasignarRol(login, codr).subscribe({
        next: (resp) => {
          this.rolesAsignadosIds.delete(codr);
          this.procesandoIds.delete(codr);
          if (this.filtroAsignacion !== 'todos') {
            this.cargarRolesPaginados();
          }
          this.mostrarToast(resp.message, 'success');
        },
        error: (err: any) => {
          input.checked = true;
          this.procesandoIds.delete(codr);
          this.mostrarToast(
            this.obtenerMensajeError(err, 'Error al desasignar el rol.'),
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
    console.error('[Asignación Roles a Usuario]', error?.error ?? error?.message ?? error);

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
        return 'El usuario o rol solicitado no fue encontrado.';
      case 409:
        return 'Conflicto al actualizar la asignación de roles.';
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