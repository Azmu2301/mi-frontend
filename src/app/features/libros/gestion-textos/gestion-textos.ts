import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { TextoService } from '../../../core/services/texto.service';
import { AreaService } from '../../../core/services/area.service';
import { EditorialService } from '../../../core/services/editorial.service';
import { TipoService } from '../../../core/services/tipo.service';
import { AutorService } from '../../../core/services/autor.service';

import { PageResponse } from '../../../core/models/page-response.model';
import { TextoResponse, TextoRequest } from '../../../core/models/texto.model';
import { Area } from '../../../core/models/area.model';
import { Editorial } from '../../../core/models/editorial.model';
import { Tipo } from '../../../core/models/tipo.model';
import { Autor } from '../../../core/models/autor.model';

type EstadoFiltro = 'Activos' | 'Bajas' | 'Todos';
type TipoMensaje = 'success' | 'error';

@Component({
  selector: 'app-gestion-textos',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './gestion-textos.html',
  styleUrl: './gestion-textos.css',
})
export class GestionTextosComponent implements OnInit, OnDestroy {
  textosPaginados: TextoResponse[] = [];

  areasCombo: Area[] = [];
  editorialesCombo: Editorial[] = [];
  tiposCombo: Tipo[] = [];
  autoresCombo: Autor[] = [];

  filtroTexto = '';
  filtroArea = -1;
  filtroEditorial = -1;
  filtroTipo = -1;
  filtroEstado: EstadoFiltro = 'Activos';

  paginaActual = 1;
  readonly itemsPorPagina = 15;
  totalPaginas = 1;
  paginasArray: number[] = [1];

  mostrarModal = false;
  mostrarConfirmacionGuardar = false;
  modoEdicion = false;
  guardando = false;
  mensajeValidacion = '';

  mostrarModalDetalle = false;
  textoDetalle: TextoResponse | null = null;

  textoActual: Partial<TextoRequest> = {};
  autoresSeleccionados: Autor[] = [];
  autorASeleccionar: number = -1;

  archivoDocumento: File | null = null;
  requiereDocumento = false;
  textoPendienteDocumCodt: number | null = null;

  mostrarConfirmacionEstado = false;
  textoSeleccionadoEstado: TextoResponse | null = null;
  estadoNuevo: 0 | 1 = 0;

