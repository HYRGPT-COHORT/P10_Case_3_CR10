export type IssuePriority = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
export type IssueStatus = 'TO_DO' | 'IN_PROGRESS' | 'DONE';
export type IssueType = 'BUG' | 'EPIC' | 'STORY' | 'TASK';

export interface Issue {
  id: number;
  createdBy: number;
  createdOn: string;       // yyyy-mm-dd
  description: string;
  priority: IssuePriority;
  project?: number;
  sprint?: string;
  status: IssueStatus;
  summary: string;
  tags?: string;
  type: IssueType;
  assignee?: number;
  lastUpdated?: string;  // yyyy-mm-dd
  storyPoint?: number;
}
