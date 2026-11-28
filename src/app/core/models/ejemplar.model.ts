export interface EjemplarResponse {
  codinv: number;
  disponible: number;
  estado: number;
  codt: number;
  tituloTexto: string;
}

export interface EjemplarRequest {
  codinv: number;
  codt: number;
  codinvAnterior?: number;
}