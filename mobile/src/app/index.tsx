import { Redirect, type Href } from "expo-router";
import { useEffect, useState } from "react";
import { Platform } from "react-native";

import { getSession, homeRouteForRole } from "@/session/auth";

/**
 * Punto de entrada (ARQUITECTURA §8.4):
 * - En web se entra directamente al panel de gobierno (/gov).
 * - En móvil se redirige al grupo del rol, o a /login si no hay sesión.
 */
export default function Index() {
  const [href, setHref] = useState<Href | null>(null);

  useEffect(() => {
    let active = true;
    if (Platform.OS === "web") {
      setHref("/gov");
      return;
    }
    getSession().then((session) => {
      if (!active) return;
      setHref(session ? homeRouteForRole(session.user.role) : "/login");
    });
    return () => {
      active = false;
    };
  }, []);

  if (!href) return null;
  return <Redirect href={href} />;
}
