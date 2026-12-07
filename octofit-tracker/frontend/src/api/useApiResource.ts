import { useEffect, useState } from 'react';
import { getJson } from './client.js';

export function useApiResource<T>(path: string) {
  const [data, setData] = useState<T>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let current = true;
    setLoading(true);
    setError('');
    getJson<T>(path)
      .then((result) => { if (current) setData(result); })
      .catch((cause: unknown) => {
        if (current) setError(cause instanceof Error ? cause.message : 'Unable to load data');
      })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [path, revision]);

  return { data, loading, error, reload: () => setRevision((value) => value + 1) };
}