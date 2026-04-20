
export type Pathway = 'Business and Entrepreneurship' | 'Engineering' | 'Social Sciences' | 'Health Sciences' | 'Sports Sciences';
export type Session = 'Morning' | 'Afternoon';
export type Sex = 'Male' | 'Female' | 'Other';

export interface StudentRecord {
  lrn: string;
  last_name: string;
  first_name: string;
  middle_name: string;
  extension: string;
  sex: Sex;
  gpa: number;
  pathway: Pathway;
  session: Session;
  contact_number: string;
  email_address: string;
}

export interface ApiResponse<T> {
  status: 'success' | 'error';
  data?: T;
  message?: string;
}

export interface LogEntry {
  timestamp: string;
  user: string;
  action: string;
  details: string;
}
