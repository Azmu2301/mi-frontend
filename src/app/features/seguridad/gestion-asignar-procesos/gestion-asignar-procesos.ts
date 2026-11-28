import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { MenuService } from '../../../core/services/menu.service';
import { ProcesoService } from '../../../core/services/proceso.service';
import { PageResponse } from '../../../core/models/page-response.model';
import { Menu } from '../../../core/models/menu.model';
import { Proceso } from '../../../core/models/proceso.model';

@Component({
  selector: 'app-gestion-asignar-procesos',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './gestion-asignar-procesos.html',
  styleUrls: ['./gestion-asignar-procesos.css']
})
export class GestionAsignarProcesosComponent implements OnInit, OnDestroy {

  menusPaginados: Menu[] = [];
  menuSeleccionado: Menu | null = null;
  filtroMenu: string = '';
  paginaMenu: number = 1;
  totalPaginasMenu: number = 1;
  paginasMenuArray: number[] = [1];

  procesosPaginados: Proceso[] = [];
  procesosAsignadosIds: Set<number> = new Set<number>();
  filtroProceso: string = '';
  filtroAsignacion: 'todos' | 'si' | 'no' = 'todos';
  paginaProceso: number = 1;
  totalPaginasProceso: number = 1;
  paginasProcesoArray: number[] = [1];
  cargandoProcesos: boolean = false;

  itemsPorPagina: number = 10;
  procesandoIds: Set<number> = new Set<number>();

