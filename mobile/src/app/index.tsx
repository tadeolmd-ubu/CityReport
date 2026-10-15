import { Redirect, type Href } from "expo-router";
import { useEffect, useState } from "react";
import { View } from "react-native";

import { getSession, homeRouteForRole } from "@/session/auth";

/**
 * Entry point: redirects to the role home when there is a session,
 * otherwise to /login.
 */
export default function Index() {
  const [href, setHref] = useState<Href | null>(null);

  useEffect(() => {
    let active = true;
    getSession().then((session) => {
      if (!active) return;
      setHref(session ? homeRouteForRole(session.user.role) : "/login");
    });
    return () => {
      active = false;
    };
  }, []);

  if (!href) return <View className="flex-1 bg-background" />;
  return <Redirect href={href} />;
}
