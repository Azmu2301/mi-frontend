import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { BusquedaEjemplar } from '../models/busqueda.model';
import { PageResponse } from '../models/page-response.model';

export interface FiltroBusquedaEjemplar {
  titulo?: string;
  autor?: string;
  coda?: number | null;
  code?: number | null;
  codtipo?: number | null;
}

@Injectable({
  providedIn: 'root'
})
export class BusquedaService {
  private readonly baseUrl = environment.apiUrl;
  private readonly apiUrl = `${this.baseUrl}/busquedas`;
  private readonly http = inject(HttpClient);

  private construirParametros(filtros: FiltroBusquedaEjemplar): HttpParams {
    let params = new HttpParams();

    if (filtros.titulo && filtros.titulo.trim() !== '') {
      params = params.set('titulo', filtros.titulo.trim());
    }
    if (filtros.autor && filtros.autor.trim() !== '') {
      params = params.set('autor', filtros.autor.trim());
    }
    if (filtros.coda !== null && filtros.coda !== undefined && Number(filtros.coda) > 0) {
      params = params.set('coda', filtros.coda.toString());
    }
    if (filtros.code !== null && filtros.code !== undefined && Number(filtros.code) > 0) {
      params = params.set('code', filtros.code.toString());
    }
    if (filtros.codtipo !== null && filtros.codtipo !== undefined && Number(filtros.codtipo) > 0) {
      params = params.set('codtipo', filtros.codtipo.toString());
    }

    return params;
  }

  buscarEjemplares(filtros: FiltroBusquedaEjemplar): Observable<BusquedaEjemplar[]> {
    return this.http.get<BusquedaEjemplar[]>(this.apiUrl, {
      params: this.construirParametros(filtros)
    });
  }

  buscarEjemplaresPaginado(
    page: number = 0,
    size: number = 10,
    filtros: FiltroBusquedaEjemplar = {}
  ): Observable<PageResponse<BusquedaEjemplar>> {
    const params = this.construirParametros(filtros)
      .set('page', page.toString())
      .set('size', size.toString());

    return this.http.get<PageResponse<BusquedaEjemplar>>(`${this.apiUrl}/paginado`, { params });
  }

  obtenerUrlVisorPdf(nombreArchivo: string): string {
    return `${this.apiUrl}/documento/${encodeURIComponent(nombreArchivo)}`;
  }

  listarAreas(): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}/areas`);
  }

  listarEditoriales(): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}/editoriales`);
  }

  listarTipos(): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}/tipos`);
  }

  obtenerDocumentoBlob(nombreArchivo: string): Observable<Blob> {
    return this.http.get(this.obtenerUrlVisorPdf(nombreArchivo), {
      responseType: 'blob'
    });
  }
}