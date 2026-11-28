import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PageResponse } from '../models/page-response.model';
import { Proceso } from '../models/proceso.model';
import { ApiResponse } from '../models/api-response.model';

@Injectable({
  providedIn: 'root'
})
export class ProcesoService {
  private readonly apiUrl = `${environment.apiUrl}/procesos`;
  private readonly http = inject(HttpClient);

  listarProcesos(): Observable<Proceso[]> {
    return this.http.get<Proceso[]>(this.apiUrl);
  }

  listarProcesosPorMenuPaginado(
    codm: number,
    page: number = 0,
    size: number = 10,
    texto: string = '',
    asignacion: 'todos' | 'si' | 'no' = 'todos'
  ): Observable<PageResponse<Proceso>> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString())
      .set('asignacion', asignacion);

    if (texto.trim() !== '') {
      params = params.set('texto', texto.trim());
    }

    return this.http.get<PageResponse<Proceso>>(`${this.apiUrl}/menu/${codm}/paginado`, { params });
  }

  registrarPersona(persona: any): Observable<ApiResponse<number>> {
    return this.http.post<ApiResponse<number>>(`${this.apiUrl}/registrar`, persona);
  }

  modificarPersona(codper: number, persona: any): Observable<ApiResponse<void>> {
    return this.http.put<ApiResponse<void>>(`${this.apiUrl}/${codper}/modificar`, persona);
  }

  darDeBajaPersona(codper: number): Observable<ApiResponse<void>> {
    return this.http.put<ApiResponse<void>>(`${this.apiUrl}/${codper}/eliminar`, {});
  }

  habilitarPersona(codper: number): Observable<ApiResponse<void>> {
    return this.http.put<ApiResponse<void>>(`${this.apiUrl}/${codper}/habilitar`, {});
  }
}