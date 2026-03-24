import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { catchError, map, Observable, of, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { User } from '../models/user';

@Injectable({
  providedIn: 'root'
})
export class UserApiService {

    private baseUrl = `${environment.apiBaseUrl}/api/users`;

  constructor(private http: HttpClient) {}

  
  login(email: string, password: string): Observable<User> {
    return this.http.post<User>(`${this.baseUrl}/login`, { email, password });
  }

  getById(userId: number): Observable<User> {
    return this.http.get<User>(`${this.baseUrl}/${userId}`);
  }
  getAll(): Observable<User[]> {
    return this.http.get<User[] | null>(`${this.baseUrl}`).pipe(
      map(res => res ?? []),
      catchError((err) => (err.status === 404 ? of([]) : throwError(() => err)))
    );
  }
  getByRole(role: number): Observable<User[]> {
    return this.getAll().pipe(
      map(users => users.filter(u => {
        const anyU: any = u as any;
        const roleValue =
          anyU.role ?? anyU.roleId ?? anyU.userRole ?? anyU.user_role ?? anyU.userType ?? anyU.user_type;
        return Number(roleValue) === Number(role);
      })),
      catchError(() => of([]))
    );
  }

}
