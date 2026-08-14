import ProfileClient from './components/ProfileClient';
import { guardPage } from '@/lib/auth/guard';

export default async function ProfilePage() {
  await guardPage({ returnTo: '/profile' });

  return <ProfileClient />;
}
