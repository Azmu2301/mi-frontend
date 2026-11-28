import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PageResponse } from '../models/page-response.model';
import { Usuario } from '../models/usuario.model';
import { ApiResponse } from '../models/api-response.model';

@Injectable({
  providedIn: 'root'
})
export class UsuarioService {
  private readonly urlUsuarios = `${environment.apiUrl}/usuarios`;
  private readonly http = inject(HttpClient);

  asignarAcceso(datos: any): Observable<ApiResponse<void>> {
    return this.http.post<ApiResponse<void>>(`${this.urlUsuarios}/asignar-acceso`, datos);
  }

  modificarPassword(datos: any): Observable<ApiResponse<void>> {
    return this.http.put<ApiResponse<void>>(`${this.urlUsuarios}/modificar-password`, datos);
  }

  subirFotoPerfil(archivo: File, login: string): Observable<ApiResponse<string>> {
    const formData = new FormData();
    formData.append('archivo', archivo);
    formData.append('login', login);
    return this.http.post<ApiResponse<string>>(`${this.urlUsuarios}/upload-foto`, formData);
  }

  listarUsuarios(): Observable<Usuario[]> {
    return this.http.get<Usuario[]>(this.urlUsuarios);
  }

  listarUsuariosPaginado(
    page: number = 0,
    size: number = 10,
    texto: string = ''
  ): Observable<PageResponse<Usuario>> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());

    if (texto.trim() !== '') {
      params = params.set('texto', texto.trim());
    }

    return this.http.get<PageResponse<Usuario>>(`${this.urlUsuarios}/paginado`, { params });
  }

  obtenerRolesPorUsuario(login: string): Observable<number[]> {
    return this.http.get<number[]>(`${this.urlUsuarios}/${encodeURIComponent(login)}/roles`);
  }

  asignarRol(login: string, codr: number): Observable<ApiResponse<void>> {
    return this.http.post<ApiResponse<void>>(`${this.urlUsuarios}/${login}/roles/${codr}`, {});
  }

  desasignarRol(login: string, codr: number): Observable<ApiResponse<void>> {
    return this.http.delete<ApiResponse<void>>(`${this.urlUsuarios}/${login}/roles/${codr}`);
  }
}