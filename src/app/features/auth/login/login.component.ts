import { ChangeDetectorRef, Component, EventEmitter, Output, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})

export class LoginComponent {
  usuario: string = '';
  password: string = '';
  errorUsuario: boolean = false;
  errorPassword: boolean = false;
  mensajeError: string = '';

  @Output() cerrarModal = new EventEmitter<void>();
  private authService = inject(AuthService);
  private changeDetector = inject(ChangeDetectorRef);

  onAceptar() {
    this.errorUsuario = false;
    this.errorPassword = false;
    this.mensajeError = '';

    if (!this.usuario || this.usuario.trim() === '') {
      this.errorUsuario = true;
    }
    if (!this.password || this.password.trim() === '') {
      this.errorPassword = true;
    }

    if (this.errorUsuario || this.errorPassword) {
      return;
    }

    this.authService.login(this.usuario.trim(), this.password).subscribe({
      next: () => {
        this.cerrarModal.emit();
      },
      error: (err) => {
        console.error('[Login]', err?.error ?? err?.message ?? err);
        this.mensajeError = this.obtenerMensajeError(err);
        this.password = '';
        this.changeDetector.detectChanges();
      }
    });
  }

  onCancelar() {
    this.cerrarModal.emit();
  }

  limpiarMensajeError(): void {
    this.mensajeError = '';
  }

  onCerrarFondo(event: MouseEvent) {
    const clickTarget = event.target as HTMLElement;
    if (clickTarget.classList.contains('modal-overlay')) {
      this.cerrarModal.emit();
    }
  }

  private obtenerMensajeError(error: any): string {
    if (error?.status === 0) {
      return 'No se pudo conectar con el servidor. Verifica tu conexión o que el backend esté activo.';
    }

    const cuerpo = error?.error;
    if (typeof cuerpo === 'object' && typeof cuerpo?.message === 'string' && cuerpo.message.trim()) {
      return cuerpo.message.trim();
    }

    if (typeof cuerpo === 'string' && cuerpo.trim()) {
      const texto = cuerpo.trim();
      if (texto.startsWith('{') && texto.endsWith('}')) {
        const coincidencia = texto.match(/"message"\s*:\s*"((?:[^"\\]|\\.)*)"/);
        if (coincidencia?.[1]) {
          return coincidencia[1].replace(/\\"/g, '"').replace(/\\\\/g, '\\');
        }
      }
      return texto;
    }

    return 'No se pudo completar el inicio de sesión. Intenta nuevamente.';
  }
}