import AsyncStorage from "@react-native-async-storage/async-storage";

const BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:3000";

/**
 * Extrae el mensaje de error de la API. El backend responde siempre
 * `{ error: "..." }`, así que preferimos ese texto sobre el body crudo.
 */
async function errorMessage(res: Response): Promise<string> {
  const raw = await res.text();
  try {
    const parsed = JSON.parse(raw) as { error?: unknown };
    if (typeof parsed.error === "string" && parsed.error) return parsed.error;
  } catch {
    // No es JSON: usamos el body crudo.
  }
  return raw || `Error ${res.status}`;
}

/**
 * Cliente único de la API. Adjunta el token guardado en AsyncStorage y evita fijar
 * Content-Type cuando el body es FormData (subida de fotos).
 */
export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = await AsyncStorage.getItem("token");
  const res = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: {
      ...(init.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init.headers,
    },
  });
  if (!res.ok) throw new Error(await errorMessage(res));
  return res.json() as Promise<T>;
}
