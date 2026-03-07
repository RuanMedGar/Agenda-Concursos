import { fireproof } from "@fireproof/core-base";
import { useMemo } from "react";
import { createAttach } from "./use-attach.js";
import { createUseAllDocs } from "./use-all-docs.js";
import { createUseChanges } from "./use-changes.js";
import { createUseDocument } from "./use-document.js";
import { createUseLiveQuery } from "./use-live-query.js";
import { hashObjectSync } from "@fireproof/core-runtime";
export const FireproofCtx = {};
export function useFireproof(name = "useFireproof", config = {}) {
    const strConfig = hashObjectSync(config);
    const database = useMemo(() => (typeof name === "string" ? fireproof(name, config) : name), [name, strConfig]);
    const attach = createAttach(database, config);
    const useDocument = useMemo(() => createUseDocument(database), [database.name, strConfig]);
    const useLiveQuery = useMemo(() => createUseLiveQuery(database), [database.name, strConfig]);
    const useAllDocs = useMemo(() => createUseAllDocs(database), [database.name, strConfig]);
    const useChanges = useMemo(() => createUseChanges(database), [database.name, strConfig]);
    return { database, useLiveQuery, useDocument, useAllDocs, useChanges, attach };
}
//# sourceMappingURL=use-fireproof.js.map