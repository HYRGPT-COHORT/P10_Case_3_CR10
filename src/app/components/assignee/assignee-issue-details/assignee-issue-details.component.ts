import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';

import { AuthService } from '../../../services/auth.service';
import { IssueService, UpdateIssueDto } from '../../../services/issue.service';
import { Issue, IssueStatus } from '../../../models/issue';
import { IssueRefreshService } from '../../../services/issue-refresh.service';
import { formatDdMmYyyy } from '../../../shared/date.util';
import { CommonModule } from '@angular/common';

type IssueStage = 'DEVELOPMENT' | 'TESTING' | null;
type StatusUiKey = 'TO_DO' | 'DEVELOPMENT' | 'TESTING' | 'DONE';

interface StatusOption {
  key: StatusUiKey;       // unique in UI
  label: string;
  backend: IssueStatus;   // DB value
  stage: IssueStage;      // persisted via tags when backend=IN_PROGRESS
}

@Component({
  selector: 'app-assignee-issue-details',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './assignee-issue-details.component.html',
  styleUrl: './assignee-issue-details.component.css'
})
export class AssigneeIssueDetailsComponent implements OnInit {
  issue?: Issue;
  loading = false;
  saving = false;
  error = '';
  success = '';

  selectedStatusKey?: StatusUiKey;
  private originalStatusKey?: StatusUiKey;

  dirty = false;

  statusOptions: StatusOption[] = [
    { key: 'TO_DO',       label: 'TO DO',       backend: 'TO_DO',       stage: null },
    { key: 'DEVELOPMENT', label: 'DEVELOPMENT', backend: 'IN_PROGRESS', stage: 'DEVELOPMENT' },
    { key: 'TESTING',     label: 'TESTING',     backend: 'IN_PROGRESS', stage: 'TESTING' },
    { key: 'DONE',        label: 'COMPLETED',   backend: 'DONE',        stage: null }
  ];

  formatDate = formatDdMmYyyy;

  get storyPointsValue(): number {
    const i: any = this.issue;
    return Number(i?.storyPoints ?? i?.storyPoint ?? i?.story_points ?? 0);
  }

  get tagsDisplay(): string {
    const i: any = this.issue;
    return String(i?.tags ?? '');
  }

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private auth: AuthService,
    private issueService: IssueService,
    private refresh: IssueRefreshService
  ) {}

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('issueId'));
    if (!id) { this.error = 'Invalid issue id.'; return; }

    this.loading = true;
    this.issueService.getById(id).subscribe({
      next: (i) => {
        const assigneeId = (i as any).assigneeId ?? (i as any).assignee ?? null;
        if (assigneeId && this.auth.currentUser?.userId && assigneeId !== this.auth.currentUser.userId) {
          this.error = 'You are not allowed to update this issue.';
          this.loading = false;
          return;
        }

        this.issue = i;

        const tags = String((i as any)?.tags ?? '');
        this.originalStatusKey = this.mapIssueToUiKey(i.status, tags);
        this.selectedStatusKey = this.originalStatusKey;

        this.dirty = false;
        this.loading = false;
      },
      error: (err) => {
        this.error = err?.error?.message || 'Failed to load issue.';
        this.loading = false;
      }
    });
  }

  onStatusKeyChange(k: StatusUiKey) {
    this.selectedStatusKey = k;
    this.success = '';
    this.error = '';
    this.dirty = !!this.issue && k !== this.originalStatusKey;
  }

  saveUpdates() {
    if (!this.issue || !this.selectedStatusKey || !this.dirty) return;

    const opt = this.statusOptions.find(o => o.key === this.selectedStatusKey);
    if (!opt) return;

    this.saving = true;
    this.error = '';
    this.success = '';

    const anyIssue: any = this.issue as any;
    const updatedTags = this.normalizeTagsForStage(anyIssue?.tags ?? '', opt.backend, opt.stage);

    const dto = this.buildDtoForStatusUpdate(this.issue, opt.backend, updatedTags);

    this.issueService.update(this.issue.id, dto).subscribe({
      next: (updated) => {
        this.issue = updated ?? { ...this.issue!, status: opt.backend, tags: updatedTags } as any;

        // keep what the user picked in the UI
        this.originalStatusKey = this.selectedStatusKey;
        this.dirty = false;

        this.success = 'Status updated successfully.';
        this.saving = false;

        this.refresh.emit();
      },
      error: (err) => {
        this.error = err?.error?.message || 'Failed to update status.';
        this.saving = false;
      }
    });
  }

  backToDashboard() {
    this.router.navigateByUrl('/assignee/dashboards');
  }

  private mapIssueToUiKey(status: IssueStatus, tags: string): StatusUiKey {
    if (status === 'TO_DO') return 'TO_DO';
    if (status === 'DONE') return 'DONE';

    // IN_PROGRESS: decide DEV vs TEST by tags; default to DEVELOPMENT
    const t = String(tags ?? '').toUpperCase();
    if (t.includes('STAGE:TESTING')) return 'TESTING';
    if (t.includes('STAGE:DEVELOPMENT')) return 'DEVELOPMENT';
    return 'DEVELOPMENT';
  }

  private normalizeTagsForStage(existingTags: string, backend: IssueStatus, stage: IssueStage): string {
    const parts = String(existingTags ?? '')
      .split(',')
      .map(s => s.trim())
      .filter(Boolean)
      .filter(t => !t.toUpperCase().startsWith('STAGE:')); // remove prior stage

    if (backend === 'IN_PROGRESS') {
      const st: IssueStage = stage ?? 'DEVELOPMENT';
      parts.push(`STAGE:${st}`);
    }

    return parts.join(', ');
  }

  private buildDtoForStatusUpdate(issue: Issue, newStatus: IssueStatus, newTags: string): UpdateIssueDto {
    const anyIssue = issue as any;

    const createdOn = this.toYyyyMmDd(anyIssue.createdOn ?? anyIssue.created_on);
    const lastUpdated = this.toYyyyMmDd(new Date());

    return {
      assignee: Number(anyIssue.assigneeId ?? anyIssue.assignee ?? 0),
      createdOn,
      lastUpdated,
      project: Number(anyIssue.projectId ?? anyIssue.project_id ?? 0),
      description: String(anyIssue.description ?? ''),
      summary: String(anyIssue.summary ?? ''),
      priority: String(anyIssue.priority ?? 'MEDIUM'),
      status: newStatus,
      createdBy: Number(anyIssue.createdBy ?? anyIssue.created_by ?? 0),
      sprint: String(anyIssue.sprint ?? ''),
      storyPoint: Number(anyIssue.storyPoints ?? anyIssue.storyPoint ?? anyIssue.story_points ?? 0),
      tags: String(newTags ?? ''),
      type: String(anyIssue.type ?? 'TASK')
    };
  }

  private toYyyyMmDd(d: any): string {
    const dt = d instanceof Date ? d : new Date(d);
    if (Number.isNaN(dt.getTime())) {
      const t = new Date();
      return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
    }
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
  }
}