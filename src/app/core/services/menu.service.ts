import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PageResponse } from '../models/page-response.model';
import { Menu } from '../models/menu.model';
import { ApiResponse } from '../models/api-response.model';

@Injectable({
  providedIn: 'root'
})
export class MenuService {
  private readonly apiUrl = `${environment.apiUrl}/menus`;
  private readonly http = inject(HttpClient);

  listarMenus(): Observable<Menu[]> {
    return this.http.get<Menu[]>(this.apiUrl);
  }

  listarMenusPaginado(
    page: number = 0,
    size: number = 10,
    texto: string = '',
    estado: number | null = null
  ): Observable<PageResponse<Menu>> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());

    if (texto.trim() !== '') {
      params = params.set('texto', texto.trim());
    }
    if (estado !== null && estado !== undefined) {
      params = params.set('estado', estado.toString());
    }

    return this.http.get<PageResponse<Menu>>(`${this.apiUrl}/paginado`, { params });
  }

  listarMenusPorRolPaginado(
    codr: number,
    page: number = 0,
    size: number = 10,
    texto: string = '',
    asignacion: 'todos' | 'si' | 'no' = 'todos'
  ): Observable<PageResponse<Menu>> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString())
      .set('asignacion', asignacion);

    if (texto.trim() !== '') {
      params = params.set('texto', texto.trim());
    }

    return this.http.get<PageResponse<Menu>>(`${this.apiUrl}/rol/${codr}/paginado`, { params });
  }

  crearMenu(menu: any): Observable<ApiResponse<any>> {
    return this.http.post<ApiResponse<any>>(this.apiUrl, menu);
  }

  modificarMenu(codm: number, menu: any): Observable<ApiResponse<any>> {
    return this.http.put<ApiResponse<any>>(`${this.apiUrl}/${codm}`, menu);
  }

  eliminarMenu(codm: number): Observable<ApiResponse<void>> {
    return this.http.delete<ApiResponse<void>>(`${this.apiUrl}/${codm}`);
  }

  habilitarMenu(codm: number): Observable<ApiResponse<void>> {
    return this.http.put<ApiResponse<void>>(`${this.apiUrl}/${codm}/habilitar`, {});
  }

  obtenerProcesosPorMenu(codm: number): Observable<number[]> {
    return this.http.get<number[]>(`${this.apiUrl}/${codm}/procesos`);
  }

  asignarProceso(codm: number, codp: number): Observable<ApiResponse<void>> {
    return this.http.post<ApiResponse<void>>(`${this.apiUrl}/${codm}/procesos/${codp}`, {});
  }

  desasignarProceso(codm: number, codp: number): Observable<ApiResponse<void>> {
    return this.http.delete<ApiResponse<void>>(`${this.apiUrl}/${codm}/procesos/${codp}`);
  }
}