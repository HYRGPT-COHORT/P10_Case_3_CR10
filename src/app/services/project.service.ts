import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map, of, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { Project } from '../models/project';
import { Issue } from '../models/issue';

@Injectable({ providedIn: 'root' })
export class ProjectService {
  private baseUrl = `${environment.projectApiBaseUrl}/api/projects`;

  constructor(private http: HttpClient) {}

  /** backend: GET /api/projects (may return 204 => null body) */
  getAll(): Observable<Project[]> {
    return this.http.get<Project[] | null>(`${this.baseUrl}`).pipe(
      map((res) => res ?? []),
      catchError((err) => (err.status === 404 ? of([]) : throwError(() => err)))
    );
  }

  /** backend has no /owner/{id}; filter client-side */
  getByOwner(ownerId: number): Observable<Project[]> {
    return this.getAll().pipe(
      map((projects) => projects.filter(p => Number(p.projectOwnerId) === Number(ownerId)))
    );
  }

  /** backend: POST /api/projects (createproject is blank) */
  create(project: {
    projectName: string;
    startDate: string;
    endDate: string;
    projectOwnerId: number;
    userId: number; // if your backend needs it, keep it
  }): Observable<Project> {
    return this.http.post<Project>(`${this.baseUrl}`, project);
  }

  /** backend: GET /api/projects/{projectId}/issues (may return 204 => null body) */
  getIssues(projectId: number): Observable<Issue[]> {
    return this.http.get<Issue[] | null>(`${this.baseUrl}/${projectId}/issues`).pipe(
      map((res) => res ?? []),
      catchError((err) => (err.status === 404 ? of([]) : throwError(() => err)))
    );
  }
}
