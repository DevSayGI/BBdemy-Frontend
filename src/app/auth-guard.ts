import { Injectable } from '@angular/core';
import { CanActivate, Router } from '@angular/router';

@Injectable({
  providedIn: 'root'
})
export class AuthGuard implements CanActivate {

  constructor(private router: Router) {}

  canActivate(): boolean {
    const token = localStorage.getItem('jwt');

    if (!token) {
      this.router.navigate(['/login']);
      return false;
    }

    // Decodificar payload do JWT
    const payload = JSON.parse(atob(token.split('.')[1]));
    const exp = payload.exp; // exp vem em segundos (Unix timestamp)

    // Verificar se já expirou
    const agora = Math.floor(Date.now() / 1000);
    if (exp < agora) {
      localStorage.removeItem('jwt'); // limpar token inválido
      this.router.navigate(['/login']);
      return false;
    }

    return true;
  }
}
