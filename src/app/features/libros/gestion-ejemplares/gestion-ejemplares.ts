import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { EjemplarService } from '../../../core/services/ejemplar.service';
import { TextoService } from '../../../core/services/texto.service';
import { AreaService } from '../../../core/services/area.service';
import { EditorialService } from '../../../core/services/editorial.service';
import { TipoService } from '../../../core/services/tipo.service';
import { PageResponse } from '../../../core/models/page-response.model';
import { EjemplarResponse, EjemplarRequest } from '../../../core/models/ejemplar.model';
import { TextoResponse } from '../../../core/models/texto.model';
import { Area } from '../../../core/models/area.model';
import { Editorial } from '../../../core/models/editorial.model';
import { Tipo } from '../../../core/models/tipo.model';

type EstadoFiltro = 'Activos' | 'Bajas' | 'Todos';
type EstadoFiltroEjemplar = Exclude<EstadoFiltro, 'Todos'>;
type TipoMensaje = 'success' | 'error';

@Component({
  selector: 'app-gestion-ejemplares',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './gestion-ejemplares.html',
  styleUrl: './gestion-ejemplares.css'
})
export class GestionEjemplaresComponent implements OnInit, OnDestroy {
  textosPaginados: TextoResponse[] = [];
  textoSeleccionado: TextoResponse | null = null;

  filtroTextoStr = '';
  filtroArea = -1;
  filtroEditorial = -1;
  filtroTipo = -1;
  filtroEstadoTexto: EstadoFiltro = 'Activos';

  readonly itemsPorPaginaTextos = 15;
  paginaActualTextos = 1;
  totalPaginasTextos = 1;
  paginasArrayTextos: number[] = [1];

  ejemplaresPaginados: EjemplarResponse[] = [];
  filtroEstadoEjemplar: EstadoFiltroEjemplar = 'Activos';

  readonly itemsPorPaginaEjemplares = 10;
  paginaActualEjemplares = 1;
  totalPaginasEjemplares = 1;
  paginasArrayEjemplares: number[] = [1];

  areasCombo: Area[] = [];
  editorialesCombo: Editorial[] = [];
  tiposCombo: Tipo[] = [];

  mostrarModal = false;
  mostrarConfirmacionGuardar = false;
  modoEdicion = false;
  guardando = false;
  mensajeValidacion = '';
  ejemplarActual: Partial<EjemplarRequest> = {};

  mostrarConfirmacion = false;
  ejemplarEstadoSel: EjemplarResponse | null = null;
  estadoNuevo: 0 | 1 = 0;

