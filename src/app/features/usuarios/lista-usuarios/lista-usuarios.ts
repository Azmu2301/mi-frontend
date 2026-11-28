import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { PersonaService } from '../../../core/services/persona.service';
import { UsuarioService } from '../../../core/services/usuario.service';
import { AuthService } from '../../../core/services/auth.service';
import { PageResponse } from '../../../core/models/page-response.model';
import { PersonaListadoDTO, PersonaRegistroDTO } from '../../../core/models/persona.model';

@Component({
  selector: 'app-lista-usuarios',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './lista-usuarios.html',
  styleUrl: './lista-usuarios.css',
})
export class ListaUsuariosComponent implements OnInit, OnDestroy {

  urlBackendFotos: string = `${environment.apiUrl.replace(/\/+$/, '')}/fotos/`;
  versionFotos: number = Date.now();

  personasPaginadas: PersonaListadoDTO[] = [];

  textoFiltro: string = '';
  tipoPersonalFiltro: string = 'Todos';
  estadoFiltro: string = 'Activos';

  paginaActual: number = 1;
  itemsPorPagina: number = 15;
  totalPaginas: number = 1;
  paginasArray: number[] = [1];

  constructor(
    private personaService: PersonaService,
    private usuarioService: UsuarioService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.fotoUsuarioSubscription = this.authService.fotoUsuario$.subscribe(foto => {
      this.sincronizarFotoUsuario(foto);
    });
    this.cargarPersonas();
  }

  ngOnDestroy(): void {
    this.fotoUsuarioSubscription?.unsubscribe();
    this.limpiarTemporizadorToast();
  }

  private sincronizarFotoUsuario(foto: string): void {
    const loginActivo = localStorage.getItem('login')?.toLowerCase();
    if (!loginActivo) return;

    const personaActiva = this.personasPaginadas.find(
      persona => persona.login?.toLowerCase() === loginActivo
    );
    if (!personaActiva) return;

    const codperActivo = personaActiva.codper;
    this.personasPaginadas = this.personasPaginadas.map(persona =>
      persona.codper === codperActivo ? { ...persona, foto } : persona
    );
    if (this.personaDetalles?.codper === codperActivo) {
      this.personaDetalles = { ...this.personaDetalles, foto };
    }
    this.versionFotos = Date.now();
  }

  private obtenerParametroEstado(): number | null {
    if (this.estadoFiltro === 'Activos') return 1;
    if (this.estadoFiltro === 'Bajas') return 0;
    return null;
  }

  private obtenerParametroTipoPersonal(): string {
    if (this.tipoPersonalFiltro === 'Administrativos') return 'A';
    if (this.tipoPersonalFiltro === 'Público') return 'P';
    return '';
  }

  cargarPersonas(): void {
    const pageBackend = Math.max(0, this.paginaActual - 1);

    this.personaService.listarPersonasPaginado(
      pageBackend,
      this.itemsPorPagina,
      this.textoFiltro,
      this.obtenerParametroTipoPersonal(),
      this.obtenerParametroEstado()
    ).subscribe({
      next: (respuesta: PageResponse<PersonaListadoDTO>) => {
        const contenido = respuesta?.content || [];
        const totalPaginasBackend = respuesta?.page?.totalPages ?? (respuesta as any)?.totalPages ?? 0;

        if (contenido.length === 0 && this.paginaActual > 1 && totalPaginasBackend > 0) {
          this.paginaActual = Math.min(this.paginaActual - 1, totalPaginasBackend);
          this.cargarPersonas();
          return;
        }

        this.personasPaginadas = contenido;
        this.totalPaginas = totalPaginasBackend > 0 ? totalPaginasBackend : 1;
        this.paginasArray = Array.from({ length: this.totalPaginas }, (_, i) => i + 1);
        this.versionFotos = Date.now();

        const loginActivo = localStorage.getItem('login');
        const personaActiva = loginActivo
          ? contenido.find(persona => persona.login?.toLowerCase() === loginActivo.toLowerCase())
          : undefined;
        if (personaActiva?.foto) {
          this.authService.actualizarFoto(personaActiva.foto);
        }
      },
      error: (err: any) => {
        this.mostrarToastPersona(
          this.obtenerMensajeErrorPersona(err, 'No se pudo cargar el listado de personas.'),
          'error'
        );
      }
    });
  }

