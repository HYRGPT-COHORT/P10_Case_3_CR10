  import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { NgIf, NgFor } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { UserService } from '../../services/user.service';
import { SignupRequest } from '../../models/user';

@Component({
  selector: 'app-signup',
  standalone: true,
  imports: [ReactiveFormsModule, NgIf, NgFor, RouterLink],
  templateUrl: './signup.component.html',
  styleUrl: './signup.component.css'
})
export class SignupComponent {
  submitting = false;
  serverError = '';
  form: FormGroup;

  roles = [
    { label: 'Project Owner', value: 0 },
    { label: 'Assignee', value: 1 }
  ];

  constructor(
    private fb: FormBuilder,
    private userService: UserService,
    private router: Router
  ) {
    this.form = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(2)]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      profile: ['', [Validators.required, Validators.pattern(/^https?:\/\/.+/i)]],
      role: [null as number | null, [Validators.required]] // holds 0/1
    });
  }

  isInvalid(controlName: string): boolean {
    const c = this.form.get(controlName);
    return !!c && c.invalid && (c.touched || c.dirty);
  }

  submit(): void {
    this.serverError = '';
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting = true;

    const payload = this.form.getRawValue() as SignupRequest; // role is number because [ngValue]
    this.userService.signup(payload).subscribe({
      next: () => {
        this.submitting = false;
        this.router.navigate(['/login']);
      },
      error: (err) => {
        this.submitting = false;
        this.serverError = err?.error?.message || 'Signup failed. Try again.';
      }
    });
  }
}
