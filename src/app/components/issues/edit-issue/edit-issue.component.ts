import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, NgForm } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { forkJoin } from 'rxjs';

import { AuthService } from '../../../services/auth.service';
import { ProjectService } from '../../../services/project.service';
import { IssueService, UpdateIssueDto } from '../../../services/issue.service';
import { UserApiService } from '../../../services/user-api.service';
import { DashboardStateService } from '../../../services/dashboard-state.service';
import { Project } from '../../../models/project';
import { User } from '../../../models/user';
import { IssuePriority, IssueStatus, IssueType, Issue } from '../../../models/issue';

type IssueStage = 'DEVELOPMENT' | 'TESTING' | null;

@Component({
  selector: 'app-edit-issue',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './edit-issue.component.html',
  styleUrl: './edit-issue.component.css'
})
export class EditIssueComponent implements OnInit {
  projects: Project[] = [];
  assignees: User[] = [];

  priorities: IssuePriority[] = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];
  statuses: IssueStatus[] = ['TO_DO', 'IN_PROGRESS', 'DONE'];
  types: IssueType[] = ['BUG', 'EPIC', 'STORY', 'TASK'];

  issueId!: number;
  loading = false;
  submitting = false;

  message = '';
  error = '';

  private originalIssue?: Issue;

  model = {
    projectId: null as number | null,
    summary: '',
    description: '',
    priority: 'MEDIUM' as IssuePriority,
    status: 'TO_DO' as IssueStatus,
    type: 'TASK' as IssueType,
    assigneeId: null as number | null,
    sprint: '',
    tags: '',
    storyPoints: 1
  };

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private auth: AuthService,
    private projectService: ProjectService,
    private userApi: UserApiService,
    private issueService: IssueService,
    private dashboardState: DashboardStateService
  ) {}

  ngOnInit(): void {
    this.issueId = Number(this.route.snapshot.paramMap.get('issueId'));
    if (!this.issueId) {
      this.error = 'Invalid issue id.';
      return;
    }

    this.loading = true;

    forkJoin({
      issue: this.issueService.getById(this.issueId),
      projects: this.projectService.getByOwner(Number(this.auth.currentUser?.userId)),
      assignees: this.userApi.getByRole(1)
    }).subscribe({
      next: ({ issue, projects, assignees }) => {
        this.originalIssue = issue;
        this.projects = projects ?? [];
        this.assignees = assignees ?? [];

        this.model.projectId = (issue as any).projectId ?? null;
        this.model.summary = (issue as any).summary ?? '';
        this.model.description = (issue as any).description ?? '';
        this.model.priority = (issue as any).priority ?? 'MEDIUM';
        this.model.status = (issue as any).status ?? 'TO_DO';
        this.model.type = (issue as any).type ?? 'TASK';
        this.model.assigneeId = (issue as any).assigneeId ?? (issue as any).assignee ?? null;
        this.model.sprint = (issue as any).sprint ?? '';
        this.model.tags = (issue as any).tags ?? '';
        this.model.storyPoints = Number((issue as any).storyPoints ?? (issue as any).storyPoint ?? 1);

        this.loading = false;
      },
      error: () => {
        this.error = 'Failed to load issue.';
        this.loading = false;
      }
    });
  }

  private normalizeTagsForStage(existingTags: string, backend: IssueStatus, stage: IssueStage): string {
    const parts = String(existingTags ?? '')
      .split(',')
      .map(s => s.trim())
      .filter(Boolean)
      .filter(t => !t.toUpperCase().startsWith('STAGE:'));

    if (backend === 'IN_PROGRESS') {
      const st: IssueStage = stage ?? 'DEVELOPMENT';
      parts.push(`STAGE:${st}`);
    }

    return parts.join(', ');
  }

  onReset(f: NgForm) {
    this.message = '';
    this.error = '';
    if (!this.originalIssue) return;

    const issue: any = this.originalIssue;
    this.model.projectId = issue.projectId ?? null;
    this.model.summary = issue.summary ?? '';
    this.model.description = issue.description ?? '';
    this.model.priority = issue.priority ?? 'MEDIUM';
    this.model.status = issue.status ?? 'TO_DO';
    this.model.type = issue.type ?? 'TASK';
    this.model.assigneeId = issue.assigneeId ?? issue.assignee ?? null;
    this.model.sprint = issue.sprint ?? '';
    this.model.tags = issue.tags ?? '';
    this.model.storyPoints = Number(issue.storyPoints ?? issue.storyPoint ?? 1);

    f.form.markAsPristine();
  }

  onSubmit(f: NgForm) {
    this.message = '';
    this.error = '';
    if (f.invalid || this.submitting) return;

    const ownerId = Number(this.auth.currentUser?.userId);
    if (!ownerId) {
      this.error = 'Unable to resolve logged-in owner id.';
      return;
    }
    if (!this.model.projectId || !this.model.assigneeId) {
      this.error = 'Project and Assignee are required.';
      return;
    }
    if (Number(this.model.storyPoints) <= 0) {
      this.error = 'Story Point must be a positive integer.';
      return;
    }

    const sprintNum = Number(this.model.sprint);
    if (!this.model.sprint || Number.isNaN(sprintNum) || sprintNum <= 0 || !Number.isInteger(sprintNum)) {
      this.error = 'Sprint must be a positive integer.';
      return;
    }

    const today = new Date().toISOString().slice(0, 10);

    // Keep tags consistent: if IN_PROGRESS ensure stage exists; else remove stage tags
    const tags = this.normalizeTagsForStage(this.model.tags || '', this.model.status, null);

    const dto: UpdateIssueDto = {
      assignee: Number(this.model.assigneeId),
      createdOn: (this.originalIssue as any)?.createdOn?.slice?.(0, 10) || today,
      lastUpdated: today,
      project: Number(this.model.projectId),
      description: this.model.description,
      summary: this.model.summary,
      priority: this.model.priority,
      status: this.model.status,
      createdBy: ownerId,
      sprint: String(this.model.sprint),
      storyPoint: Number(this.model.storyPoints),
      tags,
      type: this.model.type
    };

    this.submitting = true;

    this.issueService.update(this.issueId, dto).subscribe({
      next: () => {
        this.submitting = false;
        this.message = 'Issue updated successfully.';
        this.dashboardState.triggerRefresh();
        setTimeout(() => this.router.navigateByUrl('/owner'), 800);
      },
      error: (err) => {
        this.submitting = false;
        this.error = err?.error?.message || 'Failed to update issue.';
      }
    });
  }
}