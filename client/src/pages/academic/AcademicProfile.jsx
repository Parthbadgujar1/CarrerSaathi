import { useAuth } from '../../store/auth.store';
import { StudentManagement } from './StudentManagement';
import { StudentRecord } from './StudentRecord';

/** /academic — staff get Smart Student Management; students get their own read-only academic record. */
export function AcademicProfile() {
  const role = useAuth((s) => s.user?.role);
  return role === 'admin' || role === 'mentor' ? <StudentManagement /> : <StudentRecord />;
}
