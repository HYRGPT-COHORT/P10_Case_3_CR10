import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { catchError, forkJoin, of, Subscription } from 'rxjs';

import { AuthService } from '../../../services/auth.service';
import { ProjectService } from '../../../services/project.service';
import { UserApiService } from '../../../services/user-api.service';
import { DashboardStateService } from '../../../services/dashboard-state.service';
import { IssueService } from '../../../services/issue.service';

import { Project } from '../../../models/project';
import { Issue, IssueStatus } from '../../../models/issue';

import { NoProjectsComponent } from '../../projects/no-projects/no-projects.component';

type IssueStage = 'DEVELOPMENT' | 'TESTING' | null;
type BoardColumnKey = 'TO_DO' | 'DEVELOPMENT' | 'TESTING' | 'DONE';

type BoardCol = {
  uiKey: BoardColumnKey;
  backend: IssueStatus;
  title: string;
  color: string;
};

interface IssueView extends Issue {
  assigneeName?: string;
}

@Component({
  selector: 'app-project-owner-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, NoProjectsComponent],
  templateUrl: './project-owner-dashboard.component.html',
  styleUrl: './project-owner-dashboard.component.css'
})
export class ProjectOwnerDashboardComponent implements OnInit, OnDestroy {
  loading = false;
  loadError = '';

  projects: Project[] = [];
  allIssues: IssueView[] = [];
  filteredIssues: IssueView[] = [];

  selectedProjectId: number | null = null;
  selectedAssigneeId = 'ALL';
  selectedPriority = 'ALL';
  searchTerm = '';

  ownerName = '';
  ownerEmail = '';
  ownerPhotoUrl = '';
  startDateLabel = '-';
  endDateLabel = '-';

  assigneeOptions: Array<{ id: string; name: string }> = [];
  priorityOptions: string[] = ['ALL', 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];

  board: BoardCol[] = [
    { uiKey: 'TO_DO',       backend: 'TO_DO',       title: 'TO DO',       color: '#dc3545' },
    { uiKey: 'DEVELOPMENT', backend: 'IN_PROGRESS', title: 'DEVELOPMENT', color: '#ffc107' },
    { uiKey: 'TESTING',     backend: 'IN_PROGRESS', title: 'TESTING',     color: '#fd7e14' },
    { uiKey: 'DONE',        backend: 'DONE',        title: 'DONE',        color: '#0d6efd' }
  ];

  private refreshSubscription?: Subscription;

  constructor(
    private projectService: ProjectService,
    private issueService: IssueService,
    private userApi: UserApiService,
    private dashboardState: DashboardStateService,
    public auth: AuthService
  ) {}

  ngOnInit(): void {
    const user: any = this.auth?.currentUser;
    this.ownerName = user?.name ?? '';
    this.ownerEmail = user?.email ?? '';
    this.ownerPhotoUrl = user?.profile ?? '';

    this.loadDashboard();

    this.refreshSubscription = this.dashboardState.refresh$.subscribe(() => {
      this.loadDashboard();
    });
  }

  ngOnDestroy(): void {
    this.refreshSubscription?.unsubscribe();
  }

  private getOwnerUserId(): number | null {
    const u: any = this.auth?.currentUser;
    const id = u?.userId ?? u?.user_id ?? u?.id ?? null;
    return id ? Number(id) : null;
  }

  /** Always render a 1-letter avatar (no images). */
  avatarLetter(name: unknown): string {
    const s = String(name ?? '').trim();
    if (!s) return 'U';
    const ch = s[0] ?? 'U';
    return ch.toUpperCase();
  }