  aplicarFiltros(): void {
    this.paginaActual = 1;
    this.cargarPersonas();
  }

  onEnterFiltro(event: any): void {
    this.aplicarFiltros();
  }

  cambiarPagina(pagina: number): void {
    if (pagina < 1 || pagina > this.totalPaginas || pagina === this.paginaActual) return;
    this.paginaActual = pagina;
    this.cargarPersonas();
  }

  mostrarModalNuevo: boolean = false;
  mostrarConfirmacionGuardarPersona: boolean = false;
  modoEdicion: boolean = false;
  personaEditandoId: number = 0;
  mensajePersonaToast: string = '';
  tipoMensajePersonaToast: 'success' | 'error' = 'success';
  mensajeValidacionPersona: string = '';
  fotoPersonaSeleccionada: File | null = null;
  personaPendienteFotoCodper: number | null = null;
  guardandoPersona: boolean = false;
  private toastTimeout: ReturnType<typeof setTimeout> | null = null;
  private fotoUsuarioSubscription?: Subscription;

  nuevaPersona: PersonaRegistroDTO = {
    nombre: '',
    ap: '',
    am: '',
    genero: '',
    tipoPersonal: '',
    telefonos: ['']
  };

  abrirModalNuevo() {
    this.modoEdicion = false;
    this.mostrarConfirmacionGuardarPersona = false;
    this.mensajeValidacionPersona = '';
    this.fotoPersonaSeleccionada = null;
    this.personaPendienteFotoCodper = null;
    this.nuevaPersona = { nombre: '', ap: '', am: '', genero: '', tipoPersonal: '', telefonos: [''] };
    this.mostrarModalNuevo = true;
  }

  cerrarModalNuevo() {
    if (this.guardandoPersona) return;
    this.mostrarConfirmacionGuardarPersona = false;
    this.mostrarModalNuevo = false;
    this.mensajeValidacionPersona = '';
    this.fotoPersonaSeleccionada = null;
    this.personaPendienteFotoCodper = null;
  }

  seleccionarFotoPersona(event: Event): void {
    const input = event.currentTarget as HTMLInputElement;
    const archivo = input.files?.[0] ?? null;

    this.mensajeValidacionPersona = '';
    if (archivo && !archivo.type.startsWith('image/')) {
      this.fotoPersonaSeleccionada = null;
      input.value = '';
      this.mensajeValidacionPersona = 'Selecciona un archivo de imagen válido.';
      return;
    }

    this.fotoPersonaSeleccionada = archivo;
  }

  agregarTelefono() {
    this.nuevaPersona.telefonos.push('');
  }

  quitarTelefono(index: number) {
    this.nuevaPersona.telefonos.splice(index, 1);
  }

  filtrarDigitos(valor: string | number): string {
    return String(valor).replace(/\D/g, '');
  }

  soloDigitosTeclado(event: KeyboardEvent): void {
    if (event.ctrlKey || event.metaKey || event.altKey || event.key.length !== 1) return;
    if (!/^\d$/.test(event.key)) event.preventDefault();
  }