  mensajeToast = '';
  tipoMensajeToast: TipoMensaje = 'success';
  private toastTimeout: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private readonly ejemplarService: EjemplarService,
    private readonly textoService: TextoService,
    private readonly areaService: AreaService,
    private readonly editorialService: EditorialService,
    private readonly tipoService: TipoService,
  ) {}

  ngOnInit(): void {
    this.cargarCatalogos();
    this.cargarTextos();
  }

  ngOnDestroy(): void {
    this.limpiarTemporizadorToast();
  }

  cargarCatalogos(): void {
    this.areaService.listarAreas().subscribe({
      next: (data) => (this.areasCombo = (data || []).filter((a) => a.estado === 1)),
      error: (err) => this.mostrarToast(this.obtenerMensajeError(err, 'No se pudieron cargar las áreas.'), 'error'),
    });
    this.editorialService.listarEditoriales().subscribe({
      next: (data) => (this.editorialesCombo = (data || []).filter((e) => e.estado === 1)),
      error: (err) => this.mostrarToast(this.obtenerMensajeError(err, 'No se pudieron cargar las editoriales.'), 'error'),
    });
    this.tipoService.listarTipos().subscribe({
      next: (data) => (this.tiposCombo = (data || []).filter((t) => t.estado === 1)),
      error: (err) => this.mostrarToast(this.obtenerMensajeError(err, 'No se pudieron cargar los tipos de material.'), 'error'),
    });
  }

  private obtenerParametroEstadoTexto(): number | null {
    if (this.filtroEstadoTexto === 'Activos') return 1;
    if (this.filtroEstadoTexto === 'Bajas') return 0;
    return null;
  }

  private obtenerParametroId(valor: number | string): number | null {
    const id = Number(valor);
    return !Number.isNaN(id) && id > 0 ? id : null;
  }

  cargarTextos(): void {
    const pageBackend = Math.max(0, this.paginaActualTextos - 1);

    this.textoService.listarTextosPaginado(
      pageBackend,
      this.itemsPorPaginaTextos,
      this.filtroTextoStr,
      this.obtenerParametroId(this.filtroArea),
      this.obtenerParametroId(this.filtroEditorial),
      this.obtenerParametroId(this.filtroTipo),
      this.obtenerParametroEstadoTexto()
    ).subscribe({
      next: (respuesta: PageResponse<TextoResponse>) => {
        const contenido = respuesta?.content || [];
        const totalPaginasBackend = respuesta?.page?.totalPages ?? (respuesta as any)?.totalPages ?? 0;

        if (contenido.length === 0 && this.paginaActualTextos > 1 && totalPaginasBackend > 0) {
          this.paginaActualTextos = Math.min(this.paginaActualTextos - 1, totalPaginasBackend);
          this.cargarTextos();
          return;
        }

        this.textosPaginados = contenido;
        this.totalPaginasTextos = totalPaginasBackend > 0 ? totalPaginasBackend : 1;
        this.paginasArrayTextos = Array.from({ length: this.totalPaginasTextos }, (_, i) => i + 1);
      },
      error: (err: any) => {
        this.mostrarToast(this.obtenerMensajeError(err, 'Error al cargar la lista de textos.'), 'error');
      }
    });
  }

  aplicarFiltroTextos(): void {
    this.paginaActualTextos = 1;
    this.cargarTextos();
  }

  cambiarPaginaTextos(pagina: number): void {
    if (pagina < 1 || pagina > this.totalPaginasTextos || pagina === this.paginaActualTextos) return;
    this.paginaActualTextos = pagina;
    this.cargarTextos();
  }

  seleccionarTexto(texto: TextoResponse): void {
    if (!texto.codt) return;
    this.textoSeleccionado = texto;
    this.paginaActualEjemplares = 1;
    this.cargarEjemplares();
  }

  private obtenerParametroEstadoEjemplar(): number {
    return this.filtroEstadoEjemplar === 'Activos' ? 1 : 0;
  }

  cargarEjemplares(): void {
    const codt = this.textoSeleccionado?.codt;
    if (!codt) {
      this.ejemplaresPaginados = [];
      this.paginaActualEjemplares = 1;
      this.totalPaginasEjemplares = 1;
      this.paginasArrayEjemplares = [1];
      return;
    }

    const pageBackend = Math.max(0, this.paginaActualEjemplares - 1);

    this.ejemplarService.listarPorTextoPaginado(
      codt,
      pageBackend,
      this.itemsPorPaginaEjemplares,
      this.obtenerParametroEstadoEjemplar()
    ).subscribe({
      next: (respuesta: PageResponse<EjemplarResponse>) => {
        if (this.textoSeleccionado?.codt !== codt) return;

        const contenido = respuesta?.content || [];
        const totalPaginasBackend = respuesta?.page?.totalPages ?? (respuesta as any)?.totalPages ?? 0;

        if (contenido.length === 0 && this.paginaActualEjemplares > 1 && totalPaginasBackend > 0) {
          this.paginaActualEjemplares = Math.min(this.paginaActualEjemplares - 1, totalPaginasBackend);
          this.cargarEjemplares();
          return;
        }

        this.ejemplaresPaginados = contenido;
        this.totalPaginasEjemplares = totalPaginasBackend > 0 ? totalPaginasBackend : 1;
        this.paginasArrayEjemplares = Array.from({ length: this.totalPaginasEjemplares }, (_, i) => i + 1);
      },
      error: (err: any) => {
        if (this.textoSeleccionado?.codt !== codt) return;
        this.mostrarToast(this.obtenerMensajeError(err, 'Error al cargar los ejemplares del texto.'), 'error');
      }
    });
  }

  aplicarFiltroEjemplares(): void {
    this.paginaActualEjemplares = 1;
    this.cargarEjemplares();
  }

  cambiarPaginaEjemplares(pagina: number): void {
    if (!this.textoSeleccionado?.codt || pagina < 1 || pagina > this.totalPaginasEjemplares || pagina === this.paginaActualEjemplares) {
      return;
    }
    this.paginaActualEjemplares = pagina;
    this.cargarEjemplares();
  }

  abrirModalNuevo(): void {
    if (!this.textoSeleccionado?.codt) {
      this.mostrarToast('Debe seleccionar un texto primero.', 'error');
      return;
    }
    this.modoEdicion = false;
    this.mostrarConfirmacionGuardar = false;
    this.mensajeValidacion = '';
    this.ejemplarActual = { codt: this.textoSeleccionado.codt, codinv: undefined };
    this.mostrarModal = true;
  }

  abrirModalModificar(ejemplar: EjemplarResponse): void {
    this.modoEdicion = true;
    this.mostrarConfirmacionGuardar = false;
    this.mensajeValidacion = '';
    this.ejemplarActual = {
      codt: ejemplar.codt ?? this.textoSeleccionado?.codt,
      codinv: ejemplar.codinv,
      codinvAnterior: ejemplar.codinv
    };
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

    const codinvRaw = this.ejemplarActual.codinv;
    if (codinvRaw === undefined || codinvRaw === null || String(codinvRaw).trim() === '') {
      this.mensajeValidacion = 'El número de inventario es obligatorio.';
      return;
    }

    const codinv = Number(codinvRaw);
    if (!Number.isInteger(codinv) || codinv <= 0) {
      this.mensajeValidacion = 'El número de inventario debe ser un número entero mayor a cero.';
      return;
    }

    this.ejemplarActual.codinv = codinv;
    this.mensajeValidacion = '';
    this.mostrarConfirmacionGuardar = true;
  }

  cancelarConfirmacionGuardar(): void {
    if (this.guardando) return;
    this.mostrarConfirmacionGuardar = false;
  }

  confirmarGuardarCambios(): void {
    if (this.guardando) return;

    const codt = this.ejemplarActual.codt ?? this.textoSeleccionado?.codt;
    const codinv = Number(this.ejemplarActual.codinv);
    if (!codt || !Number.isInteger(codinv) || codinv <= 0) {
      this.mostrarConfirmacionGuardar = false;
      this.mensajeValidacion = 'Los datos del ejemplar no son válidos.';
      return;
    }

    const requestDTO: EjemplarRequest = {
      codt,
      codinv,
      codinvAnterior: this.ejemplarActual.codinvAnterior
    };

    const operacion = this.modoEdicion
      ? this.ejemplarActual.codinvAnterior === undefined
        ? null
        : this.ejemplarService.modificarEjemplar(this.ejemplarActual.codinvAnterior, requestDTO)
      : this.ejemplarService.guardarEjemplar(requestDTO);

    if (!operacion) {
      this.mostrarConfirmacionGuardar = false;
      this.mensajeValidacion = 'No se pudo identificar el ejemplar que se desea modificar.';
      return;
    }

    this.guardando = true;
    operacion.subscribe({
      next: (resp) => {
        this.guardando = false;
        this.mostrarConfirmacionGuardar = false;
        this.mostrarModal = false;
        this.mostrarToast(resp.message);
        this.cargarEjemplares();
      },
      error: (err: any) => {
        this.guardando = false;
        this.mostrarConfirmacionGuardar = false;
        this.mensajeValidacion = this.obtenerMensajeError(
          err,
          this.modoEdicion ? 'No se pudo modificar el ejemplar.' : 'No se pudo registrar el ejemplar.'
        );
      }
    });
  }

  confirmarCambioEstado(ejemplar: EjemplarResponse, estado: 0 | 1): void {
    this.ejemplarEstadoSel = ejemplar;
    this.estadoNuevo = estado;
    this.mostrarConfirmacion = true;
  }

  cancelarCambioEstado(): void {
    if (this.guardando) return;
    this.mostrarConfirmacion = false;
    this.ejemplarEstadoSel = null;
  }

  ejecutarCambioEstado(): void {
    if (!this.ejemplarEstadoSel || this.guardando) return;
    this.guardando = true;

    this.ejemplarService.cambiarEstado(this.ejemplarEstadoSel.codinv, this.estadoNuevo).subscribe({
      next: (resp) => {
        this.guardando = false;
        this.mostrarConfirmacion = false;
        this.ejemplarEstadoSel = null;
        this.mostrarToast(resp.message);
        this.cargarEjemplares();
      },
      error: (err: any) => {
        this.guardando = false;
        this.mostrarConfirmacion = false;
        this.ejemplarEstadoSel = null;
        this.mostrarToast(this.obtenerMensajeError(err, 'No se pudo cambiar el estado del ejemplar.'), 'error');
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
    console.error('[Gestión de Ejemplares]', error?.error ?? error?.message ?? error);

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
        return 'El texto o ejemplar solicitado no fue encontrado.';
      case 409:
        return 'Conflicto: el número de inventario ya está en uso o el ejemplar no puede cambiar de estado.';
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