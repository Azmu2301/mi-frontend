import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { AreaService } from '../../../core/services/area.service';
import { GestionAreasComponent } from './gestion-areas';

describe('GestionAreas', () => {
  let component: GestionAreasComponent;
  let fixture: ComponentFixture<GestionAreasComponent>;
  let areaService: jasmine.SpyObj<AreaService>;

  beforeEach(async () => {
    areaService = jasmine.createSpyObj<AreaService>(
      'AreaService',
      ['listarAreas', 'guardarArea', 'modificarArea', 'cambiarEstado']
    );
    areaService.listarAreas.and.returnValue(of([]));

    await TestBed.configureTestingModule({
      imports: [GestionAreasComponent],
      providers: [{ provide: AreaService, useValue: areaService }]
    })
    .compileComponents();

    fixture = TestBed.createComponent(GestionAreasComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('filters areas by name and status', () => {
    component.areas = [
      { coda: 1, nombre: 'Ciencias', estado: 1 },
      { coda: 2, nombre: 'Literatura', estado: 0 },
      { coda: 3, nombre: 'Ciencias Aplicadas', estado: 0 }
    ];
    component.filtroTexto = 'ciencias';
    component.filtroEstado = 'Bajas';

    component.aplicarFiltros();

    expect(component.areasFiltradas).toEqual([{ coda: 3, nombre: 'Ciencias Aplicadas', estado: 0 }]);
  });

  it('paginates filtered areas and resets to the first page after filtering', () => {
    component.areas = Array.from({ length: 20 }, (_, index) => ({
      coda: index + 1,
      nombre: `Área ${index + 1}`,
      estado: 1
    }));

    component.aplicarFiltros();
    component.cambiarPagina(2);
    expect(component.areasPaginadas).toHaveSize(5);

    component.filtroTexto = 'área 1';
    component.aplicarFiltros();
    expect(component.paginaActual).toBe(1);
    expect(component.areasPaginadas).toHaveSize(11);
  });

  it('requires a non-empty name before saving', () => {
    component.abrirModalNuevo();
    component.areaActual.nombre = '  ';

    component.guardarCambios();

    expect(component.mensajeValidacion).toBe('El nombre del área es obligatorio.');
    expect(areaService.guardarArea).not.toHaveBeenCalled();
  });

  it('shows the backend duplicate-name message when creating an area', () => {
    const mensaje = 'Ya existe un Área con este nombre.';
    areaService.guardarArea.and.returnValue(
      throwError(() => ({ status: 409, error: { message: mensaje } }))
    );
    component.abrirModalNuevo();
    component.areaActual.nombre = 'Literatura';

    component.guardarCambios();

    expect(component.mensajeValidacion).toBe(mensaje);
    expect(component.guardando).toBeFalse();
  });

  it('shows the backend duplicate-name detail when modifying an area', () => {
    const mensaje = 'Ya existe otra Área con este nombre.';
    areaService.modificarArea.and.returnValue(
      throwError(() => ({ status: 409, error: { detail: mensaje } }))
    );
    component.abrirModalModificar({ coda: 1, nombre: 'Literatura', estado: 1 });
    component.areaActual.nombre = 'Historia';

    component.guardarCambios();

    expect(component.mensajeValidacion).toBe(mensaje);
    expect(component.guardando).toBeFalse();
  });

  it('shows a duplicate-name message when the conflict response has no body', () => {
    areaService.guardarArea.and.returnValue(throwError(() => ({ status: 409, error: null })));
    component.abrirModalNuevo();
    component.areaActual.nombre = 'Literatura';

    component.guardarCambios();

    expect(component.mensajeValidacion).toBe('Ya existe un área con ese nombre.');
  });

});
