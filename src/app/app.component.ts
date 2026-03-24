import { Component } from '@angular/core';
import { RouterOutlet , Router} from '@angular/router';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent {
  title = 'issue-tracking-system';

   constructor(public router: Router) {}

  get showAuthShell(): boolean {
    const url = (this.router.url || '').toLowerCase();
    return (
      url === '/' ||
      url.startsWith('/login') ||
      url.startsWith('/signup') ||
      url.startsWith('/register')
    );
  }
  
}
