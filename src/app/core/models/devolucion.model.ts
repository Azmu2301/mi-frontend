export interface DevolucionRequest {
  codp: number;
  ejemplaresCodinv: number[];
}

export interface DetalleDevolucionResponse {
  codinv: number;
  titulo: string;
}

export interface DevolucionResponse {
  codd: number;
  fecha: string;
  estado: number;
  loginBibliotecario: string;
  codp: number;
  nombreLector: string;
  detalles?: DetalleDevolucionResponse[];
}