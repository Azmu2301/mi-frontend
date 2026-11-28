import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PageResponse } from '../models/page-response.model';
import { PrestamoRequest, PrestamoResponse } from '../models/prestamo.model';
import { ApiResponse } from '../models/api-response.model';

@Injectable({
  providedIn: 'root'
})
export class PrestamoService {
  private readonly apiUrl = `${environment.apiUrl}/prestamos`;

  constructor(private readonly http: HttpClient) {}

  listarPrestamos(): Observable<PrestamoResponse[]> {
    return this.http.get<PrestamoResponse[]>(this.apiUrl);
  }

  listarPrestamosPaginado(
    page: number = 0,
    size: number = 15,
    texto: string = '',
    fechaDesde: string = '',
    fechaHasta: string = '',
    tipopres: number | null = null,
    estado: number | null = null,
    nro: string = '',
    estadoDevolucion: '' | 'prestados' | 'devueltos' = ''
  ): Observable<PageResponse<PrestamoResponse>> {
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
    if (tipopres !== null && tipopres !== undefined && tipopres > 0) {
      params = params.set('tipopres', tipopres.toString());
    }
    if (estado !== null && estado !== undefined) {
      params = params.set('estado', estado.toString());
    }
    if (nro.trim() !== '') {
      params = params.set('nro', nro.trim());
    }
    if (estadoDevolucion !== '') {
      params = params.set('estadoDevolucion', estadoDevolucion);
    }

    return this.http.get<PageResponse<PrestamoResponse>>(`${this.apiUrl}/paginado`, { params });
  }

  registrarPrestamo(prestamo: PrestamoRequest): Observable<ApiResponse<PrestamoResponse>> {
    return this.http.post<ApiResponse<PrestamoResponse>>(this.apiUrl, prestamo);
  }

  eliminarPrestamo(codp: number): Observable<ApiResponse<void>> {
    return this.http.delete<ApiResponse<void>>(`${this.apiUrl}/${codp}`);
  }
}