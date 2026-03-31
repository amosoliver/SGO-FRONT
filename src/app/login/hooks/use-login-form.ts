'use client';

import { startTransition, useState } from 'react';

import { useAuth } from '@/features/auth/providers/auth-provider';

export function useLoginForm() {
  const { login } = useAuth();
  const [credential, setCredential] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      await login(credential, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Nao foi possivel entrar no sistema.');
    } finally {
      startTransition(() => {
        setIsSubmitting(false);
      });
    }
  }

  return {
    credential,
    error,
    isSubmitting,
    password,
    setCredential,
    setPassword,
    handleSubmit,
  };
}
