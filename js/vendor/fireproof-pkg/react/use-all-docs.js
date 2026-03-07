import { useCallback, useEffect, useMemo, useRef, useState } from "react";
export function createUseAllDocs(database) {
    return function useAllDocs(query = {}) {
        const [hydrated, setHydrated] = useState(false);
        const [result, setResult] = useState({
            docs: [],
        });
        const queryString = useMemo(() => JSON.stringify(query), [query]);
        const requestIdRef = useRef(0);
        useEffect(() => {
            setHydrated(false);
            requestIdRef.current += 1;
        }, [queryString]);
        const refreshRows = useCallback(async () => {
            const myReq = ++requestIdRef.current;
            const res = await database.allDocs(query);
            if (myReq === requestIdRef.current) {
                setResult({
                    ...res,
                    docs: res.rows.map((r) => r.value),
                });
                setHydrated(true);
            }
        }, [database, query, queryString]);
        useEffect(() => {
            refreshRows();
            const unsubscribe = database.subscribe(refreshRows);
            return () => {
                unsubscribe();
            };
        }, [database, refreshRows]);
        return { ...result, hydrated };
    };
}
//# sourceMappingURL=use-all-docs.js.map