export interface Usuario {
  login: string;
  estado?: number;
  codper?: number;
  nombreCompleto: string;
}

export interface UsuarioAccesoDTO {
  codper?: number;
  login: string;
  password?: string;
}