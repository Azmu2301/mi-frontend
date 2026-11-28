export interface PersonaListadoDTO {
  codper: number;
  apellidosNombres: string; 
  estado: number;           
  tipoPersonal: string;
  login?: string;
  tieneAcceso: boolean;
  foto?: string;     
}

export interface PersonaRegistroDTO {
  cedula?: number;
  nombre: string;
  ap?: string;
  am?: string;
  genero: string;
  tipoPersonal: string;
  telefonos: string[];
}

export interface PersonaRegistroRespuesta {
  codper: number;
  message: string;
}

export interface UsuarioAccesoDTO {
  codper: number;
  login: string;
  password?: string; 
}