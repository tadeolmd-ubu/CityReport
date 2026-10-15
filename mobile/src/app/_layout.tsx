import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import { useState } from "react";

// Providers de la app (ARQUITECTURA §8.4): React Query para listados con refresco
// por polling (Expo Go no tiene push fiables) y Stack para la navegación por rol.
export default function RootLayout() {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 5_000,
            refetchInterval: 15_000, // polling cada 15 s
            retry: 1,
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="login" />
        <Stack.Screen name="citizen" />
        <Stack.Screen name="worker" />
        <Stack.Screen name="gov" />
      </Stack>
    </QueryClientProvider>
  );
}
