import { Routes , RouterModule } from '@angular/router';
import { SignupComponent } from './components/signup/signup.component';
import { LoginComponent } from './components/login/login.component';
import { OwnerLayoutComponent } from './components/layout/owner-layout/owner-layout.component';
import { AssigneeLayoutComponent } from './components/layout/assignee-layout/assignee-layout.component';

import { ProjectOwnerDashboardComponent } from './components/dashboards/project-owner-dashboard/project-owner-dashboard.component';
import { AssigneeDashboardComponent } from './components/dashboards/assignee-dashboard/assignee-dashboard.component';

import { CreateProjectComponent } from './components/projects/create-project/create-project.component';
import { CreateIssueComponent } from './components/issues/create-issue/create-issue.component';
import { EditIssueComponent } from './components/issues/edit-issue/edit-issue.component';
import { AssigneeIssueDetailsComponent } from './components/assignee/assignee-issue-details/assignee-issue-details.component';



import { AuthGuard } from './guards/auth.guard';
import { RoleGuard } from './guards/role.guard';


export const routes: Routes = [

 { path: '', redirectTo: 'signup', pathMatch: 'full' },
  { path: 'signup', component: SignupComponent },
  { path: 'login', component: LoginComponent }, 
  {path: 'owner',
    component: OwnerLayoutComponent,
    canActivate: [AuthGuard, RoleGuard],
    data: { roles: [0] },
    children: [
      { path: '', component: ProjectOwnerDashboardComponent },
      { path: 'create-project', component: CreateProjectComponent },
      { path: 'create-issue', component: CreateIssueComponent },
      { path: 'issues/:issueId/edit', component: EditIssueComponent }
    ]
},
{
    path: 'assignee',
    component: AssigneeLayoutComponent,
    canActivate: [AuthGuard, RoleGuard],
    data: { roles: [1] },
    children: [
     { path: 'dashboards', component: AssigneeDashboardComponent },
    { path: 'issues/:issueId', component: AssigneeIssueDetailsComponent },
    { path: '', redirectTo: 'dashboards', pathMatch: 'full' }
    ]
  },


];

