import { useCallback, useEffect, useMemo, useState } from "react";
export function createUseLiveQuery(database) {
    return function useLiveQuery(mapFn, query = {}, initialRows = []) {
        const [hydrated, setHydrated] = useState(false);
        const [result, setResult] = useState(() => ({
            docs: initialRows.map((r) => r.doc).filter((r) => !!r),
            rows: initialRows,
        }));
        const queryString = useMemo(() => JSON.stringify(query), [query]);
        const mapFnString = useMemo(() => mapFn.toString(), [mapFn]);
        useEffect(() => {
            setHydrated(false);
        }, [mapFnString, queryString]);
        const refreshRows = useCallback(async () => {
            const res = await database.query(mapFn, { ...query, includeDocs: true });
            database.logger.Debug().Str("dbname", database.name).Uint64("rows", res.rows.length).Msg("Refreshing live query");
            setResult(res);
            setHydrated(true);
        }, [database, mapFnString, queryString]);
        useEffect(() => {
            database.logger.Debug().Str("dbname", database.name).Msg("Initializing live query subscription");
            const unsubscribe = database.subscribe(refreshRows);
            return () => {
                unsubscribe();
            };
        }, [database, refreshRows]);
        useEffect(() => {
            refreshRows();
        }, [database, queryString, mapFnString]);
        return { ...result, hydrated };
    };
}
//# sourceMappingURL=use-live-query.js.map