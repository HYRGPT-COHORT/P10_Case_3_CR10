import { Component } from '@angular/core';
import { NgForm } from '@angular/forms';
import { AuthService } from '../../../services/auth.service';
import { ProjectService } from '../../../services/project.service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DashboardStateService } from '../../../services/dashboard-state.service';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';

@Component({
  selector: 'app-create-project',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './create-project.component.html',
  styleUrl: './create-project.component.css'
})
export class CreateProjectComponent {
  model = { projectName: '', startDate: '', endDate: '' };
  message = '';
  error = '';
  submitting = false;

  constructor(
    private projectService: ProjectService,
    private dashboardState: DashboardStateService,
    private auth: AuthService,
    private router: Router
  ) {}

  onSubmit(f: NgForm) {
    this.message = '';
    this.error = '';
    if (f.invalid || this.submitting) return;

    const ownerId = Number(this.auth.currentUser?.userId);
    if (!ownerId) {
      this.error = 'Unable to resolve logged-in owner id.';
      return;
    }

    if (this.model.startDate && this.model.endDate && this.model.endDate < this.model.startDate) {
      this.error = 'End Date cannot be earlier than Start Date.';
      return;
    }

    this.submitting = true;

    this.projectService.create({
      projectName: this.model.projectName,
      startDate: this.model.startDate,
      endDate: this.model.endDate,
      projectOwnerId: ownerId,
      userId: ownerId
    })
    .pipe(finalize(() => (this.submitting = false)))
    .subscribe({
      next: () => {
        this.dashboardState.triggerRefresh();  // ✅ sidebar + dashboard refresh
        this.router.navigateByUrl('/owner');  // ✅ no setTimeout needed
      },
      error: (err) => {
        this.error = err?.error?.message || 'Failed to create project.';
      }
    });
  }
}
