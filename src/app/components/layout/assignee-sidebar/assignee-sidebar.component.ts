import { Component, Input } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../../services/auth.service';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-assignee-sidebar',
   standalone: true,
  imports: [CommonModule],
  templateUrl: './assignee-sidebar.component.html',
  styleUrl: './assignee-sidebar.component.css'
})
export class AssigneeSidebarComponent {
    @Input() name = '';
  @Input() email = '';
 
  @Input() issuesAssigned = 0;

@Input() photoUrl?: string | null;

  avatarSrc = '/assignee-img.jpg';

  constructor(private auth: AuthService, private router: Router) {}

  onImgError(e: Event) {
    const img = e.target as HTMLImageElement;
    img.src = '/assignee-img.jpg';
  }

  logout() {
    this.auth.logout?.();
    this.router.navigateByUrl('/login');
  }
}
