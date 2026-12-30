export type UserRole = 'admin' | 'worker';

export type ApplicationStatus = 'PENDING' | 'IN PROGRESS' | 'COMPLETED' | 'DELIVERED';

export const APPLICATION_STATUSES: ApplicationStatus[] = [
  'PENDING',
  'IN PROGRESS',
  'COMPLETED',
  'DELIVERED',
];

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Application {
  id: string;
  serial_number?: number | null;
  application_number: string;
  student_name: string;
  aadhaar_last_four: string;
  phone_number: string;
  college_name: string;
  bus_route: string;
  application_date: string;
  remarks: string | null;
  received_by: string | null;
  delivered_to: string | null;
  status: ApplicationStatus;
  created_by: string;
  delivered_by: string | null;
  delivered_at: string | null;
  created_at: string;
  updated_at: string;
  creator?: Pick<Profile, 'id' | 'full_name' | 'email'> | null;
  deliverer?: Pick<Profile, 'id' | 'full_name' | 'email'> | null;
}

export interface ApplicationStatusHistory {
  id: string;
  application_id: string;
  old_status: ApplicationStatus | null;
  new_status: ApplicationStatus;
  changed_by: string;
  note: string | null;
  changed_at: string;
  changer?: Pick<Profile, 'id' | 'full_name' | 'email'> | null;
}
