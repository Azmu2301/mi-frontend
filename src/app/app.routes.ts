import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { MainLayoutComponent } from './layout/main-layout/main-layout.component';
import { ListaUsuariosComponent } from './features/usuarios/lista-usuarios/lista-usuarios';
import { GestionAreasComponent } from './features/libros/gestion-areas/gestion-areas';
import { GestionEditorialesComponent } from './features/libros/gestion-editoriales/gestion-editoriales';
import { GestionTiposComponent } from './features/libros/gestion-tipos/gestion-tipos';
import { GestionAutoresComponent } from './features/libros/gestion-autores/gestion-autores';
import { GestionTextosComponent } from './features/libros/gestion-textos/gestion-textos';
import { GestionEjemplaresComponent } from './features/libros/gestion-ejemplares/gestion-ejemplares';
import { GestionPrestamosComponent } from './features/libros/gestion-prestamos/gestion-prestamos';
import { GestionDevolucionesComponent } from './features/libros/gestion-devoluciones/gestion-devoluciones';
import { GestionAnularDevolucionesComponent } from './features/libros/gestion-anular-devoluciones/gestion-anular-devoluciones';
import { GestionRolesComponent } from './features/seguridad/gestion-roles/gestion-roles';
import { GestionMenusComponent } from './features/seguridad/gestion-menus/gestion-menus';
import { GestionAsignarProcesosComponent } from './features/seguridad/gestion-asignar-procesos/gestion-asignar-procesos';
import { GestionAsignarMenusComponent } from './features/seguridad/gestion-asignar-menus/gestion-asignar-menus';
import { GestionAsignarRolesComponent } from './features/seguridad/gestion-asignar-roles/gestion-asignar-roles';
import { BusquedaEjemplaresComponent } from './features/inicio/busqueda-ejemplares/busqueda-ejemplares';
import { BienvenidoComponent } from './features/inicio/bienvenido-sistema/bienvenido';

export const routes: Routes = [
  {
    path: '',
    component: MainLayoutComponent,
    children: [
      {
        path: '',
        redirectTo: 'bienvenido',
        pathMatch: 'full',
      },
      {
        path: 'bienvenido',
        component: BienvenidoComponent,
      },
      {
        path: 'busqueda-ejemplares/lista',
        component: BusquedaEjemplaresComponent,
      },
      {
        path: 'usuarios/lista',
        component: ListaUsuariosComponent,
        canActivate: [authGuard],
      },
      {
        path: 'areas/lista',
        component: GestionAreasComponent,
        canActivate: [authGuard],
      },
      {
        path: 'editoriales/lista',
        component: GestionEditorialesComponent,
        canActivate: [authGuard],
      },
      {
        path: 'tipos/lista',
        component: GestionTiposComponent,
        canActivate: [authGuard],
      },
      {
        path: 'autores/lista',
        component: GestionAutoresComponent,
        canActivate: [authGuard],
      },
      {
        path: 'textos/lista',
        component: GestionTextosComponent,
        canActivate: [authGuard],
      },
      {
        path: 'ejemplares/lista',
        component: GestionEjemplaresComponent,
        canActivate: [authGuard],
      },
      {
        path: 'prestamos/lista',
        component: GestionPrestamosComponent,
        canActivate: [authGuard],
      },
      {
        path: 'devoluciones/lista',
        component: GestionDevolucionesComponent,
        canActivate: [authGuard],
      },
      {
        path: 'anular-devoluciones/lista',
        component: GestionAnularDevolucionesComponent,
        canActivate: [authGuard],
      },
      {
        path: 'roles/lista',
        component: GestionRolesComponent,
        canActivate: [authGuard],
      },
      {
        path: 'menus/lista',
        component: GestionMenusComponent,
        canActivate: [authGuard],
      },
      {
        path: 'asignar-procesos/lista',
        component: GestionAsignarProcesosComponent,
        canActivate: [authGuard],
      },
      {
        path: 'asignar-menus/lista',
        component: GestionAsignarMenusComponent,
        canActivate: [authGuard],
      },
      {
        path: 'asignar-roles/lista',
        component: GestionAsignarRolesComponent,
        canActivate: [authGuard],
      },
    ],
  },
  {
    path: '**',
    redirectTo: 'bienvenido',
  },
];