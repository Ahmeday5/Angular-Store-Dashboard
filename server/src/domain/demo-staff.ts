import { StaffRole } from '../../../contract/api';

interface DemoStaff {
  username: string;
  password: string;
  name: string;
  role: StaffRole;
}

/** Public on purpose, so anyone can try the admin area. They only reach the visitor's own copy. */
export const DEMO_STAFF: readonly DemoStaff[] = [
  { username: 'admin', password: 'demo-admin', name: 'Emily Johnson', role: 'admin' },
  { username: 'staff', password: 'demo-staff', name: 'Michael Williams', role: 'staff' },
];
