"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

// Tabs of one browser share the login, but a tab that is already open doesn't
// notice when someone logs in or out in another one. Each tab tells the others
// who it shows; a tab that shows someone else reloads its data from the server.
// Messages stay inside this browser and give no access: the server checks the
// session cookie on every request.
export function TabSync({ account }: { account: string }) {
  const router = useRouter();

  useEffect(() => {
    const channel = new BroadcastChannel("watchnest-account");
    // refresh() keeps what is typed in forms and the scroll position.
    channel.onmessage = ({ data }) => {
      if (data !== account) router.refresh();
    };
    channel.postMessage(account);
    return () => channel.close();
  }, [account, router]);

  return null;
}
