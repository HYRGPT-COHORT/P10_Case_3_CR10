import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, NgForm } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { User } from '../../models/user';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css'
})
export class LoginComponent {
  model = { email: '', password: '' };
  error = '';
  submitted = false;

  constructor(private auth: AuthService, private router: Router) {}

  onSubmit(f: NgForm) {
    this.submitted = true;
    this.error = '';
    if (f.invalid) return;

    this.auth.login(this.model.email, this.model.password).subscribe({
      next: (user: User) => {
        const role = typeof user.role === 'string' ? Number(user.role) : user.role;
        const target = role === 0 ? '/owner' : role === 1 ? '/assignee' : '/login';
        this.router.navigateByUrl(target);
      },
      error: () => {
        this.error = 'Invalid credentials. Please try again.';
      }
    });
  }
}
