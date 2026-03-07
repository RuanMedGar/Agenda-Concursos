import { LRUMap } from "@adviser/cement";
import React, { useState, useEffect, useLayoutEffect, useRef, useMemo } from "react";
const objectUrlCache = new LRUMap({
    maxEntries: 50,
});
function isFile(obj) {
    return "type" in obj && "size" in obj && "stream" in obj && typeof obj.stream === "function";
}
function isFileMeta(obj) {
    return "type" in obj && "size" in obj && "file" in obj && typeof obj.file === "function";
}
function getCacheKey(fileObj) {
    return `file:${fileObj.name}-${fileObj.size}-${fileObj.lastModified}`;
}
function getObjectUrlByKey(cacheKey, fileObj) {
    if (!objectUrlCache.has(cacheKey)) {
        objectUrlCache.set(cacheKey, URL.createObjectURL(fileObj));
    }
    return objectUrlCache.get(cacheKey);
}
async function loadFile({ fileData, fileObjRef, cleanupRef, setImgDataUrl, keyRef, }) {
    let fileObj = null;
    let fileType = "";
    if (fileData) {
        switch (true) {
            case isFile(fileData):
                fileObj = fileData;
                fileType = fileData.type;
                break;
            case isFileMeta(fileData):
                fileType = fileData.type;
                fileObj = typeof fileData.file === "function" ? await fileData.file() : null;
                break;
        }
    }
    const currentKey = keyRef.current ?? null;
    const newKey = fileData && isFileMeta(fileData) && fileData.cid
        ? `cid:${String(fileData.cid)}`
        : fileData && isFile(fileData)
            ? getCacheKey(fileData)
            : null;
    const isDifferentFile = currentKey !== newKey;
    const canReuseCache = !isDifferentFile && newKey && objectUrlCache.has(newKey);
    if (fileObj && /image/.test(fileType)) {
        if (isDifferentFile && newKey) {
            const src = getObjectUrlByKey(newKey, fileObj);
            setImgDataUrl(src);
            fileObjRef.current = fileObj;
            const prevCleanup = cleanupRef.current;
            const newCleanupObj = {
                contentKey: newKey,
                revoke: () => {
                    if (objectUrlCache.has(newKey)) {
                        URL.revokeObjectURL(objectUrlCache.get(newKey));
                        objectUrlCache.delete(newKey);
                    }
                },
            };
            keyRef.current = newKey;
            if (prevCleanup && prevCleanup.revoke) {
                prevCleanup.revoke();
            }
            return newCleanupObj;
        }
        if (canReuseCache && newKey) {
            const src = objectUrlCache.get(newKey);
            setImgDataUrl(src);
            fileObjRef.current = fileObj;
            keyRef.current = newKey;
            return cleanupRef.current;
        }
        return cleanupRef.current;
    }
    return null;
}
export function ImgFile({ file, meta, ...imgProps }) {
    const [imgDataUrl, setImgDataUrl] = useState("");
    const fileObjRef = useRef(null);
    const cleanupRef = useRef(null);
    const keyRef = useRef(null);
    const nextFileDataRef = useRef(undefined);
    const fileData = useMemo(() => {
        return file || meta;
    }, [file, meta]);
    useLayoutEffect(() => {
        nextFileDataRef.current = fileData;
    }, [fileData]);
    useEffect(() => {
        if (!fileData)
            return;
        let isMounted = true;
        loadFile({ fileData, fileObjRef, cleanupRef, setImgDataUrl, keyRef }).then(function handleResult(result) {
            if (isMounted) {
                cleanupRef.current = result;
            }
            else if (result && result.revoke) {
                result.revoke();
            }
        });
        return function cleanupEffect() {
            isMounted = false;
            if (cleanupRef.current) {
                const currentContentKey = cleanupRef.current.contentKey;
                let nextContentKey = null;
                const upcomingFileData = nextFileDataRef.current;
                if (upcomingFileData) {
                    if (isFileMeta(upcomingFileData) && upcomingFileData.cid) {
                        nextContentKey = `cid:${String(upcomingFileData.cid)}`;
                    }
                    else if (isFile(upcomingFileData)) {
                        nextContentKey = `file:${upcomingFileData.name}-${upcomingFileData.size}-${upcomingFileData.lastModified}`;
                    }
                }
                const isContentChanging = currentContentKey !== nextContentKey;
                const isFileObject = currentContentKey?.startsWith("file:");
                const isDocFileMetaObject = currentContentKey?.startsWith("cid:");
                const shouldCleanup = isFileObject || (isDocFileMetaObject && isContentChanging);
                if (shouldCleanup && cleanupRef.current.revoke) {
                    cleanupRef.current.revoke();
                }
                cleanupRef.current = null;
            }
        };
    }, [fileData]);
    return imgDataUrl
        ? React.createElement("img", {
            src: imgDataUrl,
            ...imgProps,
        })
        : null;
}
export default ImgFile;
//# sourceMappingURL=img-file.js.map