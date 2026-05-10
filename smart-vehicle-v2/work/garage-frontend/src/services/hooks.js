import { useState, useEffect, useCallback, useRef } from 'react';

/**
 * Generic data-fetching hook
 * @param {Function} fetchFn  — async function that returns axios response
 * @param {any[]}    deps     — dependency array (re-fetch when these change)
 * @param {object}   options  — { immediate: bool, initialData: any }
 */
export function useFetch(fetchFn, deps = [], options = {}) {
  const { immediate = true, initialData = null } = options;
  const [data, setData]       = useState(initialData);
  const [loading, setLoading] = useState(immediate);
  const [error, setError]     = useState(null);
  const mountedRef            = useRef(true);

  const execute = useCallback(async (...args) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchFn(...args);
      if (mountedRef.current) {
        setData(res.data.data ?? res.data);
        return res.data;
      }
    } catch (err) {
      if (mountedRef.current) {
        setError(err.response?.data?.message || err.message);
      }
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  }, deps);

  useEffect(() => {
    if (immediate) execute();
    return () => { mountedRef.current = false; };
  }, [execute]);

  const refetch = () => execute();
  return { data, loading, error, refetch, setData };
}

/**
 * Mutation hook — for POST / PUT / PATCH / DELETE
 * @param {Function} mutateFn  — async function (data) => axios response
 */
export function useMutation(mutateFn) {
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState(null);
  const [success, setSuccess] = useState(false);

  const mutate = useCallback(async (data) => {
    setLoading(true);
    setError(null);
    setSuccess(false);
    try {
      const res = await mutateFn(data);
      setSuccess(true);
      return { ok: true, data: res.data };
    } catch (err) {
      const msg = err.response?.data?.message || err.message;
      setError(msg);
      return { ok: false, error: msg };
    } finally {
      setLoading(false);
    }
  }, [mutateFn]);

  const reset = () => { setError(null); setSuccess(false); };
  return { mutate, loading, error, success, reset };
}

/**
 * Paginated list hook
 */
export function usePaginated(fetchFn, initialParams = {}) {
  const [page, setPage]       = useState(1);
  const [limit]               = useState(20);
  const [params, setParams]   = useState(initialParams);
  const [data, setData]       = useState([]);
  const [total, setTotal]     = useState(0);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchFn({ ...params, page, limit });
      setData(res.data.data);
      setTotal(res.data.pagination?.total || 0);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [page, params]);

  useEffect(() => { load(); }, [load]);

  return {
    data, total, page, limit, loading,
    setPage,
    setParams: (p) => { setParams(prev => ({ ...prev, ...p })); setPage(1); },
    refetch: load,
    pages: Math.ceil(total / limit),
  };
}
