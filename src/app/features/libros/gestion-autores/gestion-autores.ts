import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AutorService } from '../../../core/services/autor.service';
import { PageResponse } from '../../../core/models/page-response.model';
import { Autor } from '../../../core/models/autor.model';

type EstadoFiltro = 'Activos' | 'Bajas' | 'Todos';
type TipoMensaje = 'success' | 'error';

@Component({
  selector: 'app-gestion-autores',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './gestion-autores.html',
  styleUrl: './gestion-autores.css',
})
export class GestionAutoresComponent implements OnInit, OnDestroy {
  private readonly regexSoloLetras = /^[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s]+$/;

  autoresPaginados: Autor[] = [];

  filtroTexto = '';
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
  autorActual: Autor = { nombre: '', ap: '', am: '', genero: 'M' };

  mostrarConfirmacionEstado = false;
  autorSeleccionadoEstado: Autor | null = null;
  estadoNuevo: 0 | 1 = 0;

  mostrarModalDetalles = false;
  autorDetalles: Autor | null = null;

  mensajeToast = '';
  tipoMensajeToast: TipoMensaje = 'success';
  private toastTimeout: ReturnType<typeof setTimeout> | null = null;

  constructor(private readonly autorService: AutorService) {}

  ngOnInit(): void {
    this.cargarAutores();
  }

  ngOnDestroy(): void {
    this.limpiarTemporizadorToast();
  }

  private obtenerParametroEstado(): number | null {
    if (this.filtroEstado === 'Activos') return 1;
    if (this.filtroEstado === 'Bajas') return 0;
    return null;
  }

  cargarAutores(): void {
    const pageBackend = Math.max(0, this.paginaActual - 1);

    this.autorService.listarAutoresPaginado(
      pageBackend,
      this.itemsPorPagina,
      this.filtroTexto,
      this.obtenerParametroEstado()
    ).subscribe({
      next: (respuesta: PageResponse<Autor>) => {
        const contenido = respuesta?.content || [];
        const totalPaginasBackend = respuesta?.page?.totalPages ?? (respuesta as any)?.totalPages ?? 0;

        if (contenido.length === 0 && this.paginaActual > 1 && totalPaginasBackend > 0) {
          this.paginaActual = Math.min(this.paginaActual - 1, totalPaginasBackend);
          this.cargarAutores();
          return;
        }

        this.autoresPaginados = contenido;
        this.totalPaginas = totalPaginasBackend > 0 ? totalPaginasBackend : 1;
        this.paginasArray = Array.from({ length: this.totalPaginas }, (_, index) => index + 1);
      },
      error: (error: any) => {
        this.mostrarToast(this.obtenerMensajeError(error, 'No se pudieron cargar los autores.'), 'error');
      },
    });
  }

  aplicarFiltros(): void {
    this.paginaActual = 1;
    this.cargarAutores();
  }

  cambiarPagina(pagina: number): void {
    if (pagina < 1 || pagina > this.totalPaginas || pagina === this.paginaActual) return;
    this.paginaActual = pagina;
    this.cargarAutores();
  }

  soloLetrasTeclado(event: KeyboardEvent): void {
    if (event.ctrlKey || event.metaKey || event.altKey || event.key.length !== 1) return;
    if (!/^[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s]$/.test(event.key)) {
      event.preventDefault();
    }
  }

