"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Skeleton } from "@lc/ui/components/skeleton";
import { rememberInvite } from "./actions";

/**
 * Moves the token from the link's "#" part into a cookie, then removes it from the address
 * bar and history so it isn't left behind in the browser. The "#" part never reaches servers,
 * so it stays out of request logs.
 */
export function InviteCapture({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const token = window.location.hash.slice(1);
    if (token) window.history.replaceState(null, "", window.location.pathname);
    Promise.resolve(token ? rememberInvite(token) : false).then((stored) => {
      if (stored) router.refresh();
      setReady(true);
    });
  }, [router]);

  return ready ? children : <Skeleton className="h-48" />;
}
