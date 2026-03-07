import { useCallback, useEffect, useMemo, useRef, useState } from "react";
export function createUseChanges(database) {
    return function useChanges(since = [], opts = {}) {
        const [hydrated, setHydrated] = useState(false);
        const [result, setResult] = useState({
            docs: [],
        });
        const queryString = useMemo(() => JSON.stringify(opts), [opts]);
        const sinceString = useMemo(() => JSON.stringify(since), [since]);
        const requestIdRef = useRef(0);
        useEffect(() => {
            setHydrated(false);
            requestIdRef.current += 1;
        }, [sinceString, queryString]);
        const refreshRows = useCallback(async () => {
            const myReq = ++requestIdRef.current;
            const res = await database.changes(since, opts);
            if (myReq === requestIdRef.current) {
                setResult({ ...res, docs: res.rows.map((r) => r.value) });
                setHydrated(true);
            }
        }, [database, since, opts, sinceString, queryString]);
        useEffect(() => {
            refreshRows();
            return database.subscribe(refreshRows);
        }, [refreshRows]);
        return { ...result, hydrated };
    };
}
//# sourceMappingURL=use-changes.js.map