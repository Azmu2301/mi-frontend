import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-bienvenido',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './bienvenido.html',
  styleUrl: './bienvenido.css',
})
export class BienvenidoComponent {
  readonly servicios = [
    {
      icono: 'bi-book-half',
      titulo: 'Préstamo en sala y domicilio',
      descripcion: 'Acceso a colección bibliográfica física organizada por áreas académicas, autores y editoriales.',
    },
    {
      icono: 'bi-file-earmark-pdf-fill',
      titulo: 'Repositorio digital',
      descripcion: 'Consulta abierta en línea de textos, tesis y material digital en formato PDF sin necesidad de iniciar sesión.',
    },
    {
      icono: 'bi-search',
      titulo: 'Catálogo en línea',
      descripcion: 'Búsqueda rápida por título, autor, área, editorial o tipo de material desde cualquier dispositivo.',
    },
  ];

  readonly horarios = [
    { dias: 'Lunes a Viernes', hora: '08:00 – 20:00 (horario continuo)' },
    { dias: 'Sábados', hora: '08:30 – 12:30' },
    { dias: 'Domingos y feriados', hora: 'Cerrado (acceso digital 24/7)' },
  ];
}