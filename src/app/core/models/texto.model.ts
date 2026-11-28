import { Area } from './area.model';
import { Editorial } from './editorial.model';
import { Autor } from './autor.model';
import { Tipo } from './tipo.model';

export interface TextoResponse {
  codt?: number;
  titulo: string;
  resumen?: string;
  isbn?: string;
  edicion?: number;
  fechapub?: string; 
  estado?: number;
  area: Area;
  editorial: Editorial;
  autores: Autor[];
  tipo: Tipo;
  docum?: string;
}

export interface TextoRequest {
  codt?: number;
  titulo: string;
  resumen?: string;
  isbn?: string;
  edicion?: number;
  fechapub?: string;
  coda: number;
  code: number;
  autoresIds: number[];
  codtipo: number;
  docum?: string;
}