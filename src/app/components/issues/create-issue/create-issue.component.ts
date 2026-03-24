import { Component, OnInit } from '@angular/core';
import { NgForm } from '@angular/forms';
import { AuthService } from '../../../services/auth.service';
import { ProjectService } from '../../../services/project.service';
import { IssueService } from '../../../services/issue.service';
import { UserApiService } from '../../../services/user-api.service';
import { Project } from '../../../models/project';
import { IssuePriority, IssueStatus, IssueType } from '../../../models/issue';
import { User } from '../../../models/user';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { catchError, finalize, of } from 'rxjs';

type IssueStage = 'DEVELOPMENT' | 'TESTING' | null;

@Component({
  selector: 'app-create-issue',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './create-issue.component.html',
  styleUrl: './create-issue.component.css'
})
export class CreateIssueComponent implements OnInit {
  projects: Project[] = [];
  assignees: User[] = [];

  priorities: IssuePriority[] = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];
  statuses: IssueStatus[] = ['TO_DO', 'IN_PROGRESS', 'DONE'];
  types: IssueType[] = ['BUG', 'EPIC', 'STORY', 'TASK'];

  submitting = false;
  message = '';
  error = '';

  model = {
    projectId: null as number | null,
    summary: '',
    description: '',
    priority: 'MEDIUM' as IssuePriority,
    status: 'TO_DO' as IssueStatus,
    type: 'TASK' as IssueType,
    assigneeId: null as number | null,
    storyPoints: 0,
    sprint: '',
    tags: ''
  };

  constructor(
    private auth: AuthService,
    private projectService: ProjectService,
    private userApi: UserApiService,
    private issueService: IssueService
  ) {}

  ngOnInit(): void {
    const ownerId = Number(this.auth.currentUser?.userId);

    this.projectService.getByOwner(ownerId).pipe(
      finalize(() => {})
    ).subscribe(p => {
      this.projects = p ?? [];
      this.model.projectId = this.projects[0]?.projectId ?? null;
    });

    this.userApi.getByRole(1).pipe(catchError(() => of([]))).subscribe(u => {
      this.assignees = u ?? [];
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
      this.error = 'Please select Project and Assignee.';
      return;
    }

    const today = new Date().toISOString().slice(0, 10);
    this.submitting = true;

    // If created as IN_PROGRESS and user didn’t specify stage, default to DEVELOPMENT
    const tags = this.normalizeTagsForStage(this.model.tags || '', this.model.status, null);

    this.issueService.create({
      project: this.model.projectId,
      summary: this.model.summary,
      description: this.model.description,
      priority: this.model.priority,
      status: this.model.status,
      type: this.model.type,
      assignee: this.model.assigneeId,
      storyPoint: this.model.storyPoints,
      sprint: this.model.sprint || '',
      tags,
      createdBy: ownerId,
      createdOn: today,
      lastUpdated: today
    })
    .pipe(finalize(() => (this.submitting = false)))
    .subscribe({
      next: () => {
        this.message = 'Issue created successfully.';
        f.resetForm();
        this.model.projectId = this.projects[0]?.projectId ?? null;
        this.model.priority = 'MEDIUM';
        this.model.status = 'TO_DO';
        this.model.type = 'TASK';
        this.model.storyPoints = 0;
        this.model.sprint = '';
        this.model.tags = '';
        this.model.assigneeId = null;
      },
      error: (err) => {
        this.error = err?.error?.message || 'Failed to create issue.';
      }
    });
  }
}