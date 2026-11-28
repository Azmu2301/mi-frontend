import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PageResponse } from '../models/page-response.model';
import { Editorial } from '../models/editorial.model';
import { ApiResponse } from '../models/api-response.model';

@Injectable({
  providedIn: 'root'
})
export class EditorialService {
  private readonly apiUrl = `${environment.apiUrl}/editoriales`;
  private readonly http = inject(HttpClient);

  listarEditoriales(): Observable<Editorial[]> {
    return this.http.get<Editorial[]>(this.apiUrl);
  }

  listarEditorialesPaginado(
    page: number = 0,
    size: number = 10,
    texto: string = '',
    estado: number | null = null
  ): Observable<PageResponse<Editorial>> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());

    if (texto.trim() !== '') {
      params = params.set('texto', texto.trim());
    }
    if (estado !== null && estado !== undefined) {
      params = params.set('estado', estado.toString());
    }

    return this.http.get<PageResponse<Editorial>>(`${this.apiUrl}/paginado`, { params });
  }

  guardarEditorial(editorial: Editorial): Observable<ApiResponse<Editorial>> {
    return this.http.post<ApiResponse<Editorial>>(this.apiUrl, editorial);
  }

  modificarEditorial(code: number, editorial: Editorial): Observable<ApiResponse<Editorial>> {
    return this.http.put<ApiResponse<Editorial>>(`${this.apiUrl}/${code}`, editorial);
  }

  cambiarEstado(code: number, estado: number): Observable<ApiResponse<void>> {
    return this.http.put<ApiResponse<void>>(`${this.apiUrl}/${code}/estado/${estado}`, {});
  }
}