export interface BusquedaEjemplar {
  codt: number;
  titulo: string;
  autores: string;
  editorial: string;
  fechaPub: string;
  area: string;
  tipo: string;
  docum?: string;
  tieneDigital: boolean;
}

export interface CatalogoItem {
  id: number;
  nombre: string;
}