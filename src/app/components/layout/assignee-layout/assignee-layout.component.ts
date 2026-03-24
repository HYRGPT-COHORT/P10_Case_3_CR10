import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { HeaderComponent } from '../header/header.component';
import { AuthService } from '../../../services/auth.service';
import { IssueService } from '../../../services/issue.service';
import { AssigneeSidebarComponent } from '../assignee-sidebar/assignee-sidebar.component';
import { AssigneeSearchService } from '../../../services/assignee-search.service';

@Component({
  selector: 'app-assignee-layout',
  standalone: true,
  imports: [CommonModule, RouterOutlet, AssigneeSidebarComponent, HeaderComponent],
  templateUrl: './assignee-layout.component.html',
  styleUrl: './assignee-layout.component.css'
})
export class AssigneeLayoutComponent implements OnInit {
  issuesAssigned = 0;

  constructor(
    public auth: AuthService,
    private issueService: IssueService,
    private search: AssigneeSearchService
  ) {}

  resolvePhotoUrl(profile?: string | null): string {
    const DEFAULT = '/assignee-img.jpg';
    const raw = (profile ?? '').trim();
    if (!raw) return DEFAULT;

    if (raw.startsWith('http://') || raw.startsWith('https://')) return raw;

    const p = raw.replace(/\\/g, '/');

    if (p.startsWith('assets/')) return '/' + p.substring('assets/'.length);
    if (p.startsWith('/assets/')) return '/' + p.substring('/assets/'.length);

    if (p.toLowerCase().startsWith('public/')) return '/' + p.substring('public/'.length);

    if (/^[a-zA-Z]:\//.test(p)) {
      const lower = p.toLowerCase();
      const pubIdx = lower.lastIndexOf('/public/');
      if (pubIdx >= 0) return '/' + p.substring(pubIdx + '/public/'.length);
      return '/' + p.substring(p.lastIndexOf('/') + 1);
    }

    if (p.startsWith('/')) return p;

    return '/' + p;
  }

  ngOnInit(): void {
    const userId = this.auth.userId; //number | null (not undefined)
    if (!userId) {
      this.issuesAssigned = 0;
      return;
    }

    this.issueService.getByAssignee(userId).subscribe({
      next: (issues) => (this.issuesAssigned = (issues ?? []).length),
      error: () => (this.issuesAssigned = 0)
    });
  }

  onSearchChange(term: string) {
    this.search.setTerm(term);
  }
}