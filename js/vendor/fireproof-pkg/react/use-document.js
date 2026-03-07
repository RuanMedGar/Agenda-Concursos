import { useCallback, useEffect, useMemo, useState, useRef } from "react";
import { deepClone } from "@fireproof/core-runtime";
export function createUseDocument(database) {
    return function useDocument(initialDocOrFn) {
        const updateHappenedRef = useRef(false);
        const [hydrated, setHydrated] = useState(false);
        let initialDoc;
        if (typeof initialDocOrFn === "function") {
            initialDoc = initialDocOrFn();
        }
        else {
            initialDoc = initialDocOrFn ?? {};
        }
        const originalInitialDoc = useMemo(() => deepClone({ ...initialDoc }), []);
        const [doc, setDoc] = useState(initialDoc);
        const requestIdRef = useRef(0);
        const initialDocId = initialDoc._id;
        const initialDocIdString = useMemo(() => String(initialDocId ?? ""), [initialDocId]);
        const prevDocIdRef = useRef(doc._id);
        useEffect(() => {
            setHydrated(false);
            requestIdRef.current += 1;
        }, [initialDocIdString]);
        useEffect(() => {
            if (initialDocId !== prevDocIdRef.current) {
                prevDocIdRef.current = initialDocId;
                setDoc(initialDoc);
            }
        }, [initialDocId]);
        const refresh = useCallback(async () => {
            const myReq = ++requestIdRef.current;
            const currentDocId = doc._id;
            if (currentDocId) {
                try {
                    const gotDoc = await database.get(currentDocId);
                    if (myReq === requestIdRef.current && gotDoc._id === currentDocId) {
                        setDoc(gotDoc);
                        setHydrated(true);
                    }
                }
                catch {
                    if (myReq === requestIdRef.current) {
                        setDoc(initialDoc);
                        setHydrated(true);
                    }
                }
            }
            else {
                if (myReq === requestIdRef.current) {
                    setDoc(initialDoc);
                    setHydrated(true);
                }
            }
        }, [doc._id]);
        const save = useCallback(async (existingDoc) => {
            updateHappenedRef.current = false;
            const toSave = existingDoc ?? doc;
            const res = await database.put(toSave);
            if (!updateHappenedRef.current && !doc._id && !existingDoc) {
                setDoc((d) => ({ ...d, _id: res.id }));
            }
            return res;
        }, [doc]);
        const remove = useCallback(async (existingDoc) => {
            const id = existingDoc?._id ?? doc._id;
            if (!id)
                throw database.logger.Error().Msg(`Document must have an _id to be removed`).AsError();
            const gotDoc = await database.get(id).catch(() => undefined);
            if (!gotDoc)
                throw database.logger.Error().Str("id", id).Msg(`Document not found`).AsError();
            const res = await database.del(id);
            setDoc(initialDoc);
            return res;
        }, [doc, initialDoc]);
        const merge = useCallback((newDoc) => {
            updateHappenedRef.current = true;
            setDoc((prev) => ({ ...prev, ...newDoc }));
        }, []);
        const replace = useCallback((newDoc) => {
            updateHappenedRef.current = true;
            setDoc(newDoc);
        }, []);
        const reset = useCallback(() => {
            updateHappenedRef.current = true;
            setDoc({ ...originalInitialDoc });
        }, [originalInitialDoc]);
        const updateDoc = useCallback((newDoc, opts = { replace: false, reset: false }) => {
            if (!newDoc) {
                return opts.reset ? reset() : refresh();
            }
            return opts.replace ? replace(newDoc) : merge(newDoc);
        }, [refresh, reset, replace, merge]);
        useEffect(() => {
            if (!doc._id)
                return;
            return database.subscribe((changes) => {
                if (updateHappenedRef.current) {
                    return;
                }
                if (changes.find((c) => c._id === doc._id)) {
                    void refresh();
                }
            }, true);
        }, [doc._id, refresh]);
        useEffect(() => {
            void refresh();
        }, [refresh]);
        const submit = useCallback(async (e) => {
            if (e?.preventDefault)
                e.preventDefault();
            await save();
            reset();
        }, [save, reset]);
        const apiObject = {
            doc: { ...doc },
            hydrated,
            merge,
            replace,
            reset,
            refresh,
            save,
            remove,
            submit,
        };
        const tuple = [{ ...doc }, updateDoc, save, remove, reset, refresh];
        Object.assign(apiObject, tuple);
        Object.defineProperty(apiObject, Symbol.iterator, {
            enumerable: false,
            value: function* () {
                yield* tuple;
            },
        });
        return apiObject;
    };
}
//# sourceMappingURL=use-document.js.map