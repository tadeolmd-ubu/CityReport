import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Href } from "expo-router";

import type { LoginResponse, Role, User } from "@/core/types";

const TOKEN_KEY = "token";
const USER_KEY = "user";

export async function saveSession({ token, user }: LoginResponse): Promise<void> {
  await AsyncStorage.multiSet([
    [TOKEN_KEY, token],
    [USER_KEY, JSON.stringify(user)],
  ]);
}

export async function getToken(): Promise<string | null> {
  return AsyncStorage.getItem(TOKEN_KEY);
}

export async function getUser(): Promise<User | null> {
  const raw = await AsyncStorage.getItem(USER_KEY);
  return raw ? (JSON.parse(raw) as User) : null;
}

export async function getSession(): Promise<LoginResponse | null> {
  const [[, token], [, user]] = await AsyncStorage.multiGet([TOKEN_KEY, USER_KEY]);
  if (!token || !user) return null;
  return { token, user: JSON.parse(user) as User };
}

export async function clearSession(): Promise<void> {
  await AsyncStorage.multiRemove([TOKEN_KEY, USER_KEY]);
}

/** Ruta inicial según el rol (ARQUITECTURA §11). */
export function homeRouteForRole(role: Role): Href {
  switch (role) {
    case "WORKER":
      return "/worker";
    case "GOVERNMENT":
      return "/gov";
    default:
      return "/citizen";
  }
}
