import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { IssuePriority } from '../models/issue';

@Injectable({
  providedIn: 'root'
})
export class DashboardStateService {

 private searchSubject = new BehaviorSubject<string>('');
  search$ = this.searchSubject.asObservable();

  private assigneeSubject = new BehaviorSubject<number | 'ALL'>('ALL');
  assignee$ = this.assigneeSubject.asObservable();

  private prioritySubject = new BehaviorSubject<IssuePriority | 'ALL'>('ALL');
  priority$ = this.prioritySubject.asObservable();

   private refreshTokenSubject = new BehaviorSubject<number>(0);
  readonly refresh$ = this.refreshTokenSubject.asObservable();

  setSearch(text: string) { this.searchSubject.next(text ?? ''); }
  setAssignee(id: number | 'ALL') { this.assigneeSubject.next(id); }
  setPriority(p: IssuePriority | 'ALL') { this.prioritySubject.next(p); }

  resetFilters() {
    this.assigneeSubject.next('ALL');
    this.prioritySubject.next('ALL');
  }

  triggerRefresh() {
        this.refreshTokenSubject.next(this.refreshTokenSubject.value + 1);
  }
}
