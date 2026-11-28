import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PageResponse } from '../models/page-response.model';
import { TextoResponse, TextoRequest } from '../models/texto.model';
import { ApiResponse } from '../models/api-response.model';

@Injectable({
  providedIn: 'root'
})
export class TextoService {
  private readonly apiUrl = `${environment.apiUrl}/textos`;

  constructor(private readonly http: HttpClient) {}

  listarTextos(): Observable<TextoResponse[]> {
    return this.http.get<TextoResponse[]>(this.apiUrl);
  }

  listarTextosPaginado(
    page: number = 0,
    size: number = 15,
    texto: string = '',
    coda: number | null = null,
    code: number | null = null,
    codtipo: number | null = null,
    estado: number | null = null
  ): Observable<PageResponse<TextoResponse>> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());

    if (texto.trim() !== '') {
      params = params.set('texto', texto.trim());
    }
    if (coda !== null && coda !== undefined && coda > 0) {
      params = params.set('coda', coda.toString());
    }
    if (code !== null && code !== undefined && code > 0) {
      params = params.set('code', code.toString());
    }
    if (codtipo !== null && codtipo !== undefined && codtipo > 0) {
      params = params.set('codtipo', codtipo.toString());
    }
    if (estado !== null && estado !== undefined) {
      params = params.set('estado', estado.toString());
    }

    return this.http.get<PageResponse<TextoResponse>>(`${this.apiUrl}/paginado`, { params });
  }

  guardarTexto(texto: TextoRequest): Observable<ApiResponse<TextoResponse>> {
    return this.http.post<ApiResponse<TextoResponse>>(this.apiUrl, texto);
  }

  modificarTexto(codt: number, texto: TextoRequest): Observable<ApiResponse<TextoResponse>> {
    return this.http.put<ApiResponse<TextoResponse>>(`${this.apiUrl}/${codt}`, texto);
  }

  cambiarEstado(codt: number, estado: number): Observable<ApiResponse<void>> {
    return this.http.put<ApiResponse<void>>(`${this.apiUrl}/${codt}/estado/${estado}`, {});
  }

  subirDocumento(archivo: File, codt: number): Observable<ApiResponse<string>> {
    const formData = new FormData();
    formData.append('archivo', archivo);
    return this.http.post<ApiResponse<string>>(`${this.apiUrl}/${codt}/upload-doc`, formData);
  }
}