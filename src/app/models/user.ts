export interface User {
  userId?: number;
  email: string;
  name: string;
  password: string;
  profile: string;
  role: number; // 0 for Project Owner | 1 for Assignee
}
export type SignupRequest = Omit<User, 'userId'>;
