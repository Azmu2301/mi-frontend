import { Router } from '@angular/router';
import { Component, OnInit, HostListener, ElementRef, ViewChild, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, RouterOutlet } from '@angular/router';
import { environment } from '../../../environments/environment';
import { LoginComponent } from '../../features/auth/login/login.component';
import { AuthService } from '../../core/services/auth.service';
import { UsuarioService } from '../../core/services/usuario.service';

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [CommonModule, LoginComponent, RouterOutlet, RouterModule],
  templateUrl: './main-layout.component.html',
  styleUrls: ['./main-layout.component.css']
})
export class MainLayoutComponent implements OnInit {
  fechaLiteral: string = '';
  sidebarCollapsed = false;
  currentTheme = {
    sidebar: '#10233d',
    accent: '#3b82f6',
    header: '#ffffff',
    bg: '#edf3ff',
    card: '#ffffff',
    text: '#16263d'
  };

  private authService = inject(AuthService);
  private router = inject(Router);
  private usuarioService = inject(UsuarioService);

  mostrarLoginModal: boolean = false;
  mostrarMenuUsuario: boolean = false;
  estaConectado: boolean = false;
  nombreUsuario: string = 'Invitado';
  cedulaUsuario: string = '';

  fotoUsuario: string = 'usuario_default.png';
  versionFotoUsuario: number = Date.now();
  urlBackendFotos: string = `${environment.apiUrl.replace(/\/+$/, '')}/fotos/`;
  mostrarModalFoto: boolean = false;
  archivoSeleccionado: File | null = null;
  mensajeFoto: string = '';
  mensajeFotoExito: string = '';
  tipoMensajeFoto: 'error' | 'success' = 'error';

  rolesUsuario: any[] = [];
  menuGroups: any[] = [];

  @ViewChild('userMenuWrapper') userMenuWrapper!: ElementRef;

  private crearMenuInicio(): any {
    return {
      codm: -1,
      nombre: 'Inicio',
      expanded: true,
      procesos: [
        {
          codp: -1,
          nombre: 'Bienvenido',
          enlace: '/bienvenido'
        }
      ]
    };
  }

  private crearMenuInvitado(): any[] {
    return [
      this.crearMenuInicio(),
      {
        codm: 0,
        nombre: 'Biblioteca Digital',
        expanded: true,
        procesos: [
          {
            codp: 0,
            nombre: 'Búsqueda de Ejemplares',
            enlace: '/busqueda-ejemplares/lista'
          }
        ]
      }
    ];
  }

  ngOnInit() {
    this.authService.fotoUsuario$.subscribe(foto => {
      this.fotoUsuario = foto;
      this.versionFotoUsuario = Date.now();
    });

    this.authService.usuarioActivo$.subscribe(nombre => {
      this.estaConectado = nombre !== null;
      this.nombreUsuario = nombre ?? 'Invitado';

      if (this.estaConectado) {
        this.cedulaUsuario = localStorage.getItem('cedula') || '';

        const rolesGuardados = localStorage.getItem('roles');
        if (rolesGuardados) {
          this.rolesUsuario = JSON.parse(rolesGuardados);

          if (this.rolesUsuario.length > 0) {
            this.cargarMenus(this.rolesUsuario[0].codr);
          } else {
            this.menuGroups = this.crearMenuInvitado();
          }
        } else {
          this.rolesUsuario = [];
          this.menuGroups = this.crearMenuInvitado();
        }
      } else {
        this.rolesUsuario = [];
        this.menuGroups = this.crearMenuInvitado();
        this.cedulaUsuario = '';
      }
    });

    this.generarFechaLiteral();
    this.actualizarSidebarPorTamanoPantalla();
  }

  onCambioDeRol(event: any) {
    const codrSeleccionado = event.target.value;
    if (codrSeleccionado) {
      this.cargarMenus(codrSeleccionado);
    } else {
      this.menuGroups = [this.crearMenuInicio()];
    }
  }

