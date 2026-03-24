import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import { UserService } from './user.service';
import { User } from '../models/user';

const USER_KEY = 'its_user';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private currentUserSubject = new BehaviorSubject<User | null>(this.loadUser());
  currentUser$ = this.currentUserSubject.asObservable();

  constructor(private userService: UserService) {}

  get currentUser(): User | null {
    return this.currentUserSubject.value;
  }

  get isLoggedIn(): boolean {
    return !!this.currentUser;
  }

  get userId(): number | null {
    const id = this.currentUser?.userId;
    return typeof id === 'number' && id > 0 ? id : null;
  }

  get role(): number | null {
    const r: any = this.currentUser?.role;
    if (typeof r === 'number') return r;
    if (typeof r === 'string' && r.trim() !== '' && !Number.isNaN(Number(r))) return Number(r);
    return null;
  }

  login(email: string, password: string): Observable<User> {
    return this.userService.login({ email, password }).pipe(
      tap((user) => this.setUser(user))
    );
  }

  logout(): void {
    localStorage.removeItem(USER_KEY);
    this.currentUserSubject.next(null);
  }

  private setUser(user: User): void {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    this.currentUserSubject.next(user);
  }

  private loadUser(): User | null {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as User;
    } catch {
      localStorage.removeItem(USER_KEY);
      return null;
    }
  }
}