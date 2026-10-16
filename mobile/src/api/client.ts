import AsyncStorage from "@react-native-async-storage/async-storage";

const BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:3000";

/**
 * Corta la petición si el servidor no responde. Sin esto, apuntar a un host
 * inalcanzable deja el fetch colgado y la UI se queda "cargando" para siempre.
 */
const REQUEST_TIMEOUT_MS = 15000;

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
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  let res: Response;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      ...init,
      signal: controller.signal,
      headers: {
        ...(init.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...init.headers,
      },
    });
  } catch (e) {
    // AbortController aborta con un DOMException; lo convertimos en un mensaje útil.
    if (controller.signal.aborted) {
      throw new Error(
        `No se pudo conectar con el servidor (${BASE_URL}). Verifica que la API esté encendida y que la URL sea alcanzable.`,
      );
    }
    throw e;
  } finally {
    clearTimeout(timeout);
  }

  if (!res.ok) throw new Error(await errorMessage(res));
  return res.json() as Promise<T>;
}
