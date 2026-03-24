import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { SignupRequest, User } from '../models/user';


@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly baseUrl = 'http://localhost:8082/api/users';

  constructor(private http: HttpClient) {}
  login(body: { email: string; password: string }): Observable<User> {
    return this.http.post<User>(`${this.baseUrl}/login`, body);
  }

  signup(payload: SignupRequest): Observable<void> {
      return this.http.post(
        `${this.baseUrl}/signup`,
        payload,
        {
          headers: new HttpHeaders({ 'Content-Type': 'application/json' }),
          responseType: 'text' //backend returns plain text
        }
      ).pipe(map(() => void 0));
  }
}
