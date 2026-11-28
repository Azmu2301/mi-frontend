import { ChangeDetectorRef, Component, ElementRef, HostListener,
  OnDestroy, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { renderAsync } from 'docx-preview';
import * as pdfjsLib from 'pdfjs-dist';
import { BusquedaService } from '../../../core/services/busqueda.service';
import { PageResponse } from '../../../core/models/page-response.model';
import { BusquedaEjemplar, CatalogoItem } from '../../../core/models/busqueda.model';

pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

@Component({
  selector: 'app-busqueda-ejemplares',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './busqueda-ejemplares.html',
  styleUrls: ['./busqueda-ejemplares.css']
})
export class BusquedaEjemplaresComponent implements OnInit, OnDestroy {

  @ViewChild('docxContainer') docxContainer?: ElementRef<HTMLDivElement>;
  @ViewChild('pdfContainer') pdfContainer?: ElementRef<HTMLDivElement>;

  filtroTitulo: string = '';
  filtroAutor: string = '';
  filtroCoda: number | null = null;
  filtroCode: number | null = null;
  filtroCodtipo: number | null = null;

  listaAreas: CatalogoItem[] = [];
  listaEditoriales: CatalogoItem[] = [];
  listaTipos: CatalogoItem[] = [];

  resultadosPaginados: BusquedaEjemplar[] = [];
  totalElementos: number = 0;
  cargando: boolean = false;

  paginaActual: number = 1;
  readonly itemsPorPagina: number = 10;
  totalPaginas: number = 1;
  paginasArray: number[] = [1];

  ejemplarSeleccionado: BusquedaEjemplar | null = null;
  tipoVisor: 'pdf' | 'docx' | 'doc' | null = null;
  cargandoVisor: boolean = false;
  errorVisor: string = '';

  zoomPdf: number = 1.2;
  totalPaginasPdf: number = 0;
  private pdfDocActual: pdfjsLib.PDFDocumentProxy | null = null;
  private renderId: number = 0;

  toastMensaje: string = '';
  toastTipo: 'success' | 'error' = 'success';
  mostrarToastFlag: boolean = false;
  private toastTimeout: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private readonly busquedaService: BusquedaService,
    private readonly cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.cargarCombos();
    this.ejecutarBusqueda();
  }

  ngOnDestroy(): void {
    this.limpiarTemporizadorToast();
    this.liberarPdfActual();
  }

  @HostListener('window:keydown', ['$event'])
  bloquearAtajosDescarga(event: KeyboardEvent): void {
    if (!this.ejemplarSeleccionado) return;

    const tecla = event.key.toLowerCase();
    if ((event.ctrlKey || event.metaKey) && (tecla === 's' || tecla === 'p')) {
      event.preventDefault();
    }
  }

  get porcentajeZoom(): number {
    return Math.round(this.zoomPdf * 100);
  }

  cargarCombos(): void {
    this.busquedaService.listarAreas().subscribe({
      next: (data: any[]) => {
        this.listaAreas = (data || [])
          .filter((a) => a.estado === 1 || a.estado === undefined)
          .map((a) => ({ id: a.coda, nombre: a.nombre }));
      },
      error: (err: any) => {
        this.mostrarToast(this.obtenerMensajeError(err, 'No se pudieron cargar las áreas.'), 'error');
      }
    });

    this.busquedaService.listarEditoriales().subscribe({
      next: (data: any[]) => {
        this.listaEditoriales = (data || [])
          .filter((e) => e.estado === 1 || e.estado === undefined)
          .map((e) => ({ id: e.code, nombre: e.nombre }));
      },
      error: (err: any) => {
        this.mostrarToast(this.obtenerMensajeError(err, 'No se pudieron cargar las editoriales.'), 'error');
      }
    });

    this.busquedaService.listarTipos().subscribe({
      next: (data: any[]) => {
        this.listaTipos = (data || [])
          .filter((t) => t.estado === 1 || t.estado === undefined)
          .map((t) => ({ id: t.codtipo, nombre: t.nombre }));
      },
      error: (err: any) => {
        this.mostrarToast(this.obtenerMensajeError(err, 'No se pudieron cargar los tipos de material.'), 'error');
      }
    });
  }

  ejecutarBusqueda(): void {
    this.paginaActual = 1;
    this.cargarResultados();
  }

  cargarResultados(): void {
    const pageBackend = Math.max(0, this.paginaActual - 1);
    this.cargando = true;

    this.busquedaService.buscarEjemplaresPaginado(pageBackend, this.itemsPorPagina, {
      titulo: this.filtroTitulo,
      autor: this.filtroAutor,
      coda: this.filtroCoda,
      code: this.filtroCode,
      codtipo: this.filtroCodtipo
    }).subscribe({
      next: (respuesta: PageResponse<BusquedaEjemplar>) => {
        const contenido = respuesta?.content || [];
        const totalPaginasBackend = respuesta?.page?.totalPages ?? (respuesta as any)?.totalPages ?? 0;
        const totalElementosBackend =
          respuesta?.page?.totalElements ?? (respuesta as any)?.totalElements ?? contenido.length;

        if (contenido.length === 0 && this.paginaActual > 1 && totalPaginasBackend > 0) {
          this.paginaActual = Math.min(this.paginaActual - 1, totalPaginasBackend);
          this.cargarResultados();
          return;
        }

        this.resultadosPaginados = contenido;
        this.totalElementos = totalElementosBackend;
        this.totalPaginas = totalPaginasBackend > 0 ? totalPaginasBackend : 1;
        this.paginasArray = Array.from({ length: this.totalPaginas }, (_, i) => i + 1);
        this.cargando = false;
      },
      error: (err: any) => {
        this.cargando = false;
        this.mostrarToast(
          this.obtenerMensajeError(err, 'Error al realizar la búsqueda de ejemplares.'),
          'error'
        );
      }
    });
  }

  limpiarFiltros(): void {
    this.filtroTitulo = '';
    this.filtroAutor = '';
    this.filtroCoda = null;
    this.filtroCode = null;
    this.filtroCodtipo = null;
    this.ejecutarBusqueda();
  }

  cambiarPagina(pag: number): void {
    if (pag < 1 || pag > this.totalPaginas || pag === this.paginaActual) return;
    this.paginaActual = pag;
    this.cargarResultados();
  }

  esArchivoWord(docum?: string | null): boolean {
    if (!docum) return false;
    const nombre = docum.toLowerCase();
    return nombre.endsWith('.docx') || nombre.endsWith('.doc');
  }

  abrirVistaEjemplar(ejemplar: BusquedaEjemplar): void {
    if (!ejemplar.tieneDigital || !ejemplar.docum) {
      this.mostrarToast('Este ejemplar es únicamente físico y no posee archivo digital adjunto.', 'error');
      return;
    }

    this.liberarPdfActual();

    const nombreLower = ejemplar.docum.toLowerCase();
    this.ejemplarSeleccionado = ejemplar;
    this.errorVisor = '';
    this.cargandoVisor = false;
    this.zoomPdf = 1.2;
    this.totalPaginasPdf = 0;

    if (nombreLower.endsWith('.pdf')) {
      this.tipoVisor = 'pdf';
      this.cargarVisorPdf(ejemplar.docum);
      return;
    }

    if (nombreLower.endsWith('.docx')) {
      this.tipoVisor = 'docx';
      this.cargarVisorDocx(ejemplar.docum);
      return;
    }

    this.tipoVisor = 'doc';
  }

  private cargarVisorPdf(nombreArchivo: string): void {
    const idCarga = ++this.renderId;
    this.cargandoVisor = true;
    this.errorVisor = '';
    this.cdr.detectChanges();

    this.busquedaService.obtenerDocumentoBlob(nombreArchivo).subscribe({
      next: async (blob: Blob) => {
        if (idCarga !== this.renderId) return;

        try {
          if (!blob || blob.size === 0) {
            throw new Error('El archivo PDF recibido está vacío.');
          }

          const buffer = await blob.arrayBuffer();
          if (idCarga !== this.renderId) return;

          const tareaCarga = pdfjsLib.getDocument({ data: new Uint8Array(buffer) });
          this.pdfDocActual = await tareaCarga.promise;

          if (idCarga !== this.renderId) {
            this.liberarPdfActual();
            return;
          }

          this.totalPaginasPdf = this.pdfDocActual.numPages;
          this.cdr.detectChanges();
          await this.renderizarPaginasPdf();
        } catch (error) {
          console.error('[Visor PDF]', error);
          this.cargandoVisor = false;
          this.errorVisor = 'No se pudo cargar la vista previa del documento PDF.';
          this.cdr.detectChanges();
        }
      },
      error: (err: any) => {
        if (idCarga !== this.renderId) return;
        this.cargandoVisor = false;
        this.errorVisor = this.obtenerMensajeError(
          err,
          'No se pudo cargar el documento PDF desde el servidor.'
        );
        this.cdr.detectChanges();
      }
    });
  }

  private async renderizarPaginasPdf(): Promise<void> {
    if (!this.pdfDocActual) return;

    const idRender = ++this.renderId;
    this.cdr.detectChanges();

    const contenedor = this.pdfContainer?.nativeElement;
    if (!contenedor) {
      this.cargandoVisor = false;
      this.cdr.detectChanges();
      return;
    }

    contenedor.innerHTML = '';
    const escalaDispositivo = window.devicePixelRatio || 1;

    for (let numPagina = 1; numPagina <= this.pdfDocActual.numPages; numPagina++) {
      if (idRender !== this.renderId || !this.pdfDocActual) return;

      const pagina = await this.pdfDocActual.getPage(numPagina);
      if (idRender !== this.renderId) return;

      const viewport = pagina.getViewport({ scale: this.zoomPdf });
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d');
      if (!context) continue;

      canvas.width = Math.floor(viewport.width * escalaDispositivo);
      canvas.height = Math.floor(viewport.height * escalaDispositivo);
      canvas.style.width = `${Math.floor(viewport.width)}px`;
      canvas.style.height = `${Math.floor(viewport.height)}px`;
      canvas.className = 'pdf-page-canvas';

      const transform =
        escalaDispositivo !== 1 ? [escalaDispositivo, 0, 0, escalaDispositivo, 0, 0] : undefined;

      contenedor.appendChild(canvas);

      await pagina.render({
        canvasContext: context,
        viewport,
        transform,
        canvas
      } as any).promise;

      // Oculta el spinner apenas termine de dibujarse la primera página
      if (numPagina === 1 && this.cargandoVisor) {
        this.cargandoVisor = false;
        this.cdr.detectChanges();
      }
    }

    this.cargandoVisor = false;
    this.cdr.detectChanges();
  }

  cambiarZoomPdf(delta: number): void {
    if (!this.pdfDocActual) return;
    const nuevoZoom = Number((this.zoomPdf + delta).toFixed(2));
    if (nuevoZoom < 0.6 || nuevoZoom > 2.4) return;
    this.zoomPdf = nuevoZoom;
    this.renderizarPaginasPdf();
  }

  restablecerZoomPdf(): void {
    if (!this.pdfDocActual || this.zoomPdf === 1.2) return;
    this.zoomPdf = 1.2;
    this.renderizarPaginasPdf();
  }

  private cargarVisorDocx(nombreArchivo: string): void {
    const idCarga = ++this.renderId;
    this.cargandoVisor = true;
    this.errorVisor = '';
    this.cdr.detectChanges();

    this.busquedaService.obtenerDocumentoBlob(nombreArchivo).subscribe({
      next: async (blob: Blob) => {
        if (idCarga !== this.renderId) return;

        try {
          if (!blob || blob.size === 0) {
            throw new Error('El archivo recibido está vacío.');
          }

          this.cdr.detectChanges();
          const contenedor = this.docxContainer?.nativeElement;
          if (!contenedor) {
            throw new Error('No se encontró el contenedor del visor Word.');
          }

          const buffer = await blob.arrayBuffer();
          if (idCarga !== this.renderId) return;

          contenedor.innerHTML = '';
          await renderAsync(buffer, contenedor, contenedor, {
            className: 'docx',
            inWrapper: true,
            ignoreWidth: false,
            ignoreHeight: false,
            breakPages: true,
            useBase64URL: true
          });

          this.cargandoVisor = false;
          this.cdr.detectChanges();
        } catch (error) {
          console.error('[Visor DOCX]', error);
          this.cargandoVisor = false;
          this.errorVisor = 'No se pudo previsualizar el documento Word.';
          this.cdr.detectChanges();
        }
      },
      error: (err: any) => {
        if (idCarga !== this.renderId) return;
        this.cargandoVisor = false;
        this.errorVisor = this.obtenerMensajeError(
          err,
          'No se pudo cargar el documento Word desde el servidor.'
        );
        this.cdr.detectChanges();
      }
    });
  }

  volverABusqueda(): void {
    this.liberarPdfActual();
    this.ejemplarSeleccionado = null;
    this.tipoVisor = null;
    this.cargandoVisor = false;
    this.errorVisor = '';
    this.totalPaginasPdf = 0;
  }

  private liberarPdfActual(): void {
    this.renderId++;
    const doc = this.pdfDocActual;
    this.pdfDocActual = null;

    if (!doc) return;

    Promise.resolve()
      .then(() => (doc as any).destroy?.())
      .catch(() => {});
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
    console.error('[Búsqueda de Ejemplares]', error?.error ?? error?.message ?? error);

    if (error?.status === 0) {
      return 'No se pudo conectar con el servidor. Verifica tu conexión o que el backend esté activo.';
    }

    const mensajeBackend = this.extraerMensajeBackend(error);
    if (mensajeBackend) {
      return mensajeBackend;
    }

    switch (error?.status) {
      case 401:
        return 'No fue posible validar el acceso. Intenta recargar la página.';
      case 403:
        return 'No tienes permisos para consultar este recurso.';
      case 404:
        return 'El recurso o documento solicitado no fue encontrado.';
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