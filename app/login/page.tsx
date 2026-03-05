import { LoginForm } from '@/components/login-form';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Sign In - NewsFlow',
  description: 'Sign in to your personalized news feed',
};

export default function LoginPage() {
  return <LoginForm />;
}