  private readonly regexSoloLetras = /^[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s]+$/;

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
    this.nuevaPersona[campo] = limpio;
    this.limpiarMensajeValidacionPersona();
  }

  actualizarCedulaDesdeEntrada(event: Event): void {
    const input = event.currentTarget as HTMLInputElement;
    const digitos = this.filtrarDigitos(input.value);
    input.value = digitos;
    this.nuevaPersona.cedula = digitos ? Number(digitos) : undefined;
  }

  actualizarTelefonoDesdeEntrada(event: Event, index: number): void {
    const input = event.currentTarget as HTMLInputElement;
    const digitos = this.filtrarDigitos(input.value);
    input.value = digitos;
    this.nuevaPersona.telefonos[index] = digitos;
  }

  solicitarConfirmacionGuardarPersona(): void {
    if (this.guardandoPersona) return;

    if (this.personaPendienteFotoCodper !== null) {
      this.subirFotoPersonaRegistrada();
      return;
    }

    if (!this.nuevaPersona.nombre?.trim() || !this.nuevaPersona.genero || !this.nuevaPersona.tipoPersonal) {
      this.mensajeValidacionPersona = 'Completa los campos obligatorios: nombre, género y tipo de personal.';
      return;
    }

    const tieneAp = !!this.nuevaPersona.ap?.trim();
    const tieneAm = !!this.nuevaPersona.am?.trim();
    if (!tieneAp && !tieneAm) {
      this.mensajeValidacionPersona = 'Debe ingresar al menos un apellido (paterno o materno).';
      return;
    }

    if (!this.regexSoloLetras.test(this.nuevaPersona.nombre.trim())) {
      this.mensajeValidacionPersona = 'El nombre solo puede contener letras y espacios.';
      return;
    }
    if (tieneAp && !this.regexSoloLetras.test(this.nuevaPersona.ap!.trim())) {
      this.mensajeValidacionPersona = 'El apellido paterno solo puede contener letras y espacios.';
      return;
    }
    if (tieneAm && !this.regexSoloLetras.test(this.nuevaPersona.am!.trim())) {
      this.mensajeValidacionPersona = 'El apellido materno solo puede contener letras y espacios.';
      return;
    }

    this.mensajeValidacionPersona = '';
    this.mostrarConfirmacionGuardarPersona = true;
  }

  cancelarConfirmacionGuardarPersona(): void {
    if (this.guardandoPersona) return;
    this.mostrarConfirmacionGuardarPersona = false;
  }

  confirmarGuardarPersona(): void {
    if (this.guardandoPersona) return;
    this.guardandoPersona = true;

    if (this.modoEdicion) {
      this.personaService.modificarPersona(this.personaEditandoId, this.nuevaPersona).subscribe({
        next: (resp) => {
          this.mostrarConfirmacionGuardarPersona = false;
          if (this.fotoPersonaSeleccionada) {
            this.personaPendienteFotoCodper = this.personaEditandoId;
            this.cargarPersonas();
            this.subirFotoPersonaRegistrada();
            return;
          }

          this.guardandoPersona = false;
          this.mostrarToastPersona(resp.message);
          this.cerrarModalNuevo();
          this.cargarPersonas();
        },
        error: (err: any) => {
          this.guardandoPersona = false;
          this.mostrarConfirmacionGuardarPersona = false;
          this.mensajeValidacionPersona = this.obtenerMensajeErrorPersona(err, 'No se pudo modificar la persona.');
        }
      });
    } else {
      this.personaService.registrarPersona(this.nuevaPersona).subscribe({
        next: (respuesta) => {
          this.mostrarConfirmacionGuardarPersona = false;
          if (!this.fotoPersonaSeleccionada) {
            this.guardandoPersona = false;
            this.mostrarToastPersona(respuesta.message);
            this.cerrarModalNuevo();
            this.cargarPersonas();
            return;
          }

          if (!respuesta.data) {
            this.guardandoPersona = false;
            this.mostrarToastPersona(
              'La persona se registró, pero el servidor no devolvió su código para guardar la foto.',
              'error'
            );
            this.cerrarModalNuevo();
            this.cargarPersonas();
            return;
          }

          this.personaPendienteFotoCodper = respuesta.data;
          this.cargarPersonas();
          this.subirFotoPersonaRegistrada();
        },
        error: (err: any) => {
          this.guardandoPersona = false;
          this.mostrarConfirmacionGuardarPersona = false;
          this.mensajeValidacionPersona = this.obtenerMensajeErrorPersona(err, 'No se pudo registrar la persona.');
        }
      });
    }
  }

  private subirFotoPersonaRegistrada(): void {
    const codper = this.personaPendienteFotoCodper;
    const archivo = this.fotoPersonaSeleccionada;
    if (codper === null || !archivo) {
      this.guardandoPersona = false;
      this.mensajeValidacionPersona = 'Selecciona una foto para volver a intentar la subida.';
      return;
    }

    this.guardandoPersona = true;
    this.personaService.subirFotoPersona(archivo, codper).subscribe({
      next: (resp) => {
        this.guardandoPersona = false;
        this.mostrarToastPersona(resp.message);
        this.cerrarModalNuevo();
        this.cargarPersonas();
      },
      error: (err: any) => {
        this.guardandoPersona = false;
        const detalle = this.obtenerMensajeErrorPersona(err, 'No se pudo subir la imagen.');
        const accion = this.modoEdicion ? 'modificada' : 'registrada';
        const operacionFoto = this.modoEdicion ? 'actualizar' : 'guardar';
        this.mensajeValidacionPersona =
          `La persona ya fue ${accion}, pero no se pudo ${operacionFoto} la foto: ${detalle} ` +
          'Presiona «Reintentar foto» para intentarlo de nuevo sin repetir el guardado de la persona.';
        this.cargarPersonas();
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

  private obtenerMensajeErrorPersona(error: any, mensajePredeterminado: string): string {
    this.registrarErrorBackend('Operación de personas/usuarios', error);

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
        return 'El registro solicitado no fue encontrado.';
      case 409:
        return 'Conflicto: el registro está duplicado o tiene datos relacionados.';
      case 413:
        return 'El archivo supera el tamaño máximo permitido por el servidor.';
      default:
        return mensajePredeterminado;
    }
  }

  private registrarErrorBackend(contexto: string, error: any): void {
    const detalle = error?.error ?? error?.message ?? error;
    console.error(`[${contexto}]`, detalle);
  }

  private mostrarToastPersona(mensaje: string, tipo: 'success' | 'error' = 'success'): void {
    this.limpiarTemporizadorToast();
    this.mensajePersonaToast = mensaje;
    this.tipoMensajePersonaToast = tipo;

    if (tipo === 'success') {
      this.toastTimeout = setTimeout(() => this.cerrarMensajePersonaToast(), 2000);
    }
  }

  private limpiarTemporizadorToast(): void {
    if (this.toastTimeout !== null) {
      clearTimeout(this.toastTimeout);
      this.toastTimeout = null;
    }
  }

  limpiarMensajeValidacionPersona() {
    this.mensajeValidacionPersona = '';
  }

  cerrarMensajePersonaToast() {
    this.limpiarTemporizadorToast();
    this.mensajePersonaToast = '';
  }

  trackByIndex(index: number, obj: any): any {
    return index;
  }

  abrirModalModificar(codper: number) {
    this.modoEdicion = true;
    this.mostrarConfirmacionGuardarPersona = false;
    this.personaEditandoId = codper;
    this.fotoPersonaSeleccionada = null;
    this.personaPendienteFotoCodper = null;
    this.mensajeValidacionPersona = '';

    this.personaService.obtenerPersona(codper).subscribe({
      next: (datos) => {
        this.nuevaPersona = datos;
        if (!this.nuevaPersona.telefonos || this.nuevaPersona.telefonos.length === 0) {
          this.nuevaPersona.telefonos = [''];
        }
        this.mostrarModalNuevo = true;
      },
      error: (err: any) => {
        this.mostrarToastPersona(
          this.obtenerMensajeErrorPersona(err, 'No se pudieron cargar los datos de la persona.'),
          'error'
        );
      }
    });
  }

  mostrarConfirmacionBaja = false;
  personaBajaSeleccionada: PersonaListadoDTO | null = null;

  darDeBaja(codper: number) {
    this.personaBajaSeleccionada =
      this.personasPaginadas.find(persona => persona.codper === codper) ?? null;
    if (!this.personaBajaSeleccionada) return;

    this.mostrarConfirmacionBaja = true;
  }

  cancelarBaja() {
    this.mostrarConfirmacionBaja = false;
    this.personaBajaSeleccionada = null;
  }

  confirmarBaja() {
    const persona = this.personaBajaSeleccionada;
    if (!persona) return;

    this.personaService.darDeBaja(persona.codper).subscribe({
      next: (resp) => {
        this.cancelarBaja();
        this.mostrarToastPersona(resp.message);
        this.cargarPersonas();
      },
      error: (err: any) => {
        this.cancelarBaja();
        this.mostrarToastPersona(
          this.obtenerMensajeErrorPersona(err, 'No se pudo dar de baja a la persona.'),
          'error'
        );
      }
    });
  }

  mostrarConfirmacionHabilitar = false;
  personaHabilitarSeleccionada: PersonaListadoDTO | null = null;

  habilitar(codper: number) {
    this.personaHabilitarSeleccionada =
      this.personasPaginadas.find(persona => persona.codper === codper) ?? null;
    if (!this.personaHabilitarSeleccionada) return;

    this.mostrarConfirmacionHabilitar = true;
  }

  cancelarHabilitar() {
    this.mostrarConfirmacionHabilitar = false;
    this.personaHabilitarSeleccionada = null;
  }

  confirmarHabilitar() {
    const persona = this.personaHabilitarSeleccionada;
    if (!persona) return;

    this.personaService.habilitarPersona(persona.codper).subscribe({
      next: (resp) => {
        this.cancelarHabilitar();
        this.mostrarToastPersona(resp.message);
        this.cargarPersonas();
      },
      error: (err: any) => {
        this.cancelarHabilitar();
        this.mostrarToastPersona(
          this.obtenerMensajeErrorPersona(err, 'No se pudo habilitar a la persona.'),
          'error'
        );
      }
    });
  }

  mostrarModalDetalles: boolean = false;
  personaDetalles: any = {};

  verDetalles(codper: number) {
    const personaFila = this.personasPaginadas.find(p => p.codper == codper);

    this.personaService.obtenerPersona(codper).subscribe({
      next: (datosCompletos) => {
        this.personaDetalles = {
          ...datosCompletos,
          codper: personaFila?.codper ?? codper,
          estado: personaFila?.estado,
          tieneAcceso: personaFila?.tieneAcceso,
          login: personaFila?.login,
          foto: personaFila?.foto || 'usuario_default.png'
        };
        this.mostrarModalDetalles = true;
      },
      error: (err: any) => {
        this.mostrarToastPersona(
          this.obtenerMensajeErrorPersona(err, 'No se pudieron cargar los detalles de la persona.'),
          'error'
        );
      }
    });
  }

  cerrarModalDetalles() {
    this.mostrarModalDetalles = false;
  }

  imprimirDetalles() {
    const contenido = document.getElementById('seccionImprimir')?.innerHTML;
    const ventanaImpresion = window.open('', '', 'height=600,width=800');

    if (ventanaImpresion) {
      ventanaImpresion.document.write(`
        <html>
          <head>
            <title>Ficha Personal - ${this.personaDetalles.nombre || ''} ${this.personaDetalles.ap || ''}</title>
            <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
            <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.10.5/font/bootstrap-icons.css">
            <style>
              @page { size: A4; margin: 16mm; }
              * { box-sizing: border-box; }
              body {
                margin: 0;
                color: #24364d;
                font-family: Arial, sans-serif;
                font-size: 11pt;
              }
              .impresion-card {
                width: 100%;
                padding: 18px;
                border: 1px solid #cbd5e1;
                border-radius: 10px;
              }
              .modal-header {
                display: flex;
                align-items: center;
                gap: 12px;
                padding: 0 0 14px;
                border-bottom: 1px solid #dbe3ec;
              }
              .modal-brand-pill {
                display: inline-flex;
                align-items: center;
                justify-content: center;
                flex: 0 0 38px;
                width: 38px;
                height: 38px;
                border-radius: 10px;
                background: #e8f0fc;
                color: #1d4f9a;
              }
              .modal-eyebrow {
                display: block;
                color: #52647b;
                font-size: 8pt;
                text-transform: uppercase;
              }
              .modal-title { margin: 2px 0 0; font-size: 16pt; }
              .details-body { padding: 14px 0 0; }
              .details-person {
                display: flex;
                align-items: center;
                gap: 14px;
                padding-bottom: 14px;
                border-bottom: 1px solid #e8edf3;
              }
              img.details-avatar {
                display: block;
                flex: 0 0 72px;
                width: 72px !important;
                min-width: 72px;
                max-width: 72px !important;
                height: 72px !important;
                max-height: 72px !important;
                border-radius: 50%;
                object-fit: cover;
              }
              .details-person-info h3 { margin: 0 0 6px; font-size: 13pt; }
              .details-status { font-size: 8pt; font-weight: bold; }
              .details-list { margin-top: 8px; }
              .details-row {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 16px;
                min-height: 34px;
                padding: 7px 0;
                border-bottom: 1px solid #edf1f6;
                break-inside: avoid;
              }
              .details-label { color: #52647b; font-weight: bold; }
              .details-value { text-align: right; overflow-wrap: anywhere; }
              .details-phones { display: flex; flex-wrap: wrap; gap: 5px; }
              .phone-badge {
                padding: 3px 7px;
                border-radius: 6px;
                background: #eef4ff;
              }
              .no-imprimir { display: none !important; }
              @media print {
                .impresion-card { border-color: #cbd5e1; }
                img.details-avatar { print-color-adjust: exact; }
              }
            </style>
          </head>
          <body>
            <div class="impresion-card">
              ${contenido}
            </div>
            <script>
              setTimeout(() => {
                window.print();
                window.close();
              }, 500);
            </script>
          </body>
        </html>
      `);
      ventanaImpresion.document.close();
    }
  }

  mostrarModalAcceso: boolean = false;
  modoAsignarAcceso: boolean = true;
  nombrePersonaAcceso: string = '';
  repetirPasswordAcceso = '';
  mensajeValidacionAcceso = '';
  guardandoAcceso = false;

  datosAcceso = {
    codper: 0,
    login: '',
    password: ''
  };

  gestionarAcceso(codper: number) {
    const persona = this.personasPaginadas.find(p => p.codper === codper);
    if (!persona) return;

    this.nombrePersonaAcceso = persona.apellidosNombres;
    this.datosAcceso.codper = codper;
    this.datosAcceso.password = '';
    this.repetirPasswordAcceso = '';
    this.mensajeValidacionAcceso = '';

    if (persona.tieneAcceso) {
      this.modoAsignarAcceso = false;
      this.datosAcceso.login = persona.login || '';
    } else {
      this.modoAsignarAcceso = true;
      this.datosAcceso.login = '';
    }

    this.mostrarModalAcceso = true;
  }

  cerrarModalAcceso() {
    if (this.guardandoAcceso) return;
    this.mostrarModalAcceso = false;
    this.repetirPasswordAcceso = '';
    this.mensajeValidacionAcceso = '';
  }

  limpiarMensajeValidacionAcceso(): void {
    this.mensajeValidacionAcceso = '';
  }

  guardarAcceso() {
    if (this.guardandoAcceso) return;

    const loginLimpio = this.datosAcceso.login.trim();
    const passwordLimpio = this.datosAcceso.password.trim();

    if (!loginLimpio || !passwordLimpio) {
      this.mensajeValidacionAcceso = 'Completa el nombre del usuario y la contraseña.';
      return;
    }

    if (loginLimpio.length > 15) {
      this.mensajeValidacionAcceso = 'El nombre de usuario no puede superar los 15 caracteres.';
      return;
    }

    if (passwordLimpio.length < 5) {
      this.mensajeValidacionAcceso = 'La contraseña debe tener al menos 5 caracteres.';
      return;
    }

    if (this.datosAcceso.password !== this.repetirPasswordAcceso) {
      this.mensajeValidacionAcceso = 'Las contraseñas no coinciden.';
      return;
    }

    this.datosAcceso.login = loginLimpio;
    this.mensajeValidacionAcceso = '';
    this.guardandoAcceso = true;

    if (this.modoAsignarAcceso) {
      this.usuarioService.asignarAcceso(this.datosAcceso).subscribe({
        next: (resp) => {
          this.guardandoAcceso = false;
          this.cerrarModalAcceso();
          this.mostrarToastPersona(resp.message);
          this.cargarPersonas();
        },
        error: (err: any) => {
          this.guardandoAcceso = false;
          this.mensajeValidacionAcceso = this.obtenerMensajeErrorPersona(
            err,
            'No se pudo asignar el acceso.'
          );
        }
      });
    } else {
      this.usuarioService.modificarPassword(this.datosAcceso).subscribe({
        next: (resp) => {
          this.guardandoAcceso = false;
          this.cerrarModalAcceso();
          this.mostrarToastPersona(resp.message);
        },
        error: (err: any) => {
          this.guardandoAcceso = false;
          this.mensajeValidacionAcceso = this.obtenerMensajeErrorPersona(
            err,
            'No se pudo modificar la contraseña.'
          );
        }
      });
    }
  }
}