  mensajeToast = '';
  tipoMensajeToast: TipoMensaje = 'success';
  private toastTimeout: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private readonly textoService: TextoService,
    private readonly areaService: AreaService,
    private readonly editorialService: EditorialService,
    private readonly tipoService: TipoService,
    private readonly autorService: AutorService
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
    this.autorService.listarAutores().subscribe({
      next: (data) => (this.autoresCombo = (data || []).filter((a) => a.estado === 1)),
      error: (err) => this.mostrarToast(this.obtenerMensajeError(err, 'No se pudieron cargar los autores.'), 'error'),
    });
  }

  private obtenerParametroEstado(): number | null {
    if (this.filtroEstado === 'Activos') return 1;
    if (this.filtroEstado === 'Bajas') return 0;
    return null;
  }

  private obtenerParametroId(valor: number | string): number | null {
    const id = Number(valor);
    return !Number.isNaN(id) && id > 0 ? id : null;
  }

  cargarTextos(): void {
    const pageBackend = Math.max(0, this.paginaActual - 1);

    this.textoService.listarTextosPaginado(
      pageBackend,
      this.itemsPorPagina,
      this.filtroTexto,
      this.obtenerParametroId(this.filtroArea),
      this.obtenerParametroId(this.filtroEditorial),
      this.obtenerParametroId(this.filtroTipo),
      this.obtenerParametroEstado()
    ).subscribe({
      next: (respuesta: PageResponse<TextoResponse>) => {
        const contenido = respuesta?.content || [];
        const totalPaginasBackend = respuesta?.page?.totalPages ?? (respuesta as any)?.totalPages ?? 0;

        if (contenido.length === 0 && this.paginaActual > 1 && totalPaginasBackend > 0) {
          this.paginaActual = Math.min(this.paginaActual - 1, totalPaginasBackend);
          this.cargarTextos();
          return;
        }

        this.textosPaginados = contenido;
        this.totalPaginas = totalPaginasBackend > 0 ? totalPaginasBackend : 1;
        this.paginasArray = Array.from({ length: this.totalPaginas }, (_, i) => i + 1);
      },
      error: (error: any) => {
        this.mostrarToast(this.obtenerMensajeError(error, 'Error al cargar la lista de textos.'), 'error');
      },
    });
  }

  aplicarFiltros(): void {
    this.paginaActual = 1;
    this.cargarTextos();
  }

  cambiarPagina(pagina: number): void {
    if (pagina < 1 || pagina > this.totalPaginas || pagina === this.paginaActual) return;
    this.paginaActual = pagina;
    this.cargarTextos();
  }

  abrirModalNuevo(): void {
    this.modoEdicion = false;
    this.mostrarConfirmacionGuardar = false;
    this.mensajeValidacion = '';
    this.textoPendienteDocumCodt = null;
    this.textoActual = {
      coda: -1,
      code: -1,
      codtipo: -1,
      titulo: '',
      resumen: '',
      isbn: '',
      fechapub: '',
      docum: ''
    };
    this.autoresSeleccionados = [];
    this.autorASeleccionar = -1;
    this.archivoDocumento = null;
    this.requiereDocumento = false;
    this.mostrarModal = true;
  }

  abrirModalModificar(texto: TextoResponse): void {
    this.modoEdicion = true;
    this.mostrarConfirmacionGuardar = false;
    this.mensajeValidacion = '';
    this.textoPendienteDocumCodt = null;

    this.textoActual = {
      codt: texto.codt,
      titulo: texto.titulo,
      resumen: texto.resumen,
      isbn: texto.isbn,
      edicion: texto.edicion,
      fechapub: texto.fechapub,
      coda: texto.area?.coda ?? -1,
      code: texto.editorial?.code ?? -1,
      codtipo: texto.tipo ? texto.tipo.codtipo : -1,
      docum: texto.docum
    };

    this.autoresSeleccionados = texto.autores ? [...texto.autores] : [];
    this.autorASeleccionar = -1;
    this.archivoDocumento = null;
    this.evaluarRequisitoDocumento();

    this.mostrarModal = true;
  }

  cerrarModal(): void {
    if (this.guardando) return;
    this.mostrarConfirmacionGuardar = false;
    this.mostrarModal = false;
    this.mensajeValidacion = '';
    this.archivoDocumento = null;
    this.textoPendienteDocumCodt = null;
  }

  onTipoCambiado(): void {
    this.limpiarMensajeValidacion();
    this.evaluarRequisitoDocumento();
    if (!this.requiereDocumento) {
      this.archivoDocumento = null;
    }
  }

  private evaluarRequisitoDocumento(): void {
    const tipoElegido = this.tiposCombo.find((t) => t.codtipo === Number(this.textoActual.codtipo));
    this.requiereDocumento = tipoElegido ? tipoElegido.sw === 1 : false;
  }

  onFileSelected(event: Event): void {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0] ?? null;

    this.limpiarMensajeValidacion();
    if (!file) return;

    const nombreLower = file.name.toLowerCase();
    const esExtensionValida =
      nombreLower.endsWith('.pdf') ||
      nombreLower.endsWith('.doc') ||
      nombreLower.endsWith('.docx');

    const tiposMimeValidos = new Set([
      '',
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/octet-stream',
    ]);
    const esMimeValido = tiposMimeValidos.has((file.type || '').toLowerCase());

    if (!esExtensionValida || !esMimeValido) {
      this.archivoDocumento = null;
      input.value = '';
      this.mensajeValidacion = 'El documento digital debe ser un archivo PDF o Word (.pdf, .docx, .doc).';
      return;
    }

    this.archivoDocumento = file;
    this.textoActual.docum = file.name;
  }

  agregarAutorALista(): void {
    const idAutor = Number(this.autorASeleccionar);
    if (Number.isNaN(idAutor) || idAutor <= 0) return;

    const yaExiste = this.autoresSeleccionados.some((a) => a.coda === idAutor);
    if (yaExiste) {
      this.mensajeValidacion = 'Este autor ya está agregado en la lista.';
      return;
    }

    const autorElegido = this.autoresCombo.find((a) => a.coda === idAutor);
    if (autorElegido) {
      this.autoresSeleccionados.push(autorElegido);
      this.limpiarMensajeValidacion();
    }
    this.autorASeleccionar = -1;
  }

  quitarAutorDeLista(coda: number): void {
    this.autoresSeleccionados = this.autoresSeleccionados.filter((a) => a.coda !== coda);
    this.limpiarMensajeValidacion();
  }

  limpiarMensajeValidacion(): void {
    this.mensajeValidacion = '';
  }

  solicitarConfirmacionGuardar(): void {
    if (this.guardando) return;

    if (this.textoPendienteDocumCodt !== null) {
      this.subirDocumentoTexto();
      return;
    }

    const titulo = (this.textoActual.titulo || '').trim();
    if (!titulo) {
      this.mensajeValidacion = 'El título del texto es obligatorio.';
      return;
    }
    if (titulo.length > 150) {
      this.mensajeValidacion = 'El título del texto no puede superar los 150 caracteres.';
      return;
    }

    const resumen = (this.textoActual.resumen || '').trim();
    if (resumen.length > 1000) {
      this.mensajeValidacion = 'El resumen no puede superar los 1000 caracteres.';
      return;
    }

    const isbn = (this.textoActual.isbn || '').trim();
    if (isbn.length > 20) {
      this.mensajeValidacion = 'El código ISBN no puede superar los 20 caracteres.';
      return;
    }

    if (this.textoActual.edicion !== undefined && this.textoActual.edicion !== null && String(this.textoActual.edicion) !== '') {
      const edicion = Number(this.textoActual.edicion);
      if (Number.isNaN(edicion) || edicion <= 0) {
        this.mensajeValidacion = 'El número de edición debe ser mayor a cero.';
        return;
      }
    }

    const coda = Number(this.textoActual.coda);
    const code = Number(this.textoActual.code);
    const codtipo = Number(this.textoActual.codtipo);
    if (coda <= 0 || code <= 0 || codtipo <= 0) {
      this.mensajeValidacion = 'Debe seleccionar un Área, una Editorial y un Tipo de Material.';
      return;
    }

    if (this.autoresSeleccionados.length === 0) {
      this.mensajeValidacion = 'Debe agregar al menos un autor a la lista.';
      return;
    }

    if (this.requiereDocumento && !this.archivoDocumento && !this.textoActual.docum?.trim()) {
      this.mensajeValidacion = 'Debe seleccionar un archivo PDF o Word (.pdf, .docx, .doc) para este tipo de material.';
      return;
    }

    this.textoActual.titulo = titulo;
    this.mensajeValidacion = '';
    this.mostrarConfirmacionGuardar = true;
  }

  cancelarConfirmacionGuardar(): void {
    if (this.guardando) return;
    this.mostrarConfirmacionGuardar = false;
  }

  confirmarGuardarCambios(): void {
    if (this.guardando) return;

    const edicionValor =
      this.textoActual.edicion !== undefined &&
      this.textoActual.edicion !== null &&
      String(this.textoActual.edicion) !== ''
        ? Number(this.textoActual.edicion)
        : undefined;

    const requestDTO: TextoRequest = {
      codt: this.textoActual.codt,
      titulo: (this.textoActual.titulo || '').trim(),
      resumen: (this.textoActual.resumen || '').trim(),
      isbn: (this.textoActual.isbn || '').trim(),
      edicion: edicionValor,
      fechapub: this.textoActual.fechapub || undefined,
      coda: Number(this.textoActual.coda),
      code: Number(this.textoActual.code),
      codtipo: Number(this.textoActual.codtipo),
      docum: this.requiereDocumento ? (this.textoActual.docum || undefined) : undefined,
      autoresIds: this.autoresSeleccionados.map((a) => a.coda!)
    };

    const operacion = this.modoEdicion
      ? this.textoActual.codt === undefined
        ? null
        : this.textoService.modificarTexto(this.textoActual.codt, requestDTO)
      : this.textoService.guardarTexto(requestDTO);

    if (!operacion) {
      this.mostrarConfirmacionGuardar = false;
      this.mensajeValidacion = 'No se pudo identificar el texto que se desea modificar.';
      return;
    }

    this.guardando = true;
    operacion.subscribe({
      next: (resp) => {
        this.mostrarConfirmacionGuardar = false;
        const idTexto = this.modoEdicion ? this.textoActual.codt! : resp.data?.codt;

        if (this.requiereDocumento && this.archivoDocumento) {
          if (!idTexto) {
            this.guardando = false;
            this.mostrarToast(
              'El texto se guardó, pero el servidor no devolvió su código para subir el documento digital.',
              'error'
            );
            this.cerrarModal();
            this.cargarTextos();
            return;
          }

          this.textoPendienteDocumCodt = idTexto;
          this.cargarTextos();
          this.subirDocumentoTexto();
          return;
        }

        this.finalizarGuardado(resp.message);
      },
      error: (error: any) => {
        this.guardando = false;
        this.mostrarConfirmacionGuardar = false;
        this.mensajeValidacion = this.obtenerMensajeError(
          error,
          this.modoEdicion ? 'No se pudo modificar el texto.' : 'No se pudo guardar el texto.'
        );
      }
    });
  }

  private subirDocumentoTexto(): void {
    const codt = this.textoPendienteDocumCodt;
    const archivo = this.archivoDocumento;
    if (codt === null || !archivo) {
      this.guardando = false;
      this.mensajeValidacion = 'Selecciona un archivo PDF o Word para volver a intentar la subida.';
      return;
    }

    this.guardando = true;
    this.textoService.subirDocumento(archivo, codt).subscribe({
      next: (resp) => {
        this.finalizarGuardado(resp.message);
      },
      error: (err: any) => {
        this.guardando = false;
        const detalle = this.obtenerMensajeError(err, 'No se pudo subir el documento digital.');
        const accion = this.modoEdicion ? 'modificado' : 'registrado';
        this.mensajeValidacion =
          `El texto ya fue ${accion}, pero no se pudo guardar el documento digital: ${detalle} ` +
          'Presiona «Reintentar archivo» para intentarlo de nuevo sin repetir el guardado del texto.';
        this.cargarTextos();
      }
    });
  }

  private finalizarGuardado(mensaje: string): void {
    this.guardando = false;
    this.mostrarConfirmacionGuardar = false;
    this.mostrarModal = false;
    this.archivoDocumento = null;
    this.textoPendienteDocumCodt = null;
    this.mensajeValidacion = '';
    this.mostrarToast(mensaje);
    this.cargarTextos();
  }

  confirmarCambioEstado(texto: TextoResponse, estado: 0 | 1): void {
    this.textoSeleccionadoEstado = texto;
    this.estadoNuevo = estado;
    this.mostrarConfirmacionEstado = true;
  }

  cancelarCambioEstado(): void {
    if (this.guardando) return;
    this.mostrarConfirmacionEstado = false;
    this.textoSeleccionadoEstado = null;
  }

  ejecutarCambioEstado(): void {
    const texto = this.textoSeleccionadoEstado;
    if (!texto || !texto.codt || this.guardando) return;

    this.guardando = true;
    this.textoService.cambiarEstado(texto.codt, this.estadoNuevo).subscribe({
      next: (resp) => {
        this.guardando = false;
        this.mostrarConfirmacionEstado = false;
        this.textoSeleccionadoEstado = null;
        this.mostrarToast(resp.message);
        this.cargarTextos();
      },
      error: (err: any) => {
        this.guardando = false;
        this.mostrarConfirmacionEstado = false;
        this.textoSeleccionadoEstado = null;
        this.mostrarToast(this.obtenerMensajeError(err, 'No se pudo cambiar el estado del texto.'), 'error');
      }
    });
  }

  abrirModalDetalle(texto: TextoResponse): void {
    this.textoDetalle = texto;
    this.mostrarModalDetalle = true;
  }

  cerrarModalDetalle(): void {
    this.mostrarModalDetalle = false;
    this.textoDetalle = null;
  }

  imprimirDetalle(): void {
    const texto = this.textoDetalle;
    if (!texto) return;

    const ventanaImpresion = window.open('', '', 'height=600,width=800');
    if (!ventanaImpresion) {
      this.mostrarToast(
        'El navegador bloqueó la ventana de impresión. Permite las ventanas emergentes e inténtalo de nuevo.',
        'error'
      );
      return;
    }

    const escapar = (valor: unknown): string =>
      String(valor ?? '').replace(/[&<>"']/g, (caracter) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      })[caracter] ?? caracter);

    const autoresTexto = texto.autores?.length
      ? texto.autores
          .map((a) => [a.nombre, a.ap, a.am].filter(Boolean).join(' ').trim())
          .join(', ')
      : 'Sin autores registrados';

    const filaDocumento = texto.docum
      ? `<dt>Documento digital</dt><dd>${escapar(texto.docum)}</dd>`
      : '';

    ventanaImpresion.document.write(`
      <!doctype html>
      <html lang="es">
        <head>
          <meta charset="utf-8">
          <title>Ficha técnica - ${escapar(texto.titulo)}</title>
          <style>
            @page { size: A4; margin: 18mm; }
            * { box-sizing: border-box; }
            body { margin: 0; color: #24364d; font-family: Arial, sans-serif; font-size: 11pt; }
            article { border: 1px solid #cbd5e1; padding: 24px; }
            h1 { margin: 0 0 20px; padding-bottom: 12px; border-bottom: 2px solid #16376e; font-size: 20pt; }
            dl { display: grid; grid-template-columns: 170px 1fr; margin: 0; }
            dt, dd { margin: 0; padding: 10px 8px; border-bottom: 1px solid #e5eaf0; overflow-wrap: anywhere; }
            dt { color: #52647b; font-weight: bold; }
            dd.resumen { white-space: pre-wrap; }
          </style>
        </head>
        <body>
          <article>
            <h1>Ficha técnica del texto</h1>
            <dl>
              <dt>Título</dt><dd>${escapar(texto.titulo || 'No registrado')}</dd>
              <dt>Área</dt><dd>${escapar(texto.area?.nombre || 'No registrada')}</dd>
              <dt>Editorial</dt><dd>${escapar(texto.editorial?.nombre || 'No registrada')}</dd>
              <dt>Tipo de material</dt><dd>${escapar(texto.tipo?.nombre || 'No registrado')}</dd>
              <dt>ISBN</dt><dd>${escapar(texto.isbn || 'No registrado')}</dd>
              <dt>Edición</dt><dd>${escapar(texto.edicion || 'No registrada')}</dd>
              <dt>Fecha publicación</dt><dd>${escapar(texto.fechapub || 'No registrada')}</dd>
              <dt>Estado</dt><dd>${texto.estado === 1 ? 'Activo' : texto.estado === 0 ? 'Dado de baja' : 'No especificado'}</dd>
              <dt>Autores</dt><dd>${escapar(autoresTexto)}</dd>
              <dt>Resumen</dt><dd class="resumen">${escapar(texto.resumen?.trim() || 'Sin resumen disponible.')}</dd>
              ${filaDocumento}
            </dl>
          </article>
          <script>
            window.onload = () => {
              window.print();
              window.close();
            };
          </script>
        </body>
      </html>
    `);
    ventanaImpresion.document.close();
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
    console.error('[Gestión de Textos]', error?.error ?? error?.message ?? error);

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
        return 'El texto o alguno de los registros relacionados no fue encontrado.';
      case 409:
        return 'Conflicto: ya existe un texto con ese título o ya se encuentra en ese estado.';
      case 413:
        return 'El archivo supera el tamaño máximo permitido por el servidor.';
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