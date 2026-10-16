import { Link, router } from "expo-router";
import {
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  User,
  UserPlus,
  Users,
} from "lucide-react-native";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, Text, View } from "react-native";

import {
  login,
  register,
  resendVerificationCode,
  verifyEmail,
} from "@/api/endpoints";
import { homeRouteForRole, saveSession } from "@/session/auth";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useAppTheme } from "@/theme/useAppTheme";

/**
 * Registro de ciudadano en dos pasos:
 *  1. POST /auth/register — crea la cuenta y envía un código de verificación.
 *  2. POST /auth/verify  — valida el código y luego inicia sesión (POST /auth/login).
 * El registro no devuelve token: el correo debe verificarse antes de entrar.
 */
export default function RegisterScreen() {
  const { colors } = useAppTheme();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"form" | "verify">("form");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit() {
    if (!fullName.trim() || !email.trim() || !password) {
      setError("Completa todos los campos");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await register({ fullName, email, password });
      setStep("verify");
      setNotice(`Enviamos un código de 6 dígitos a ${email.trim()}.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo crear la cuenta");
    } finally {
      setLoading(false);
    }
  }

  async function onVerify() {
    if (!/^\d{6}$/.test(code.trim())) {
      setError("El código debe tener 6 dígitos");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await verifyEmail(email.trim(), code.trim());
      const session = await login(email.trim(), password);
      await saveSession(session);
      router.replace(homeRouteForRole(session.user.role));
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo verificar el correo");
    } finally {
      setLoading(false);
    }
  }

  async function onResend() {
    setError(null);
    setNotice(null);
    try {
      await resendVerificationCode(email.trim());
      setNotice("Enviamos un código nuevo. Revisa tu correo.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo reenviar el código");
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
                  {step === "form" ? "Crear cuenta" : "Verifica tu correo"}
                </Text>
                <Text className="text-text-muted mt-1 text-sm">
                  {step === "form"
                    ? "Únete a CityReport en segundos"
                    : "Ingresa el código que te enviamos"}
                </Text>
              </View>
            </View>

            {step === "form" ? (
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
                      accessibilityLabel={
                        showPassword ? "Ocultar contraseña" : "Mostrar contraseña"
                      }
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
                    Tu cuenta se creará como{" "}
                    <Text className="font-semibold text-text">ciudadano</Text>.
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
            ) : (
              <Card elevated className="gap-4">
                <View className="flex-row items-center gap-2 rounded-xl border border-border bg-surface-muted px-3.5 py-3">
                  <ShieldCheck size={16} color={colors.textMuted} />
                  <Text className="flex-1 text-text-muted text-xs">
                    Revisa <Text className="font-semibold text-text">{email.trim()}</Text>{" "}
                    e ingresa el código de 6 dígitos.
                  </Text>
                </View>

                <Input
                  label="Código de verificación"
                  placeholder="123456"
                  keyboardType="number-pad"
                  maxLength={6}
                  value={code}
                  onChangeText={setCode}
                  leftIcon={<KeyRound size={18} color={colors.textMuted} />}
                />

                {notice ? (
                  <Text className="text-text-muted text-xs">{notice}</Text>
                ) : null}
                {error ? <Text className="text-danger text-sm">{error}</Text> : null}

                <Button
                  variant="primary"
                  size="lg"
                  fullWidth
                  loading={loading}
                  onPress={onVerify}
                  icon={<ShieldCheck size={18} color={colors.primaryForeground} />}
                >
                  {loading ? "Verificando…" : "Verificar y entrar"}
                </Button>

                <View className="flex-row items-center justify-center gap-4">
                  <Pressable onPress={onResend}>
                    <Text className="text-primary text-sm font-semibold">
                      Reenviar código
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      setStep("form");
                      setCode("");
                      setError(null);
                      setNotice(null);
                    }}
                  >
                    <Text className="text-text-muted text-sm">Editar datos</Text>
                  </Pressable>
                </View>
              </Card>
            )}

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
