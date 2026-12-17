import { useState, useEffect, useCallback, useRef } from "react";
import { needsStar, type Access } from "../lib/access";
import { imagePath, slugs, type Options } from "../lib/model";

import { createAuthClient } from "better-auth/react";
export const client = createAuthClient();
export function useAccess(source: string, awaitingStar: boolean) {
  const [viewer, setViewer] = useState<Access & { source?: string }>({});
  const [checking, setChecking] = useState(false);
  const request = useRef(0);
  const check = useCallback(
    async (logout = false) => {
      const id = ++request.current;
      setChecking(true);
      let result: Access;
      try {
        if (logout) {
          const { error } = await client.signOut();
          if (error) throw error;
        }
        const response = await fetch("/api/access", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ source }),
        });
        result = await response.json();
      } catch {
        result = { error: "Couldn’t reach ReadmeKit. Please try again." };
      }
      if (id !== request.current) return;
      setChecking(false);
      setViewer({ ...result, source });
      return result;
    },
    [source],
  );
  useEffect(() => {
    check();
    return () => {
      request.current++;
    };
  }, [check]);
  useEffect(() => {
    if (!viewer.login) return;
    const refresh = () => {
      if (document.visibilityState === "visible") check();
    };
    window.addEventListener("focus", refresh);
    // Only poll our database while a user is waiting for webhook delivery.
    const timer =
      awaitingStar && viewer.starred === false
        ? window.setInterval(refresh, 3500)
        : undefined;
    return () => {
      window.removeEventListener("focus", refresh);
      clearInterval(timer);
    };
  }, [check, viewer.login, viewer.starred, awaitingStar]);
  const locked = (index: number) =>
    needsStar(index) &&
    !(viewer.source === source && viewer.signatures?.[slugs[index]]);
  function embed(index: number, options: Options) {
    const path = imagePath(source, index, options);
    if (!needsStar(index)) return path;
    if (locked(index)) return "";
    return (
      path +
      (path.includes("?") ? "&" : "?") +
      "sig=" +
      viewer.signatures![slugs[index]]
    );
  }
  return { viewer, check, checking, locked, embed };
}
