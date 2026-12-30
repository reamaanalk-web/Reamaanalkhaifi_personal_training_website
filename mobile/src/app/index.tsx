// Sends people to the right place: sign-in, or the coach or client tabs.
import { Redirect } from 'expo-router';
import { useAuth } from '../lib/auth';

export default function Index() {
  const { session, me } = useAuth();
  if (!session) return <Redirect href="/sign-in" />;
  if (!me) return <Redirect href="/sign-in" />;
  return <Redirect href={me.role === 'coach' ? '/clients' : '/today'} />;
}
