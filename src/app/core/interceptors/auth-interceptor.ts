import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject, Injector } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from '../services/auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  const injector = inject(Injector);

  const baseUrl = environment.apiUrl.replace(/\/+$/, '');
  const token = localStorage.getItem('token');
  const esApiPropia = req.url.startsWith(baseUrl);
  const esLogin = req.url.includes('/auth/login');

  const requestFinal =
    token && esApiPropia && !esLogin
      ? req.clone({
          setHeaders: {
            Authorization: `Bearer ${token}`,
          },
        })
      : req;

  return next(requestFinal).pipe(
    catchError((error: unknown) => {
      const esError401 = error instanceof HttpErrorResponse && error.status === 401;
      const sesionActiva = Boolean(token) && Boolean(localStorage.getItem('token'));

      if (esError401 && esApiPropia && !esLogin && sesionActiva) {
        const authService = injector.get(AuthService);
        authService.logout();
        router.navigate(['/']);
      }

      return throwError(() => error);
    })
  );
};