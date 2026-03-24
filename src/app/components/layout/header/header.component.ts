import { Component, EventEmitter, Input, Output } from '@angular/core';
import { DashboardStateService } from '../../../services/dashboard-state.service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-header',
  imports: [CommonModule, FormsModule],
  standalone: true,
  templateUrl: './header.component.html',
  styleUrl: './header.component.css'
})
export class HeaderComponent {
    @Input() title = 'Issue Tracking System';
  @Input() showSearch = false;
  @Input() searchPlaceholder = 'Search issue by summary or description';

  @Output() searchChange = new EventEmitter<string>();

  term = '';

  onTermChange(v: string) {
    this.term = v ?? '';
    this.searchChange.emit(this.term);
  }
}
