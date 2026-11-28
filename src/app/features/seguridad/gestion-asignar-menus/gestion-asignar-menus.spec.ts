import { ComponentFixture, TestBed } from '@angular/core/testing';

import { GestionAsignarMenus } from './gestion-asignar-menus';

describe('GestionAsignarMenus', () => {
  let component: GestionAsignarMenus;
  let fixture: ComponentFixture<GestionAsignarMenus>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GestionAsignarMenus]
    })
    .compileComponents();

    fixture = TestBed.createComponent(GestionAsignarMenus);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