  toastMensaje: string = '';
  toastTipo: 'success' | 'error' = 'success';
  mostrarToastFlag: boolean = false;
  private toastTimeout: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private menuService: MenuService,
    private procesoService: ProcesoService
  ) {}

  ngOnInit(): void {
    this.cargarMenus();
  }

  ngOnDestroy(): void {
    this.limpiarTemporizadorToast();
  }

  cargarMenus(): void {
    const pageBackend = Math.max(0, this.paginaMenu - 1);

    this.menuService.listarMenusPaginado(
      pageBackend,
      this.itemsPorPagina,
      this.filtroMenu,
      1
    ).subscribe({
      next: (respuesta: PageResponse<Menu>) => {
        const contenido = respuesta?.content || [];
        const totalPaginasBackend = respuesta?.page?.totalPages ?? (respuesta as any)?.totalPages ?? 0;

        if (contenido.length === 0 && this.paginaMenu > 1 && totalPaginasBackend > 0) {
          this.paginaMenu = Math.min(this.paginaMenu - 1, totalPaginasBackend);
          this.cargarMenus();
          return;
        }

        this.menusPaginados = contenido;
        this.totalPaginasMenu = totalPaginasBackend > 0 ? totalPaginasBackend : 1;
        this.paginasMenuArray = Array.from({ length: this.totalPaginasMenu }, (_, i) => i + 1);
      },
      error: (err: any) => this.mostrarToast(
        this.obtenerMensajeError(err, 'Error al cargar la lista de menús.'),
        'error'
      )
    });
  }

  aplicarFiltroMenus(): void {
    this.paginaMenu = 1;
    this.cargarMenus();
  }

  cambiarPaginaMenu(pag: number): void {
    if (pag < 1 || pag > this.totalPaginasMenu || pag === this.paginaMenu) return;
    this.paginaMenu = pag;
    this.cargarMenus();
  }

  seleccionarMenu(menu: Menu): void {
    if (!menu.codm) return;

    const codmSeleccionado = menu.codm;
    this.menuSeleccionado = menu;
    this.procesosAsignadosIds = new Set<number>();
    this.procesosPaginados = [];
    this.paginaProceso = 1;
    this.totalPaginasProceso = 1;
    this.paginasProcesoArray = [1];
    this.cargandoProcesos = true;

    forkJoin({
      ids: this.menuService.obtenerProcesosPorMenu(codmSeleccionado),
      pagina: this.procesoService.listarProcesosPorMenuPaginado(
        codmSeleccionado,
        0,
        this.itemsPorPagina,
        this.filtroProceso,
        this.filtroAsignacion
      )
    }).subscribe({
      next: ({ ids, pagina }) => {
        if (this.menuSeleccionado?.codm !== codmSeleccionado) return;
        this.procesosAsignadosIds = new Set<number>(ids || []);
        this.actualizarEstadoPaginaProcesos(pagina);
        this.cargandoProcesos = false;
      },
      error: (err: any) => {
        if (this.menuSeleccionado?.codm !== codmSeleccionado) return;
        this.cargandoProcesos = false;
        this.mostrarToast(
          this.obtenerMensajeError(err, 'No se pudieron cargar los procesos del menú.'),
          'error'
        );
      }
    });
  }

  cargarProcesosPaginados(): void {
    if (!this.menuSeleccionado?.codm) {
      this.procesosPaginados = [];
      this.paginaProceso = 1;
      this.totalPaginasProceso = 1;
      this.paginasProcesoArray = [1];
      return;
    }

    const codmSeleccionado = this.menuSeleccionado.codm;
    const pageBackend = Math.max(0, this.paginaProceso - 1);
    this.cargandoProcesos = true;

    this.procesoService.listarProcesosPorMenuPaginado(
      codmSeleccionado,
      pageBackend,
      this.itemsPorPagina,
      this.filtroProceso,
      this.filtroAsignacion
    ).subscribe({
      next: (respuesta: PageResponse<Proceso>) => {
        if (this.menuSeleccionado?.codm !== codmSeleccionado) return;

        const contenido = respuesta?.content || [];
        const totalPaginasBackend = respuesta?.page?.totalPages ?? (respuesta as any)?.totalPages ?? 0;

        if (contenido.length === 0 && this.paginaProceso > 1 && totalPaginasBackend > 0) {
          this.paginaProceso = Math.min(this.paginaProceso - 1, totalPaginasBackend);
          this.cargarProcesosPaginados();
          return;
        }

        this.actualizarEstadoPaginaProcesos(respuesta);
        this.cargandoProcesos = false;
      },
      error: (err: any) => {
        if (this.menuSeleccionado?.codm !== codmSeleccionado) return;
        this.cargandoProcesos = false;
        this.mostrarToast(
          this.obtenerMensajeError(err, 'Error al cargar la lista de procesos.'),
          'error'
        );
      }
    });
  }

  private actualizarEstadoPaginaProcesos(respuesta: PageResponse<Proceso>): void {
    const contenido = respuesta?.content || [];
    const totalPaginasBackend = respuesta?.page?.totalPages ?? (respuesta as any)?.totalPages ?? 0;

    this.procesosPaginados = contenido;
    this.totalPaginasProceso = totalPaginasBackend > 0 ? totalPaginasBackend : 1;
    this.paginasProcesoArray = Array.from({ length: this.totalPaginasProceso }, (_, i) => i + 1);
  }

  aplicarFiltroProcesos(): void {
    if (!this.menuSeleccionado) {
      this.procesosPaginados = [];
      this.paginaProceso = 1;
      this.totalPaginasProceso = 1;
      this.paginasProcesoArray = [1];
      return;
    }

    this.paginaProceso = 1;
    this.cargarProcesosPaginados();
  }

  cambiarPaginaProceso(pag: number): void {
    if (!this.menuSeleccionado || pag < 1 || pag > this.totalPaginasProceso || pag === this.paginaProceso) return;
    this.paginaProceso = pag;
    this.cargarProcesosPaginados();
  }

  estaAsignado(codp: number): boolean {
    return this.procesosAsignadosIds.has(codp);
  }

  toggleProceso(proceso: Proceso, event: Event): void {
    const input = event.target as HTMLInputElement;

    if (!this.menuSeleccionado || !this.menuSeleccionado.codm) {
      input.checked = false;
      this.mostrarToast('Seleccione primero un menú de la lista izquierda.', 'error');
      return;
    }

    const codm = this.menuSeleccionado.codm;
    const codp = proceso.codp;
    const marcar = input.checked;

    this.procesandoIds.add(codp);

    if (marcar) {
      this.menuService.asignarProceso(codm, codp).subscribe({
        next: (resp) => {
          this.procesosAsignadosIds.add(codp);
          this.procesandoIds.delete(codp);
          if (this.filtroAsignacion !== 'todos') {
            this.cargarProcesosPaginados();
          }
          this.mostrarToast(resp.message, 'success');
        },
        error: (err: any) => {
          input.checked = false;
          this.procesandoIds.delete(codp);
          this.mostrarToast(
            this.obtenerMensajeError(err, 'Error al asignar el proceso.'),
            'error'
          );
        }
      });
    } else {
      this.menuService.desasignarProceso(codm, codp).subscribe({
        next: (resp) => {
          this.procesosAsignadosIds.delete(codp);
          this.procesandoIds.delete(codp);
          if (this.filtroAsignacion !== 'todos') {
            this.cargarProcesosPaginados();
          }
          this.mostrarToast(resp.message, 'success');
        },
        error: (err: any) => {
          input.checked = true;
          this.procesandoIds.delete(codp);
          this.mostrarToast(
            this.obtenerMensajeError(err, 'Error al desasignar el proceso.'),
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
    console.error('[Asignación Procesos a Menú]', error?.error ?? error?.message ?? error);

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
        return 'El menú o proceso solicitado no fue encontrado.';
      case 409:
        return 'Conflicto al actualizar la asignación de procesos.';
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