import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PageResponse } from '../models/page-response.model';
import { Autor } from '../models/autor.model';
import { ApiResponse } from '../models/api-response.model';

@Injectable({
  providedIn: 'root'
})
export class AutorService {
  private readonly apiUrl = `${environment.apiUrl}/autores`;
  private readonly http = inject(HttpClient);

  listarAutores(): Observable<Autor[]> {
    return this.http.get<Autor[]>(this.apiUrl);
  }

  listarAutoresPaginado(
    page: number = 0,
    size: number = 15,
    texto: string = '',
    estado: number | null = null
  ): Observable<PageResponse<Autor>> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());

    if (texto.trim() !== '') {
      params = params.set('texto', texto.trim());
    }
    if (estado !== null && estado !== undefined) {
      params = params.set('estado', estado.toString());
    }

    return this.http.get<PageResponse<Autor>>(`${this.apiUrl}/paginado`, { params });
  }

  guardarAutor(autor: Autor): Observable<ApiResponse<Autor>> {
    return this.http.post<ApiResponse<Autor>>(this.apiUrl, autor);
  }

  modificarAutor(coda: number, autor: Autor): Observable<ApiResponse<Autor>> {
    return this.http.put<ApiResponse<Autor>>(`${this.apiUrl}/${coda}`, autor);
  }

  cambiarEstado(coda: number, estado: number): Observable<ApiResponse<void>> {
    return this.http.put<ApiResponse<void>>(`${this.apiUrl}/${coda}/estado/${estado}`, {});
  }
}