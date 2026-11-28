import { ComponentFixture, TestBed } from '@angular/core/testing';

import { GestionAnularDevoluciones } from './gestion-anular-devoluciones';

describe('GestionAnularDevoluciones', () => {
  let component: GestionAnularDevoluciones;
  let fixture: ComponentFixture<GestionAnularDevoluciones>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GestionAnularDevoluciones]
    })
    .compileComponents();

    fixture = TestBed.createComponent(GestionAnularDevoluciones);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
