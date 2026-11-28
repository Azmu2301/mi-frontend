import { ComponentFixture, TestBed } from '@angular/core/testing';

import { GestionAsignarRoles } from './gestion-asignar-roles';

describe('GestionAsignarRoles', () => {
  let component: GestionAsignarRoles;
  let fixture: ComponentFixture<GestionAsignarRoles>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GestionAsignarRoles]
    })
    .compileComponents();

    fixture = TestBed.createComponent(GestionAsignarRoles);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
