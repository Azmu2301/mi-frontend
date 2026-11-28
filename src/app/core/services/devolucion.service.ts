import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PageResponse } from '../models/page-response.model';
import { DevolucionRequest, DevolucionResponse } from '../models/devolucion.model';
import { ApiResponse } from '../models/api-response.model';

@Injectable({
  providedIn: 'root'
})
export class DevolucionService {
  private readonly apiUrl = `${environment.apiUrl}/mdevol`;

  constructor(private readonly http: HttpClient) {}

  listarDevoluciones(): Observable<DevolucionResponse[]> {
    return this.http.get<DevolucionResponse[]>(this.apiUrl);
  }

  listarDevolucionesPaginado(
    page: number = 0,
    size: number = 15,
    texto: string = '',
    fechaDesde: string = '',
    fechaHasta: string = '',
    estado: number | null = null
  ): Observable<PageResponse<DevolucionResponse>> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());

    if (texto.trim() !== '') {
      params = params.set('texto', texto.trim());
    }
    if (fechaDesde.trim() !== '') {
      params = params.set('fechaDesde', fechaDesde.trim());
    }
    if (fechaHasta.trim() !== '') {
      params = params.set('fechaHasta', fechaHasta.trim());
    }
    if (estado !== null && estado !== undefined) {
      params = params.set('estado', estado.toString());
    }

    return this.http.get<PageResponse<DevolucionResponse>>(`${this.apiUrl}/paginado`, { params });
  }

  registrarDevolucion(request: DevolucionRequest): Observable<ApiResponse<DevolucionResponse>> {
    return this.http.post<ApiResponse<DevolucionResponse>>(this.apiUrl, request);
  }

  eliminarDevolucion(codd: number): Observable<ApiResponse<void>> {
    return this.http.delete<ApiResponse<void>>(`${this.apiUrl}/${codd}`);
  }
}