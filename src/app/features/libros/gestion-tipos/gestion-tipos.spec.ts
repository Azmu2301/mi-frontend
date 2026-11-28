import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { TipoService } from '../../../core/services/tipo.service';
import { GestionTiposComponent } from './gestion-tipos';

describe('GestionTipos', () => {
  let component: GestionTiposComponent;
  let fixture: ComponentFixture<GestionTiposComponent>;
  let tipoService: jasmine.SpyObj<TipoService>;

  beforeEach(async () => {
    tipoService = jasmine.createSpyObj<TipoService>(
      'TipoService',
      ['listarTipos', 'guardarTipo', 'modificarTipo', 'cambiarEstado']
    );
    tipoService.listarTipos.and.returnValue(of([]));

    await TestBed.configureTestingModule({
      imports: [GestionTiposComponent],
      providers: [{ provide: TipoService, useValue: tipoService }]
    })
    .compileComponents();

    fixture = TestBed.createComponent(GestionTiposComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('filters types by name and status', () => {
    component.tipos = [
      { codtipo: 1, nombre: 'Libro', estado: 1, sw: 1 },
      { codtipo: 2, nombre: 'Revista', estado: 0, sw: 0 },
      { codtipo: 3, nombre: 'Libro digital', estado: 0, sw: 1 }
    ];
    component.filtroTexto = 'libro';
    component.filtroEstado = 'Bajas';

    component.aplicarFiltros();

    expect(component.tiposFiltrados).toEqual([{ codtipo: 3, nombre: 'Libro digital', estado: 0, sw: 1 }]);
  });

  it('paginates filtered types and resets to the first page after filtering', () => {
    component.tipos = Array.from({ length: 20 }, (_, index) => ({
      codtipo: index + 1,
      nombre: `Tipo ${index + 1}`,
      estado: 1,
      sw: 0
    }));

    component.aplicarFiltros();
    component.cambiarPagina(2);
    expect(component.tiposPaginados).toHaveSize(5);

    component.filtroTexto = 'tipo 1';
    component.aplicarFiltros();
    expect(component.paginaActual).toBe(1);
    expect(component.tiposPaginados).toHaveSize(11);
  });

  it('converts the document checkbox to the numeric service value', () => {
    tipoService.guardarTipo.and.returnValue(of({ nombre: 'E-book', sw: 1 }));
    component.abrirModalNuevo();
    component.tipoActual.nombre = 'E-book';
    component.conDocumentoCheck = true;

    component.guardarCambios();

    expect(tipoService.guardarTipo).toHaveBeenCalledWith({ nombre: 'E-book', sw: 1 });
  });

  it('requires a non-empty name before saving', () => {
    component.abrirModalNuevo();
    component.tipoActual.nombre = '  ';

    component.guardarCambios();

    expect(component.mensajeValidacion).toBe('El nombre del tipo es obligatorio.');
    expect(tipoService.guardarTipo).not.toHaveBeenCalled();
  });
});
