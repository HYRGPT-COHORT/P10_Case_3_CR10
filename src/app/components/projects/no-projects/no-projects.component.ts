import { Component } from '@angular/core';
import { Router } from '@angular/router';

@Component({
  selector: 'app-no-projects',
  imports: [],
    standalone: true,
  templateUrl: './no-projects.component.html',
  styleUrl: './no-projects.component.css'
})
export class NoProjectsComponent {
  constructor(private router: Router) {}
  goCreateProject() { this.router.navigateByUrl('/owner/create-project'); }

}
