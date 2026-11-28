import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject, tap } from 'rxjs';
import { LoginResponse } from '../models/auth.model';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})

export class AuthService {
  private apiUrl = `${environment.apiUrl}/auth`;

  private usuarioSubject = new BehaviorSubject<string | null>(null);
  public usuarioActivo$ = this.usuarioSubject.asObservable();
  private fotoSubject = new BehaviorSubject<string>('usuario_default.png');
  public fotoUsuario$ = this.fotoSubject.asObservable();

  constructor(private http: HttpClient) { 
    const token = localStorage.getItem('token');
    const nombre = localStorage.getItem('nombreUsuario');
    this.fotoSubject.next(localStorage.getItem('foto') || 'usuario_default.png');
    if (token && nombre) {
      this.usuarioSubject.next(nombre);
    }
  }

  login(loginStr: string, passwdStr: string): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.apiUrl}/login`, {
      login: loginStr,
      passwd: passwdStr
    }).pipe(
      tap((respuesta: LoginResponse) => {
        console.log('Respuesta del login:', respuesta);
        
        localStorage.setItem('token', respuesta.token);
        localStorage.setItem('nombreUsuario', respuesta.usuario);
        localStorage.setItem('cedula', respuesta.cedula);
        localStorage.setItem('login', respuesta.login);
        this.actualizarFoto(respuesta.foto);
        
        if (respuesta.roles) {
          localStorage.setItem('roles', JSON.stringify(respuesta.roles));
        }  
        this.usuarioSubject.next(respuesta.usuario);
      })
    );
  }

  logout(): void {
    localStorage.removeItem('token');
    localStorage.removeItem('nombreUsuario');
    localStorage.removeItem('cedula');  
    localStorage.removeItem('roles');
    localStorage.removeItem('login');
    localStorage.removeItem('foto');
    this.usuarioSubject.next(null);
    this.actualizarFoto('usuario_default.png');
  }

  actualizarFoto(foto: string): void {
    if (!foto) return;

    localStorage.setItem('foto', foto);
    this.fotoSubject.next(foto);
  }
}