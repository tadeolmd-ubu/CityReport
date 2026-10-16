import { Link, router } from "expo-router";
import { Eye, EyeOff, Lock, LogIn, Mail, ShieldCheck } from "lucide-react-native";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, Text, View } from "react-native";

import { api } from "@/api/client";
import type { LoginResponse } from "@/core/types";
import { DEMO_ACCOUNTS, demoLogin } from "@/core/demoAuth";
import { homeRouteForRole, saveSession } from "@/session/auth";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useAppTheme } from "@/theme/useAppTheme";

export default function LoginScreen() {
  const { colors } = useAppTheme();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function signInWith(nextEmail: string, nextPassword: string) {
    setLoading(true);
    setError(null);
    try {
      let session: LoginResponse;
      try {
        session = await api<LoginResponse>("/auth/login", {
          method: "POST",
          body: JSON.stringify({ email: nextEmail, password: nextPassword }),
        });
      } catch {
        // Backend offline: fall back to the local demo accounts.
        const demo = demoLogin(nextEmail, nextPassword);
        if (!demo) throw new Error("Correo o contraseña incorrectos");
        session = demo;
      }
      await saveSession(session);
      router.replace(homeRouteForRole(session.user.role));
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo iniciar sesión");
    } finally {
      setLoading(false);
    }
  }

  return (
    <View className="flex-1 bg-background">
      <View className="absolute right-5 top-14 z-10">
        <ThemeToggle />
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className="flex-1"
      >
        <View className="flex-1 items-center justify-center px-6 py-8">
          <View className="w-full max-w-[440px]">
            <View className="mb-8 items-center gap-3">
              <Logo size={92} />
              <View className="items-center">
                <Text className="text-text text-3xl font-bold tracking-tight">
                  CityReport
                </Text>
                <Text className="text-text-muted mt-1 text-sm">
                  Reporta y resuelve incidencias de la ciudad
                </Text>
              </View>
            </View>

            <Card elevated className="gap-4">
              <Input
                label="Correo electrónico"
                placeholder="correo@ciudad.gob.mx"
                autoCapitalize="none"
                keyboardType="email-address"
                autoComplete="email"
                value={email}
                onChangeText={setEmail}
                leftIcon={<Mail size={18} color={colors.textMuted} />}
              />
              <Input
                label="Contraseña"
                placeholder="Tu contraseña"
                secureTextEntry={!showPassword}
                value={password}
                onChangeText={setPassword}
                error={error ?? undefined}
                leftIcon={<Lock size={18} color={colors.textMuted} />}
                rightIcon={
                  <Pressable
                    onPress={() => setShowPassword((v) => !v)}
                    accessibilityLabel={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                  >
                    {showPassword ? (
                      <EyeOff size={18} color={colors.textMuted} />
                    ) : (
                      <Eye size={18} color={colors.textMuted} />
                    )}
                  </Pressable>
                }
              />
              <Button
                variant="primary"
                size="lg"
                fullWidth
                loading={loading}
                onPress={() => signInWith(email, password)}
                icon={<LogIn size={18} color={colors.primaryForeground} />}
              >
                {loading ? "Ingresando…" : "Iniciar sesión"}
              </Button>
            </Card>

            <View className="mt-5 flex-row items-center justify-center gap-1">
              <Text className="text-text-muted text-sm">¿No tienes cuenta?</Text>
              <Link href="/register" asChild>
                <Pressable>
                  <Text className="text-primary text-sm font-semibold">
                    Crear cuenta
                  </Text>
                </Pressable>
              </Link>
            </View>

            <View className="mt-8 gap-2">
              <View className="flex-row items-center justify-center gap-1.5">
                <ShieldCheck size={14} color={colors.textMuted} />
                <Text className="text-text-muted text-xs uppercase tracking-wider">
                  Cuentas de demostración
                </Text>
              </View>
              <View className="flex-row justify-center gap-2">
                {DEMO_ACCOUNTS.map((account) => (
                  <Pressable
                    key={account.email}
                    onPress={() => signInWith(account.email, account.password)}
                    className="rounded-full border border-border bg-surface px-4 py-2"
                  >
                    <Text className="text-text text-xs font-medium">
                      {account.role === "GOVERNMENT"
                        ? "Gobierno"
                        : account.role === "WORKER"
                          ? "Trabajador"
                          : "Ciudadano"}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}
