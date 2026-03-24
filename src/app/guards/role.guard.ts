import { Injectable } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivate, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Injectable({ providedIn: 'root' })
export class RoleGuard implements CanActivate {
  constructor(private auth: AuthService, private router: Router) {}

  canActivate(route: ActivatedRouteSnapshot, state: RouterStateSnapshot): boolean | UrlTree {
    if (!this.auth.isLoggedIn) {
      return this.router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
    }

    const roleNum = this.auth.role; // 0 or 1
    if (roleNum === null) return this.router.parseUrl('/login');

    const roleName = roleNum === 0 ? 'ProjectOwner' : roleNum === 1 ? 'Assignee' : null;

    const allowed = route.data['roles'] as Array<number | string> | undefined;
    if (!allowed) return true;

    const ok =
      allowed.includes(roleNum) ||
      (roleName !== null && allowed.includes(roleName));

    if (ok) return true;

    return this.router.parseUrl(roleNum === 0 ? '/owner' : '/assignee');
  }
}