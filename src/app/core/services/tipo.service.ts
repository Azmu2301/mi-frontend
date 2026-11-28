import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PageResponse } from '../models/page-response.model';
import { Tipo } from '../models/tipo.model';
import { ApiResponse } from '../models/api-response.model';

@Injectable({
  providedIn: 'root'
})
export class TipoService {
  private readonly apiUrl = `${environment.apiUrl}/tipos`;

  constructor(private readonly http: HttpClient) {}

  listarTipos(): Observable<Tipo[]> {
    return this.http.get<Tipo[]>(this.apiUrl);
  }

  listarTiposPaginado(
    page: number = 0,
    size: number = 10,
    texto: string = '',
    estado: number | null = null
  ): Observable<PageResponse<Tipo>> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());

    if (texto.trim() !== '') {
      params = params.set('texto', texto.trim());
    }
    if (estado !== null && estado !== undefined) {
      params = params.set('estado', estado.toString());
    }

    return this.http.get<PageResponse<Tipo>>(`${this.apiUrl}/paginado`, { params });
  }

  guardarTipo(tipo: Tipo): Observable<ApiResponse<Tipo>> {
    return this.http.post<ApiResponse<Tipo>>(this.apiUrl, tipo);
  }

  modificarTipo(codtipo: number, tipo: Tipo): Observable<ApiResponse<Tipo>> {
    return this.http.put<ApiResponse<Tipo>>(`${this.apiUrl}/${codtipo}`, tipo);
  }

  cambiarEstado(codtipo: number, estado: number): Observable<ApiResponse<void>> {
    return this.http.put<ApiResponse<void>>(`${this.apiUrl}/${codtipo}/estado/${estado}`, {});
  }
}