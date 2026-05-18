import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { loadAuth } from './api';

export default function useRequireAuth() {
  const router = useRouter();
  const [state, setState] = useState({ ready: false, user: null });

  useEffect(() => {
    const { token, user } = loadAuth();
    if (!token) {
      // Send them to login, remembering where they wanted to go
      const next = encodeURIComponent(router.asPath);
      router.replace(`/login?next=${next}`);
      return;
    }
    setState({ ready: true, user });
  }, [router]);

  return state;
}
