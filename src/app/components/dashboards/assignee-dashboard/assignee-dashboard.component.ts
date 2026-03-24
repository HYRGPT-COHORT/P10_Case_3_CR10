import { Component, OnDestroy, OnInit } from '@angular/core';
import { Subscription } from 'rxjs';

import { AuthService } from '../../../services/auth.service';
import { IssueService } from '../../../services/issue.service';
import { Issue, IssuePriority, IssueStatus } from '../../../models/issue';
import { formatDdMmYyyy } from '../../../shared/date.util';
import { AssigneeSearchService } from '../../../services/assignee-search.service';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { IssueRefreshService } from '../../../services/issue-refresh.service';

type IssueStage = 'DEVELOPMENT' | 'TESTING' | null;
type BoardColumnKey = 'TO_DO' | 'DEVELOPMENT' | 'TESTING' | 'DONE';

type Col = {
  uiKey: BoardColumnKey;
  title: string;
  color: string;
  backend: IssueStatus;
};

@Component({
  selector: 'app-assignee-dashboard',
  imports: [CommonModule, RouterModule],
  standalone: true,
  templateUrl: './assignee-dashboard.component.html',
  styleUrl: './assignee-dashboard.component.css'
})
export class AssigneeDashboardComponent implements OnInit, OnDestroy {
  issues: Issue[] = [];
  filtered: Issue[] = [];
  loading = false;
  error = '';
  private sub?: Subscription;
  private refreshSub?: Subscription;

  cols: Col[] = [
    { uiKey: 'TO_DO',       title: 'TO DO',       color: '#DA291C', backend: 'TO_DO' },
    { uiKey: 'DEVELOPMENT', title: 'DEVELOPMENT', color: '#ED8B00', backend: 'IN_PROGRESS' },
    { uiKey: 'TESTING',     title: 'TESTING',     color: '#007CB0', backend: 'IN_PROGRESS' },
    { uiKey: 'DONE',        title: 'COMPLETED',   color: '#86BC25', backend: 'DONE' }
  ];

  constructor(
    public auth: AuthService,
    private issueService: IssueService,
    private search: AssigneeSearchService,
    private refresh: IssueRefreshService,
    private router: Router
  ) {}

  formatDate = formatDdMmYyyy;

  ngOnInit(): void {
    this.load();
    this.sub = this.search.term$.subscribe((term) => this.applyFilter(term));
    this.refreshSub = this.refresh.refresh$.subscribe(() => this.load());
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
    this.refreshSub?.unsubscribe();
  }

  private load() {
    const userId = this.auth.userId;
    if (!userId) {
      this.error = 'Not logged in (missing userId).';
      return;
    }

    this.loading = true;

    this.issueService.getByAssignee(userId).subscribe({
      next: (i) => {
        this.issues = i ?? [];
        this.applyFilter(this.search.getTermSnapshot());
        this.loading = false;
      },
      error: (err) => {
        this.error = err?.error?.message || 'Failed to load issues.';
        this.loading = false;
      }
    });
  }

  private applyFilter(term: string) {
    const t = (term ?? '').trim();
    if (!t) { this.filtered = [...this.issues]; return; }

    let re: RegExp | null = null;
    try { re = new RegExp(t, 'i'); } catch { re = null; }

    this.filtered = this.issues.filter((i: any) => {
      const hay = `${i.summary ?? ''} ${i.description ?? ''}`;
      return re ? re.test(hay) : hay.toLowerCase().includes(t.toLowerCase());
    });
  }

  private getStageFromIssue(issue: any): IssueStage {
    const tags = String(issue?.tags ?? '').toUpperCase();
    if (tags.includes('STAGE:TESTING')) return 'TESTING';
    if (tags.includes('STAGE:DEVELOPMENT')) return 'DEVELOPMENT';
    return null;
  }

  issuesFor(col: Col) {
    return this.filtered.filter((i: any) => {
      const status = String(i.status ?? '').toUpperCase();
      if (status !== col.backend) return false;

      if (col.backend === 'IN_PROGRESS') {
        const stage = this.getStageFromIssue(i) ?? 'DEVELOPMENT';
        return stage === col.uiKey; // DEVELOPMENT or TESTING
      }

      return true;
    });
  }

  priorityBadgeClass(p: IssuePriority) {
    switch (p) {
      case 'CRITICAL': return 'bg-danger';
      case 'HIGH': return 'bg-warning text-dark';
      case 'MEDIUM': return 'bg-primary';
      case 'LOW': return 'bg-success';
      default: return 'bg-secondary';
    }
  }

  openIssue(i: Issue) {
    this.router.navigate(['/assignee/issues', i.id]);
  }
}