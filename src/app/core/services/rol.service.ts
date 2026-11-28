import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PageResponse } from '../models/page-response.model';
import { Rol } from '../models/rol.model';
import { ApiResponse } from '../models/api-response.model';

@Injectable({
  providedIn: 'root'
})
export class RolService {
  private readonly apiUrl = `${environment.apiUrl}/roles`;
  private readonly http = inject(HttpClient);

  listarRoles(): Observable<Rol[]> {
    return this.http.get<Rol[]>(this.apiUrl);
  }

  listarRolesPaginado(
    page: number = 0,
    size: number = 15,
    texto: string = '',
    estado: number | null = null
  ): Observable<PageResponse<Rol>> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());

    if (texto.trim() !== '') {
      params = params.set('texto', texto.trim());
    }
    if (estado !== null && estado !== undefined) {
      params = params.set('estado', estado.toString());
    }

    return this.http.get<PageResponse<Rol>>(`${this.apiUrl}/paginado`, { params });
  }

  listarRolesPorUsuarioPaginado(
    login: string,
    page: number = 0,
    size: number = 10,
    texto: string = '',
    asignacion: 'todos' | 'si' | 'no' = 'todos'
  ): Observable<PageResponse<Rol>> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString())
      .set('asignacion', asignacion);

    if (texto.trim() !== '') {
      params = params.set('texto', texto.trim());
    }

    return this.http.get<PageResponse<Rol>>(
      `${this.apiUrl}/usuario/${encodeURIComponent(login)}/paginado`,
      { params }
    );
  }

  crearRol(rol: any): Observable<ApiResponse<any>> {
    return this.http.post<ApiResponse<any>>(this.apiUrl, rol);
  }

  modificarRol(codr: number, rol: any): Observable<ApiResponse<any>> {
    return this.http.put<ApiResponse<any>>(`${this.apiUrl}/${codr}`, rol);
  }

  eliminarRol(codr: number): Observable<ApiResponse<void>> {
    return this.http.delete<ApiResponse<void>>(`${this.apiUrl}/${codr}`);
  }

  habilitarRol(codr: number): Observable<ApiResponse<void>> {
    return this.http.put<ApiResponse<void>>(`${this.apiUrl}/${codr}/habilitar`, {});
  }

  obtenerMenusPorRol(codr: number): Observable<number[]> {
    return this.http.get<number[]>(`${this.apiUrl}/${codr}/menus`);
  }

  asignarMenu(codr: number, codm: number): Observable<ApiResponse<void>> {
    return this.http.post<ApiResponse<void>>(`${this.apiUrl}/${codr}/menus/${codm}`, {});
  }

  desasignarMenu(codr: number, codm: number): Observable<ApiResponse<void>> {
    return this.http.delete<ApiResponse<void>>(`${this.apiUrl}/${codr}/menus/${codm}`);
  }
}