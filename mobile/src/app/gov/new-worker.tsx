import { router } from "expo-router";
import { Eye, EyeOff, Lock, Mail, User, UserPlus } from "lucide-react-native";
import { useState } from "react";
import { Pressable, Text } from "react-native";

import { api } from "@/api/client";
import type { CreateWorkerInput, User as Worker } from "@/core/types";
import { createDemoWorker } from "@/core/demoWorkers";
import { AppHeader } from "@/components/AppHeader";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Screen } from "@/components/ui/Screen";
import { useAppTheme } from "@/theme/useAppTheme";

/**
 * Create worker (GOVERNMENT). Endpoint: POST /users/workers.
 * Workers are not created from the public registration; only the government
 * panel can add them.
 */
export default function NewWorker() {
  const { colors } = useAppTheme();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [created, setCreated] = useState<Worker | null>(null);

  async function onSubmit() {
    if (!fullName.trim() || !email.trim() || !password) {
      setError("Completa todos los campos");
      return;
    }
    setLoading(true);
    setError(null);
    const payload: CreateWorkerInput = { fullName, email, password };
    try {
      let worker: Worker;
      try {
        worker = await api<Worker>("/users/workers", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      } catch {
        // Backend offline: register the worker in the local demo list.
        worker = createDemoWorker(payload);
      }
      setCreated(worker);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo crear el trabajador");
    } finally {
      setLoading(false);
    }
  }

  if (created) {
    return (
      <Screen scroll>
        <AppHeader title="Nuevo trabajador" subtitle="Gobierno" backHref="/gov" />

        <Card elevated className="gap-1.5">
          <Text className="text-text text-base font-semibold">Trabajador creado</Text>
          <Text className="text-text text-sm font-medium">{created.fullName}</Text>
          <Text className="text-text-muted text-xs">{created.email}</Text>
          <Text className="text-text-muted text-xs">
            Ya está disponible para asignarle reportes.
          </Text>
        </Card>

        <Button
          variant="primary"
          size="lg"
          fullWidth
          onPress={() => router.replace("/gov")}
        >
          Volver al panel
        </Button>
        <Button
          variant="outline"
          fullWidth
          onPress={() => {
            setCreated(null);
            setFullName("");
            setEmail("");
            setPassword("");
          }}
        >
          Crear otro trabajador
        </Button>
      </Screen>
    );
  }

  return (
    <Screen scroll>
      <AppHeader title="Nuevo trabajador" subtitle="Gobierno" backHref="/gov" />

      <Text className="text-text-muted text-sm">
        Crea la cuenta de un trabajador para asignarle reportes.
      </Text>

      <Card className="gap-4">
        <Input
          label="Nombre completo"
          placeholder="Ej. Ana Ruiz"
          value={fullName}
          onChangeText={setFullName}
          leftIcon={<User size={18} color={colors.textMuted} />}
        />
        <Input
          label="Correo electrónico"
          placeholder="trabajador@ciudad.gob.mx"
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

        {error ? <Text className="text-danger text-sm">{error}</Text> : null}

        <Button
          variant="primary"
          size="lg"
          fullWidth
          loading={loading}
          onPress={onSubmit}
          icon={<UserPlus size={18} color={colors.primaryForeground} />}
        >
          {loading ? "Creando trabajador…" : "Crear trabajador"}
        </Button>
      </Card>
    </Screen>
  );
}
