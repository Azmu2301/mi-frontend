export interface PrestamoRequest {
  codper: number; 
  fini: string; 
  ffin: string;
  tipopres: number;
  ejemplaresCodinv: number[];
}

export interface DetallePrestamoResponse {
  codinv: number;
  titulo: string;
  estado: number; 
}

export interface PrestamoResponse {
  codp: number;
  fecha: string;
  fini: string;
  ffin: string;
  tipopres: number;
  estado: number;
  ci: number; 
  nombreLector: string;
  loginBibliotecario: string;
  detalles?: DetallePrestamoResponse[]; 
}