import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs/internal/BehaviorSubject';

@Injectable({
  providedIn: 'root'
})
export class AssigneeSearchService {

  private readonly _term$ = new BehaviorSubject<string>('');
  readonly term$ = this._term$.asObservable();

  setTerm(term: string) {
    this._term$.next(term ?? '');
  }

  getTermSnapshot(): string {
    return this._term$.value;
  }
}
