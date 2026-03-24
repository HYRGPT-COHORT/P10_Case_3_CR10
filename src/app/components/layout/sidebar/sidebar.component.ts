import { Component, Input } from '@angular/core';
import { Router ,RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../../services/auth.service';

@Component({
  selector: 'app-sidebar',
  imports: [RouterLink, RouterLinkActive],
      standalone: true,
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.css'
})
export class SidebarComponent {
  @Input() name = '';
  @Input() email = '';
  @Input() photoUrl = '';
  @Input() projectsCount = 0;
  @Input() issuesCount = 0;

  avatarSrc = '/owner-img.avif';

  constructor(private auth: AuthService, private router: Router) {}

  onImgError(e: Event): void {
    const img = e.target as HTMLImageElement;
    img.src = '/owner-img.avif';
  }

  logout(): void {
    this.auth.logout();
    this.router.navigateByUrl('/login');
  }

}