  actualizarTextoSoloLetras(event: Event, campo: 'nombre' | 'ap' | 'am'): void {
    const input = event.currentTarget as HTMLInputElement;
    const limpio = input.value.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s]/g, '');
    if (input.value !== limpio) {
      input.value = limpio;
    }
    this.autorActual[campo] = limpio;
    this.limpiarMensajeValidacion();
  }

  abrirModalNuevo(): void {
    this.modoEdicion = false;
    this.mostrarConfirmacionGuardar = false;
    this.mensajeValidacion = '';
    this.autorActual = { nombre: '', ap: '', am: '', genero: 'M' };
    this.mostrarModal = true;
  }

  abrirModalModificar(autor: Autor): void {
    this.modoEdicion = true;
    this.mostrarConfirmacionGuardar = false;
    this.mensajeValidacion = '';
    this.autorActual = {
      ...autor,
      nombre: autor.nombre ?? '',
      ap: autor.ap ?? '',
      am: autor.am ?? '',
      genero: autor.genero || 'M',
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

    const nombre = (this.autorActual.nombre || '').trim();
    const apellidoPaterno = (this.autorActual.ap || '').trim();
    const apellidoMaterno = (this.autorActual.am || '').trim();

    if (!nombre) {
      this.mensajeValidacion = 'El nombre del autor es obligatorio.';
      return;
    }
    if (nombre.length > 60) {
      this.mensajeValidacion = 'El nombre del autor no puede superar los 60 caracteres.';
      return;
    }
    if (!this.regexSoloLetras.test(nombre)) {
      this.mensajeValidacion = 'El nombre del autor solo puede contener letras y espacios.';
      return;
    }

    if (!apellidoPaterno && !apellidoMaterno) {
      this.mensajeValidacion = 'Debe ingresar al menos un apellido (paterno o materno).';
      return;
    }
    if (apellidoPaterno) {
      if (apellidoPaterno.length > 40) {
        this.mensajeValidacion = 'El apellido paterno no puede superar los 40 caracteres.';
        return;
      }
      if (!this.regexSoloLetras.test(apellidoPaterno)) {
        this.mensajeValidacion = 'El apellido paterno solo puede contener letras y espacios.';
        return;
      }
    }
    if (apellidoMaterno) {
      if (apellidoMaterno.length > 40) {
        this.mensajeValidacion = 'El apellido materno no puede superar los 40 caracteres.';
        return;
      }
      if (!this.regexSoloLetras.test(apellidoMaterno)) {
        this.mensajeValidacion = 'El apellido materno solo puede contener letras y espacios.';
        return;
      }
    }

    this.autorActual.nombre = nombre;
    this.autorActual.ap = apellidoPaterno;
    this.autorActual.am = apellidoMaterno;
    this.mensajeValidacion = '';
    this.mostrarConfirmacionGuardar = true;
  }

  cancelarConfirmacionGuardar(): void {
    if (this.guardando) return;
    this.mostrarConfirmacionGuardar = false;
  }

  confirmarGuardarCambios(): void {
    if (this.guardando) return;

    const autor: Autor = {
      ...this.autorActual,
      nombre: (this.autorActual.nombre || '').trim(),
      ap: (this.autorActual.ap || '').trim(),
      am: (this.autorActual.am || '').trim(),
    };

    const operacion = this.modoEdicion
      ? autor.coda === undefined
        ? null
        : this.autorService.modificarAutor(autor.coda, autor)
      : this.autorService.guardarAutor(autor);

    if (!operacion) {
      this.mostrarConfirmacionGuardar = false;
      this.mensajeValidacion = 'No se pudo identificar el autor que se desea modificar.';
      return;
    }

    this.guardando = true;
    operacion.subscribe({
      next: (resp) => {
        this.guardando = false;
        this.mostrarConfirmacionGuardar = false;
        this.mostrarModal = false;
        this.mostrarToast(resp.message);
        this.cargarAutores();
      },
      error: (error: any) => {
        this.guardando = false;
        this.mostrarConfirmacionGuardar = false;
        this.mensajeValidacion = this.obtenerMensajeError(
          error,
          this.modoEdicion ? 'No se pudo modificar el autor.' : 'No se pudo guardar el autor.'
        );
      },
    });
  }

  confirmarCambioEstado(autor: Autor, estado: 0 | 1): void {
    this.autorSeleccionadoEstado = autor;
    this.estadoNuevo = estado;
    this.mostrarConfirmacionEstado = true;
  }

  cancelarCambioEstado(): void {
    if (this.guardando) return;
    this.mostrarConfirmacionEstado = false;
    this.autorSeleccionadoEstado = null;
  }

  ejecutarCambioEstado(): void {
    const autor = this.autorSeleccionadoEstado;
    if (!autor || this.guardando) return;
    if (autor.coda === undefined) {
      this.cancelarCambioEstado();
      this.mostrarToast('No se pudo identificar el autor seleccionado.', 'error');
      return;
    }

    this.guardando = true;
    this.autorService.cambiarEstado(autor.coda, this.estadoNuevo).subscribe({
      next: (resp) => {
        this.guardando = false;
        this.mostrarConfirmacionEstado = false;
        this.autorSeleccionadoEstado = null;
        this.mostrarToast(resp.message);
        this.cargarAutores();
      },
      error: (error: any) => {
        this.guardando = false;
        this.mostrarConfirmacionEstado = false;
        this.autorSeleccionadoEstado = null;
        this.mostrarToast(this.obtenerMensajeError(error, 'No se pudo cambiar el estado del autor.'), 'error');
      },
    });
  }

  verAutor(autor: Autor): void {
    this.autorDetalles = { ...autor };
    this.mostrarModalDetalles = true;
  }

  cerrarModalDetalles(): void {
    this.mostrarModalDetalles = false;
    this.autorDetalles = null;
  }

  imprimirDetalles(): void {
    const autor = this.autorDetalles;
    if (!autor) return;

    const ventanaImpresion = window.open('', '', 'height=600,width=800');
    if (!ventanaImpresion) {
      this.mostrarToast('El navegador bloqueó la ventana de impresión. Permite las ventanas emergentes e inténtalo de nuevo.', 'error');
      return;
    }

    const nombreCompleto = [autor.ap, autor.am, autor.nombre].filter(Boolean).join(' ');
    const escapar = (texto: string): string =>
      texto.replace(/[&<>"']/g, (caracter) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      })[caracter] ?? caracter);

    ventanaImpresion.document.write(`
      <!doctype html>
      <html lang="es">
        <head>
          <meta charset="utf-8">
          <title>Ficha de autor - ${escapar(nombreCompleto)}</title>
          <style>
            @page { size: A4; margin: 18mm; }
            * { box-sizing: border-box; }
            body { margin: 0; color: #24364d; font-family: Arial, sans-serif; font-size: 11pt; }
            article { border: 1px solid #cbd5e1; padding: 24px; }
            h1 { margin: 0 0 20px; padding-bottom: 12px; border-bottom: 2px solid #16376e; font-size: 20pt; }
            dl { display: grid; grid-template-columns: 150px 1fr; margin: 0; }
            dt, dd { margin: 0; padding: 11px 8px; border-bottom: 1px solid #e5eaf0; }
            dt { color: #52647b; font-weight: bold; }
          </style>
        </head>
        <body>
          <article>
            <h1>Ficha de autor</h1>
            <dl>
              <dt>Apellidos y nombres</dt><dd>${escapar(nombreCompleto)}</dd>
              <dt>Género</dt><dd>${autor.genero === 'M' ? 'Masculino' : autor.genero === 'F' ? 'Femenino' : escapar(autor.genero || 'No especificado')}</dd>
              <dt>Estado</dt><dd>${autor.estado === 1 ? 'Activo' : autor.estado === 0 ? 'Dado de baja' : 'No especificado'}</dd>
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
    console.error('[Gestión de Autores]', error?.error ?? error?.message ?? error);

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
        return 'El autor solicitado no fue encontrado.';
      case 409:
        return 'Conflicto: ya existe un autor con esos nombres y apellidos o ya se encuentra en ese estado.';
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