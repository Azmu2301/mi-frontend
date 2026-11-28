import { ComponentFixture, TestBed } from '@angular/core/testing';

import { GestionAsignarProcesos } from './gestion-asignar-procesos';

describe('GestionAsignarProcesos', () => {
  let component: GestionAsignarProcesos;
  let fixture: ComponentFixture<GestionAsignarProcesos>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GestionAsignarProcesos]
    })
    .compileComponents();

    fixture = TestBed.createComponent(GestionAsignarProcesos);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
