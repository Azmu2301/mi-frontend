import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PageResponse } from '../models/page-response.model';
import { PersonaListadoDTO, PersonaRegistroDTO, PersonaRegistroRespuesta } from '../models/persona.model';
import { ApiResponse } from '../models/api-response.model';

@Injectable({
  providedIn: 'root'
})
export class PersonaService {
  private readonly urlPersonas = `${environment.apiUrl}/personas`;
  private readonly http = inject(HttpClient);

  listarPersonas(): Observable<PersonaListadoDTO[]> {
    return this.http.get<PersonaListadoDTO[]>(`${this.urlPersonas}/listar`);
  }

  listarPersonasPaginado(
    page: number = 0,
    size: number = 15,
    texto: string = '',
    tipoPersonal: string = '',
    estado: number | null = null
  ): Observable<PageResponse<PersonaListadoDTO>> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());

    if (texto.trim() !== '') {
      params = params.set('texto', texto.trim());
    }
    if (tipoPersonal !== '') {
      params = params.set('tipoPersonal', tipoPersonal);
    }
    if (estado !== null && estado !== undefined) {
      params = params.set('estado', estado.toString());
    }

    return this.http.get<PageResponse<PersonaListadoDTO>>(`${this.urlPersonas}/paginado`, { params });
  }

  registrarPersona(persona: PersonaRegistroDTO): Observable<ApiResponse<number>> {
    return this.http.post<ApiResponse<number>>(`${this.urlPersonas}/registrar`, persona);
  }

  obtenerPersona(codper: number): Observable<PersonaRegistroDTO> {
    return this.http.get<PersonaRegistroDTO>(`${this.urlPersonas}/${codper}`);
  }

  modificarPersona(codper: number, persona: PersonaRegistroDTO): Observable<ApiResponse<void>> {
    return this.http.put<ApiResponse<void>>(`${this.urlPersonas}/${codper}/modificar`, persona);
  }

  darDeBaja(codper: number): Observable<ApiResponse<void>> {
    return this.http.put<ApiResponse<void>>(`${this.urlPersonas}/${codper}/eliminar`, {});
  }

  habilitarPersona(codper: number): Observable<ApiResponse<void>> {
    return this.http.put<ApiResponse<void>>(`${this.urlPersonas}/${codper}/habilitar`, {});
  }

  subirFotoPersona(archivo: File, codper: number): Observable<ApiResponse<string>> {
    const formData = new FormData();
    formData.append('archivo', archivo);
    return this.http.post<ApiResponse<string>>(
      `${environment.apiUrl}/usuarios/personas/${codper}/upload-foto`,
      formData
    );
  }
}