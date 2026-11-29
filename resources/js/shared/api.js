import { useEffect, useState } from 'react';

let token = document.querySelector('meta[name="csrf-token"]').content;

export async function api(path, method = 'GET', data) {
    const response = await fetch('/api' + path, {
        method,
        headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'X-CSRF-TOKEN': token },
        body: data === undefined ? undefined : JSON.stringify(data),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(Object.values(result.errors ?? {}).flat()[0] ?? result.message ?? 'Something went wrong.');
    if (result.token) token = result.token;
    return result;
}

export function useData(path, version = 0, pollMs = 0) {
    const [state, setState] = useState(null);
    useEffect(() => {
        if (!path) return;
        let active = true;
        let timer;
        async function load() {
            try {
                const data = await api(path);
                if (active) setState({ path, version, data, error: '', loading: false });
            } catch (error) {
                if (active) setState({ path, version, data: null, error: error.message, loading: false });
            } finally {
                if (active && pollMs) timer = setTimeout(load, pollMs);
            }
        }
        load();
        return () => { active = false; clearTimeout(timer); };
    }, [path, version, pollMs]);
    return state?.path === path && state.version === version
        ? state : { data: null, error: '', loading: Boolean(path) };
}
