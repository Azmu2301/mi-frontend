import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { AutorService } from '../../../core/services/autor.service';
import { GestionAutoresComponent } from './gestion-autores';

describe('GestionAutores', () => {
  let component: GestionAutoresComponent;
  let fixture: ComponentFixture<GestionAutoresComponent>;
  let autorService: jasmine.SpyObj<AutorService>;

  beforeEach(async () => {
    autorService = jasmine.createSpyObj<AutorService>(
      'AutorService',
      ['listarAutores', 'guardarAutor', 'modificarAutor', 'cambiarEstado']
    );
    autorService.listarAutores.and.returnValue(of([]));

    await TestBed.configureTestingModule({
      imports: [GestionAutoresComponent],
      providers: [{ provide: AutorService, useValue: autorService }]
    })
    .compileComponents();

    fixture = TestBed.createComponent(GestionAutoresComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('filters authors by complete name and status', () => {
    component.autores = [
      { coda: 1, nombre: 'Ana', ap: 'Pérez', am: 'López', genero: 'F', estado: 1 },
      { coda: 2, nombre: 'Luis', ap: 'Pérez', am: 'Díaz', genero: 'M', estado: 0 },
      { coda: 3, nombre: 'Ana María', ap: 'Gómez', am: 'Ruiz', genero: 'F', estado: 0 }
    ];
    component.filtroTexto = 'ana maría gómez';
    component.filtroEstado = 'Bajas';

    component.aplicarFiltros();

    expect(component.autoresFiltrados).toEqual([
      { coda: 3, nombre: 'Ana María', ap: 'Gómez', am: 'Ruiz', genero: 'F', estado: 0 }
    ]);
  });

  it('paginates authors and resets to the first page after filtering', () => {
    component.autores = Array.from({ length: 20 }, (_, index) => ({
      coda: index + 1,
      nombre: `Autor ${index + 1}`,
      ap: 'Apellido',
      am: '',
      genero: 'M',
      estado: 1
    }));

    component.aplicarFiltros();
    component.cambiarPagina(2);
    expect(component.autoresPaginados).toHaveSize(5);

    component.filtroTexto = 'autor 1';
    component.aplicarFiltros();
    expect(component.paginaActual).toBe(1);
    expect(component.autoresPaginados).toHaveSize(11);
  });

  it('requires a non-empty first name before saving', () => {
    component.abrirModalNuevo();
    component.autorActual.nombre = '  ';

    component.guardarCambios();

    expect(component.mensajeValidacion).toBe('El nombre del autor es obligatorio.');
    expect(autorService.guardarAutor).not.toHaveBeenCalled();
  });

  it('requires at least one surname before saving', () => {
    component.abrirModalNuevo();
    component.autorActual.nombre = 'Ana';
    component.autorActual.ap = ' ';
    component.autorActual.am = '';

    component.guardarCambios();

    expect(component.mensajeValidacion).toBe('Ingresa al menos un apellido del autor.');
    expect(autorService.guardarAutor).not.toHaveBeenCalled();
  });

  it('allows saving when either surname is provided', () => {
    autorService.guardarAutor.and.returnValue(of({
      nombre: 'Ana',
      ap: 'Pérez',
      am: '',
      genero: 'F'
    }));
    component.abrirModalNuevo();
    component.autorActual.nombre = 'Ana';
    component.autorActual.ap = ' Pérez ';
    component.autorActual.am = ' ';

    component.guardarCambios();

    expect(autorService.guardarAutor).toHaveBeenCalledWith({
      nombre: 'Ana',
      ap: 'Pérez',
      am: '',
      genero: 'M'
    });
  });
});
