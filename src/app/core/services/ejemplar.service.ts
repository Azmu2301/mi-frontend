import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PageResponse } from '../models/page-response.model';
import { EjemplarResponse, EjemplarRequest } from '../models/ejemplar.model';
import { ApiResponse } from '../models/api-response.model';

@Injectable({
  providedIn: 'root'
})
export class EjemplarService {
  private readonly apiUrl = `${environment.apiUrl}/ejemplares`;

  constructor(private readonly http: HttpClient) {}

  listarEjemplares(): Observable<EjemplarResponse[]> {
    return this.http.get<EjemplarResponse[]>(this.apiUrl);
  }

  listarPorTexto(codt: number): Observable<EjemplarResponse[]> {
    return this.http.get<EjemplarResponse[]>(`${this.apiUrl}/texto/${codt}`);
  }

  listarPorTextoPaginado(
    codt: number,
    page: number = 0,
    size: number = 10,
    estado: number | null = null
  ): Observable<PageResponse<EjemplarResponse>> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());

    if (estado !== null && estado !== undefined) {
      params = params.set('estado', estado.toString());
    }

    return this.http.get<PageResponse<EjemplarResponse>>(`${this.apiUrl}/texto/${codt}/paginado`, { params });
  }

  guardarEjemplar(ejemplar: EjemplarRequest): Observable<ApiResponse<EjemplarResponse>> {
    return this.http.post<ApiResponse<EjemplarResponse>>(this.apiUrl, ejemplar);
  }

  modificarEjemplar(codinvAnterior: number, ejemplar: EjemplarRequest): Observable<ApiResponse<EjemplarResponse>> {
    return this.http.put<ApiResponse<EjemplarResponse>>(`${this.apiUrl}/${codinvAnterior}`, ejemplar);
  }

  cambiarEstado(codinv: number, estado: number): Observable<ApiResponse<void>> {
    return this.http.put<ApiResponse<void>>(`${this.apiUrl}/${codinv}/estado/${estado}`, {});
  }
}