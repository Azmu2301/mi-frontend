import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PageResponse } from '../models/page-response.model';
import { Area } from '../models/area.model';
import { ApiResponse } from '../models/api-response.model';

@Injectable({
  providedIn: 'root',
})
export class AreaService {
  private apiUrl = `${environment.apiUrl}/areas`;
  private readonly http = inject(HttpClient);

  listarAreas(): Observable<Area[]> {
    return this.http.get<Area[]>(this.apiUrl);
  }

  listarAreasPaginado(
    page: number = 0,
    size: number = 10,
    texto: string = '',
    estado: number | null = null
  ): Observable<PageResponse<Area>> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());

    if (texto.trim() !== '') {
      params = params.set('texto', texto.trim());
    }
    if (estado !== null && estado !== undefined) {
      params = params.set('estado', estado.toString());
    }

    return this.http.get<PageResponse<Area>>(`${this.apiUrl}/paginado`, { params });
  }

  guardarArea(area: Area): Observable<ApiResponse<Area>> {
    return this.http.post<ApiResponse<Area>>(this.apiUrl, area);
  }

  modificarArea(coda: number, area: Area): Observable<ApiResponse<Area>> {
    return this.http.put<ApiResponse<Area>>(`${this.apiUrl}/${coda}`, area);
  }

  cambiarEstado(coda: number, estado: number): Observable<ApiResponse<void>> {
    return this.http.put<ApiResponse<void>>(`${this.apiUrl}/${coda}/estado/${estado}`, {});
  }
}