  loadDashboard(): void {
    const ownerId = this.getOwnerUserId();
    if (!ownerId) {
      this.loadError = 'Unable to resolve logged-in owner id.';
      return;
    }

    this.loading = true;
    this.loadError = '';
    this.ownerName = (this.auth?.currentUser as any)?.name ?? '';

    this.projectService.getByOwner(ownerId).pipe(
      catchError(() => of([] as Project[]))
    ).subscribe({
      next: (projects) => {
        this.projects = projects ?? [];

        if (this.projects.length === 0) {
          this.selectedProjectId = null;
          this.startDateLabel = '-';
          this.endDateLabel = '-';
          this.allIssues = [];
          this.filteredIssues = [];
          this.buildAssigneeOptions();
          this.applyFilters();
          this.loading = false;
          return;
        }

        const stillValid =
          this.selectedProjectId != null &&
          this.projects.some(p => Number((p as any).projectId) === Number(this.selectedProjectId));

        this.selectedProjectId = stillValid
          ? this.selectedProjectId
          : (this.projects[0].projectId ?? null);

        this.syncProjectMeta();

        const calls = this.projects.map(p =>
          this.issueService.getByProject(p.projectId).pipe(catchError(() => of([] as Issue[])))
        );

        forkJoin(calls).subscribe({
          next: (issuesByProject) => {
            const issues = issuesByProject.flat();
            this.loadAssigneeDetails(issues);
          },
          error: () => {
            this.loadError = 'Failed to load issues.';
            this.loading = false;
          }
        });
      },
      error: () => {
        this.loadError = 'Failed to load projects.';
        this.loading = false;
      }
    });
  }

  private loadAssigneeDetails(issues: Issue[]): void {
    const assigneeIds: number[] = Array.from(
      new Set(
        issues
          .map((i: any) => Number(i.assignee))
          .filter((id) => Number.isFinite(id) && id > 0)
      )
    );

    if (assigneeIds.length === 0) {
      this.allIssues = issues.map(i => ({
        ...i,
        assigneeName: String((i as any).assigneeName ?? '').trim() || 'Unassigned'
      }));
      this.buildAssigneeOptions();
      this.applyFilters();
      this.loading = false;
      return;
    }

    const unwrap = (resp: any) => {
      let x = resp;
      for (let k = 0; k < 4; k++) {
        if (x == null) return null;
        if (Array.isArray(x)) return x[0] ?? null;
        x = x?.data ?? x?.result ?? x?.user ?? x?.payload ?? x;
        if (x === resp) break;
      }
      return x ?? null;
    };

    const toId = (u: any) =>
      Number(u?.userId ?? u?.id ?? u?.user_id ?? u?.userid ?? u?.userID ?? u?.UserId);

    const toName = (u: any) => {
      const fullA = [u?.firstName, u?.lastName].filter(Boolean).join(' ').trim();
      const fullB = [u?.givenName, u?.surname].filter(Boolean).join(' ').trim();
      const v =
        (u?.name ?? u?.fullName ?? u?.displayName ?? u?.userName ?? u?.username ?? fullA ?? fullB ?? '') as string;

      const cleaned = String(v || '').trim();
      if (cleaned) return cleaned;

      const email = String(u?.email ?? '').trim();
      if (email.includes('@')) return email.split('@')[0];

      return '';
    };

    forkJoin(
      assigneeIds.map(id =>
        this.userApi.getById(id).pipe(catchError(() => of(null)))
      )
    ).subscribe({
      next: (raw) => {
        const users = raw.map(unwrap).filter((u: any) => u != null);

        const userMap = new Map<number, any>();
        for (const u of users) {
          const id = toId(u);
          if (Number.isFinite(id) && id > 0) userMap.set(id, u);
        }

        this.allIssues = issues.map((issue: any) => {
          const assigneeId = Number(issue.assignee);
          const user = Number.isFinite(assigneeId) ? userMap.get(assigneeId) : undefined;

          const backendName = String(issue.assigneeName ?? '').trim();

          if (!user) {
            return {
              ...issue,
              assigneeName: backendName || (assigneeId > 0 ? `User #${assigneeId}` : 'Unassigned')
            };
          }

          const name = toName(user) || backendName || `User #${assigneeId}`;
          return { ...issue, assigneeName: name };
        });

        this.buildAssigneeOptions();
        this.applyFilters();
        this.loading = false;
      },
      error: () => {
        this.allIssues = issues.map(i => ({ ...i } as any));
        this.buildAssigneeOptions();
        this.applyFilters();
        this.loading = false;
      }
    });
  }

