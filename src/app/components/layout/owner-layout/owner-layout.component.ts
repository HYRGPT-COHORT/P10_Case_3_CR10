import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterOutlet, NavigationEnd } from '@angular/router';
import { catchError, filter, forkJoin, of, Subscription } from 'rxjs';
import { SidebarComponent } from '../sidebar/sidebar.component';
import { HeaderComponent } from '../header/header.component';
import { AuthService } from '../../../services/auth.service';
import { ProjectService } from '../../../services/project.service';
import { IssueService } from '../../../services/issue.service';
import { DashboardStateService } from '../../../services/dashboard-state.service';

@Component({
  selector: 'app-owner-layout',
  standalone: true,
  imports: [CommonModule, RouterOutlet, SidebarComponent, HeaderComponent],
  templateUrl: './owner-layout.component.html',
  styleUrl: './owner-layout.component.css'
})
export class OwnerLayoutComponent implements OnInit, OnDestroy {
   name = '';
  email = '';
  photoUrl = '';
  projectsCount = 0;
  issuesCount = 0;

  private navSub?: Subscription;
  private refreshSub?: Subscription;

  constructor(
    public auth: AuthService,
    private projectService: ProjectService,
    private issueService: IssueService,
    private dashboardState: DashboardStateService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.setProfile();
    this.loadStats();

    //refresh sidebar stats immediately after create
    this.refreshSub = this.dashboardState.refresh$.subscribe(() => this.loadStats());

    // (optional) keep this if you want refresh on /owner navigation too
    this.navSub = this.router.events
      .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
      .subscribe((event) => {
        if (event.urlAfterRedirects.startsWith('/owner')) {
          this.loadStats();
        }
      });
  }

  ngOnDestroy(): void {
    this.navSub?.unsubscribe();
    this.refreshSub?.unsubscribe();
  }

  private setProfile(): void {
    const user = this.auth.currentUser;
    this.name = user?.name ?? '';
    this.email = user?.email ?? '';
    this.photoUrl = user?.profile ?? '';
  }

  private getOwnerId(): number | null {
    const user = this.auth.currentUser;
    const id = user?.userId ?? null;
    return id ? Number(id) : null;
  }

  private loadStats(): void {
  const ownerId = this.getOwnerId();
  if (!ownerId) {
    this.projectsCount = 0;
    this.issuesCount = 0;
    return;
  }

  this.projectService.getByOwner(ownerId).pipe(
    catchError(() => of([]))
  ).subscribe((projects) => {
    this.projectsCount = projects.length;

    if (projects.length === 0) {
      this.issuesCount = 0;
      return;
    }

    const calls = projects.map(p =>
      this.issueService.getByProject(p.projectId).pipe(catchError(() => of([])))
    );

    forkJoin(calls).subscribe((issuesByProject) => {
      this.issuesCount = issuesByProject.flat().length;
    });
  });
}
}