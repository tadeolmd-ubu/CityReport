import { Link, router } from "expo-router";
import { Eye, EyeOff, Lock, Mail, User, UserPlus, Users } from "lucide-react-native";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, Text, View } from "react-native";

import { api } from "@/api/client";
import type { LoginResponse, RegisterInput } from "@/core/types";
import { demoRegister } from "@/core/demoAuth";
import { homeRouteForRole, saveSession } from "@/session/auth";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useAppTheme } from "@/theme/useAppTheme";

export default function RegisterScreen() {
  const { colors } = useAppTheme();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit() {
    if (!fullName.trim() || !email.trim() || !password) {
      setError("Completa todos los campos");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      let session: LoginResponse;
      const payload: RegisterInput = { fullName, email, password };
      try {
        session = await api<LoginResponse>("/auth/register", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      } catch {
        // Backend offline: create a local demo session.
        session = demoRegister(payload);
      }
      await saveSession(session);
      router.replace(homeRouteForRole(session.user.role));
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo crear la cuenta");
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
            <View className="mb-6 items-center gap-3">
              <Logo size={76} />
              <View className="items-center">
                <Text className="text-text text-2xl font-bold tracking-tight">
                  Crear cuenta
                </Text>
                <Text className="text-text-muted mt-1 text-sm">
                  Únete a CityReport en segundos
                </Text>
              </View>
            </View>

            <Card elevated className="gap-4">
              <Input
                label="Nombre completo"
                placeholder="Ej. Juan Pérez"
                value={fullName}
                onChangeText={setFullName}
                leftIcon={<User size={18} color={colors.textMuted} />}
              />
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
                placeholder="Mínimo 8 caracteres"
                secureTextEntry={!showPassword}
                value={password}
                onChangeText={setPassword}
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

              <View className="flex-row items-center gap-2 rounded-xl border border-border bg-surface-muted px-3.5 py-3">
                <Users size={16} color={colors.textMuted} />
                <Text className="flex-1 text-text-muted text-xs">
                  Tu cuenta se creará como <Text className="font-semibold text-text">ciudadano</Text>.
                </Text>
              </View>

              {error ? <Text className="text-danger text-sm">{error}</Text> : null}

              <Button
                variant="primary"
                size="lg"
                fullWidth
                loading={loading}
                onPress={onSubmit}
                icon={<UserPlus size={18} color={colors.primaryForeground} />}
              >
                {loading ? "Creando cuenta…" : "Crear cuenta"}
              </Button>
            </Card>

            <View className="mt-5 flex-row items-center justify-center gap-1">
              <Text className="text-text-muted text-sm">¿Ya tienes cuenta?</Text>
              <Link href="/login" asChild>
                <Pressable>
                  <Text className="text-primary text-sm font-semibold">Iniciar sesión</Text>
                </Pressable>
              </Link>
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}
