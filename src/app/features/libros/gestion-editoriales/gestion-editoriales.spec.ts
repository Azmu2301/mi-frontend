import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { EditorialService } from '../../../core/services/editorial.service';
import { GestionEditorialesComponent } from './gestion-editoriales';

describe('GestionEditoriales', () => {
  let component: GestionEditorialesComponent;
  let fixture: ComponentFixture<GestionEditorialesComponent>;
  let editorialService: jasmine.SpyObj<EditorialService>;

  beforeEach(async () => {
    editorialService = jasmine.createSpyObj<EditorialService>(
      'EditorialService',
      ['listarEditoriales', 'guardarEditorial', 'modificarEditorial', 'cambiarEstado']
    );
    editorialService.listarEditoriales.and.returnValue(of([]));

    await TestBed.configureTestingModule({
      imports: [GestionEditorialesComponent],
      providers: [{ provide: EditorialService, useValue: editorialService }]
    })
    .compileComponents();

    fixture = TestBed.createComponent(GestionEditorialesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('filters editorials by name and status', () => {
    component.editoriales = [
      { code: 1, nombre: 'Alfa', estado: 1 },
      { code: 2, nombre: 'Beta', estado: 0 },
      { code: 3, nombre: 'Alfa Press', estado: 0 }
    ];
    component.filtroTexto = 'alfa';
    component.filtroEstado = 'Bajas';

    component.aplicarFiltros();

    expect(component.editorialesFiltradas).toEqual([{ code: 3, nombre: 'Alfa Press', estado: 0 }]);
  });

  it('paginates filtered editorials and resets to the first page after filtering', () => {
    component.editoriales = Array.from({ length: 20 }, (_, index) => ({
      code: index + 1,
      nombre: `Editorial ${index + 1}`,
      estado: 1
    }));

    component.aplicarFiltros();
    component.cambiarPagina(2);
    expect(component.editorialesPaginadas).toHaveSize(5);

    component.filtroTexto = 'editorial 1';
    component.aplicarFiltros();
    expect(component.paginaActual).toBe(1);
    expect(component.editorialesPaginadas).toHaveSize(11);
  });

  it('requires a non-empty name before saving', () => {
    component.abrirModalNuevo();
    component.editorialActual.nombre = '  ';

    component.guardarCambios();

    expect(component.mensajeValidacion).toBe('El nombre de la editorial es obligatorio.');
    expect(editorialService.guardarEditorial).not.toHaveBeenCalled();
  });
});