  cargarMenus(codr: number) {
    const rolSeleccionado = this.rolesUsuario.find((r: any) => r.codr === Number(codr));

    if (rolSeleccionado && rolSeleccionado.menus) {
      this.menuGroups = [this.crearMenuInicio(), ...rolSeleccionado.menus];
    } else {
      this.menuGroups = [this.crearMenuInicio()];
    }
  }

  @HostListener('window:resize')
  onResize() {
    this.actualizarSidebarPorTamanoPantalla();
  }

  private actualizarSidebarPorTamanoPantalla() {
    this.sidebarCollapsed = window.innerWidth < 900;
  }

  generarFechaLiteral() {
    const opciones: Intl.DateTimeFormatOptions = {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    };
    const fecha = new Date();
    this.fechaLiteral = fecha.toLocaleDateString('es-ES', opciones).toUpperCase();
  }

  toggleSidebar() {
    this.sidebarCollapsed = !this.sidebarCollapsed;
  }

  toggleGroup(group: any) {
    group.expanded = !group.expanded;
  }

  toggleMenuUsuario() {
    this.mostrarMenuUsuario = !this.mostrarMenuUsuario;
  }

  accionConexion() {
    if (this.estaConectado) {
      this.authService.logout();
      this.mostrarMenuUsuario = false;
      this.router.navigate(['/bienvenido']);
    } else {
      this.mostrarLoginModal = true;
      this.mostrarMenuUsuario = false;
    }
  }

  @HostListener('document:click', ['$event'])
  cerrarMenuAlHacerClicAfuera(event: MouseEvent) {
    if (this.mostrarMenuUsuario && this.userMenuWrapper && !this.userMenuWrapper.nativeElement.contains(event.target)) {
      this.mostrarMenuUsuario = false;
    }
  }

  abrirModalFoto() {
    this.mostrarModalFoto = true;
    this.mostrarMenuUsuario = false;
  }

  cerrarModalFoto() {
    this.mostrarModalFoto = false;
    this.archivoSeleccionado = null;
    this.mensajeFoto = '';
  }

  cerrarMensajeFotoExito() {
    this.mensajeFotoExito = '';
  }

  onArchivoSeleccionado(event: any) {
    const file: File = event.target.files[0];

    if (file) {
      this.mensajeFoto = '';

      if (!file.type.startsWith('image/')) {
        this.mensajeFoto = 'Por favor, selecciona únicamente archivos de imagen.';
        this.tipoMensajeFoto = 'error';
        this.archivoSeleccionado = null;
        event.target.value = '';
        return;
      }

      this.archivoSeleccionado = file;
    }
  }

  guardarNuevaFoto() {
    if (!this.archivoSeleccionado) {
      this.tipoMensajeFoto = 'error';
      this.mensajeFoto = 'Por favor selecciona una foto primero.';
      return;
    }

    const login = localStorage.getItem('login');
    if (!login) {
      this.tipoMensajeFoto = 'error';
      this.mensajeFoto = 'No se pudo identificar al usuario. Cierra sesión e inicia nuevamente.';
      return;
    }

    this.mensajeFoto = '';
    this.usuarioService.subirFotoPerfil(this.archivoSeleccionado, login).subscribe({
      next: (resp) => {
        if (resp.data) {
          this.authService.actualizarFoto(resp.data);
        }
        this.mensajeFotoExito = resp.message;
        this.cerrarModalFoto();
      },
      error: (err) => {
        const mensajeBackend =
          typeof err?.error === 'object' && typeof err.error?.message === 'string'
            ? err.error.message.trim()
            : typeof err?.error === 'string' && err.error.trim()
              ? err.error.trim()
              : null;

        console.error('Mensaje del backend:', mensajeBackend ?? err);
        this.tipoMensajeFoto = 'error';
        this.mensajeFoto = mensajeBackend || 'Ocurrió un error al subir la foto.';
      }
    });
  }
}