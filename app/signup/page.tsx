import { SignupForm } from '@/components/signup-form';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Sign Up - NewsFlow',
  description: 'Create your news feed account',
};

export default function SignupPage() {
  return <SignupForm />;
}
