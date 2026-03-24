import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map, of, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { Issue } from '../models/issue';

export interface UpdateIssueDto {
  assignee: number;
  createdOn: string;
  lastUpdated: string;
  project: number;
  description: string;
  summary: string;
  priority: string;
  status: string;
  createdBy: number;
  sprint: string;
  storyPoint: number;
  tags: string;
  type: string;
}

@Injectable({ providedIn: 'root' })
export class IssueService {
  private baseUrl = `${environment.issueApiBaseUrl}/api/issues`;

  constructor(private http: HttpClient) {}

  getAll(): Observable<Issue[]> {
    return this.http.get<Issue[] | null>(`${this.baseUrl}`).pipe(
      map((res) => res ?? []),
      catchError((err) => (err.status === 404 ? of([]) : throwError(() => err)))
    );
  }

  getByAssignee(assigneeId: number): Observable<Issue[]> {
    return this.http.get<Issue[] | null>(`${this.baseUrl}/assignee/${assigneeId}`).pipe(
      map((res) => res ?? []),
      catchError((err) => (err.status === 404 ? of([]) : throwError(() => err)))
    );
  }

  getByProject(projectId: number): Observable<Issue[]> {
    return this.http.get<Issue[] | null>(`${this.baseUrl}/projects/${projectId}`).pipe(
      map((res) => res ?? []),
      catchError((err) => (err.status === 404 ? of([]) : throwError(() => err)))
    );
  }

  getById(issueId: number): Observable<Issue> {
    return this.http.get<Issue>(`${this.baseUrl}/${issueId}`);
  }

  create(dto: any): Observable<Issue> {
    return this.http.post<Issue>(`${this.baseUrl}/create`, dto);
  }

  update(issueId: number, dto: any): Observable<Issue> {
    return this.http.put<Issue>(`${this.baseUrl}/${issueId}`, dto);
  }
}