  onProjectChange(project: number | null): void {
    this.selectedProjectId = project == null ? null : Number(project);
    this.syncProjectMeta();
    this.buildAssigneeOptions();
    this.applyFilters();
  }

  onAssigneeFilterChange(value: string): void {
    this.selectedAssigneeId = value || 'ALL';
    this.applyFilters();
  }

  onPriorityFilterChange(value: string): void {
    this.selectedPriority = value || 'ALL';
    this.applyFilters();
  }

  onSearchChange(term: string): void {
    this.searchTerm = term ?? '';
    this.applyFilters();
  }

  private getStageFromIssue(issue: any): IssueStage {
    const tags = String(issue?.tags ?? '').toUpperCase();
    if (tags.includes('STAGE:TESTING')) return 'TESTING';
    if (tags.includes('STAGE:DEVELOPMENT')) return 'DEVELOPMENT';
    return null;
  }

  issuesFor(col: BoardCol): IssueView[] {
    return this.filteredIssues.filter((i: any) => {
      const status = String(i.status ?? '').toUpperCase();
      if (status !== col.backend) return false;

      if (col.backend === 'IN_PROGRESS') {
        const stage = this.getStageFromIssue(i) ?? 'DEVELOPMENT';
        return stage === col.uiKey;
      }

      return true;
    });
  }

  formatDate(value: string | Date | null | undefined): string {
    if (!value) return '-';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return String(value);
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const yyyy = d.getFullYear();
    return `${dd}-${mm}-${yyyy}`;
  }

  priorityBadgeClass(priority: unknown): string {
    const p = String(priority ?? '').toUpperCase();
    if (p === 'CRITICAL') return 'bg-danger';
    if (p === 'HIGH') return 'bg-warning text-dark';
    if (p === 'MEDIUM') return 'bg-primary';
    if (p === 'LOW') return 'bg-success';
    return 'bg-secondary';
  }

  private applySearch(list: IssueView[], term: string): IssueView[] {
    const t = (term ?? '').trim();
    if (!t) return list;

    let re: RegExp | null = null;
    try { re = new RegExp(t, 'i'); } catch { re = null; }

    return list.filter((i: any) => {
      const hay = `${i.summary ?? ''} ${i.description ?? ''}`;
      return re ? re.test(hay) : hay.toLowerCase().includes(t.toLowerCase());
    });
  }

  private applyFilters(): void {
    let list = [...this.allIssues];

    if (this.selectedProjectId != null) {
      list = list.filter((i: any) => Number(i.project) === Number(this.selectedProjectId));
    }

    if (this.selectedAssigneeId !== 'ALL') {
      const sel = Number(this.selectedAssigneeId);
      list = list.filter((i: any) => Number(i.assignee) === sel);
    }

    if (this.selectedPriority !== 'ALL') {
      list = list.filter((i: any) => String(i.priority).toUpperCase() === this.selectedPriority);
    }

    list = this.applySearch(list, this.searchTerm);
    this.filteredIssues = list;
  }

  private buildAssigneeOptions(): void {
    const projectIssues = this.selectedProjectId != null
      ? this.allIssues.filter((i: any) => Number(i.project) === Number(this.selectedProjectId))
      : this.allIssues;

    const bestNameById = new Map<string, string>();

    for (const i of projectIssues) {
      const idNum = Number((i as any).assignee);
      if (!Number.isFinite(idNum) || idNum <= 0) continue;

      const key = String(idNum);
      const candidate = String((i as any).assigneeName ?? '').trim();

      if (!bestNameById.has(key)) {
        bestNameById.set(key, candidate || `User #${key}`);
      } else {
        const current = bestNameById.get(key) || '';
        if (current.startsWith('User #') && candidate) bestNameById.set(key, candidate);
      }
    }

    this.assigneeOptions = Array.from(bestNameById.entries())
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  private syncProjectMeta(): void {
    const selected = this.projects.find(
      (p: any) => Number(p.projectId) === Number(this.selectedProjectId)
    );

    this.startDateLabel = selected ? this.formatDate((selected as any).startDate) : '-';
    this.endDateLabel = selected ? this.formatDate((selected as any).endDate) : '-';
  }
}