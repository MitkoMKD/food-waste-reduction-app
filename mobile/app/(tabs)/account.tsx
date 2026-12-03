import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { Leaf, LogOut, ShieldCheck, UserRound } from "lucide-react-native";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { z } from "zod";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "../../src/auth/AuthProvider";
import { colors } from "../../src/theme";

const accountSchema = z.object({
  name: z.string().trim().max(100).optional(),
  email: z.email("Enter a valid email address"),
  password: z.string().min(6, "Use at least 6 characters").max(100),
});

type AccountForm = z.infer<typeof accountSchema>;

export default function AccountScreen() {
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const { user, impact, loading, login, register, logout } = useAuth();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const form = useForm<AccountForm>({
    resolver: zodResolver(accountSchema),
    defaultValues: { name: "", email: "", password: "" },
  });

  async function submit(values: AccountForm) {
    setSubmitError("");
    setSubmitting(true);
    try {
      if (mode === "register") {
        if (!values.name?.trim()) {
          form.setError("name", { message: "Enter your name" });
          return;
        }
        await register({
          name: values.name.trim(),
          email: values.email,
          password: values.password,
          role: "Customer",
        });
      } else {
        await login(values.email, values.password);
      }
      form.reset({ name: "", email: "", password: "" });
      await queryClient.invalidateQueries();
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "Could not sign in");
    } finally {
      setSubmitting(false);
    }
  }

  async function signOut() {
    await logout();
    queryClient.clear();
  }

  if (loading) {
    return <View style={styles.loading}><ActivityIndicator color={colors.forest} size="large" /></View>;
  }

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 18, paddingBottom: Math.max(insets.bottom, 18) + 22 }]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.brandMark}><Leaf color={colors.white} size={20} /></View>
        {user ? (
          <>
            <Text style={styles.kicker}>YOUR ACCOUNT</Text>
            <Text style={styles.heading}>Hello, {user.name.split(" ")[0]}</Text>
            <Text style={styles.subheading}>Your rescued food impact, in one place.</Text>
            <View style={styles.profileCard}>
              <View style={styles.avatar}><UserRound color={colors.forest} size={22} /></View>
              <View style={{ flex: 1 }}>
                <Text style={styles.profileName}>{user.name}</Text>
                <Text style={styles.profileEmail}>{user.email}</Text>
              </View>
              <ShieldCheck color={colors.forest} size={19} />
            </View>
            <View style={styles.impactCard}>
              <Text style={styles.impactTitle}>Your impact</Text>
              <View style={styles.impactRow}>
                <Impact label="Bags rescued" value={String(impact?.bagsRescued ?? 0)} />
                <Impact label="Money saved" value={`€${(impact?.moneySaved ?? 0).toFixed(2)}`} />
                <Impact label="CO₂ avoided" value={`${(impact?.co2SavedKg ?? 0).toFixed(1)} kg`} />
              </View>
            </View>
            <Pressable style={styles.signOutButton} onPress={() => void signOut()}>
              <LogOut color={colors.danger} size={17} />
              <Text style={styles.signOutText}>Sign out</Text>
            </Pressable>
          </>
        ) : (
          <>
            <Text style={styles.kicker}>GOOD FOOD, RESCUED</Text>
            <Text style={styles.heading}>{mode === "login" ? "Welcome back" : "Join CrumbSave"}</Text>
            <Text style={styles.subheading}>Sign in to reserve bakery bags and keep your pickup tickets close.</Text>
            <View style={styles.modeSwitch}>
              <ModeButton selected={mode === "login"} label="Sign in" onPress={() => { setMode("login"); setSubmitError(""); }} />
              <ModeButton selected={mode === "register"} label="Create account" onPress={() => { setMode("register"); setSubmitError(""); }} />
            </View>
            {mode === "register" ? (
              <FormField
                control={form.control}
                name="name"
                label="Name"
                placeholder="Your name"
                error={form.formState.errors.name?.message}
                autoCapitalize="words"
              />
            ) : null}
            <FormField
              control={form.control}
              name="email"
              label="Email"
              placeholder="you@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              error={form.formState.errors.email?.message}
            />
            <FormField
              control={form.control}
              name="password"
              label="Password"
              placeholder="At least 6 characters"
              secureTextEntry
              autoCapitalize="none"
              error={form.formState.errors.password?.message}
            />
            {submitError ? <Text style={styles.errorMessage}>{submitError}</Text> : null}
            <Pressable
              onPress={() => void form.handleSubmit(submit)()}
              disabled={submitting}
              style={({ pressed }) => [styles.submitButton, pressed && styles.pressed, submitting && styles.disabled]}
            >
              {submitting ? <ActivityIndicator color={colors.white} /> : <Text style={styles.submitText}>{mode === "login" ? "Sign in" : "Create customer account"}</Text>}
            </Pressable>
            <Text style={styles.privacyNote}>Your session token is stored securely on this device.</Text>
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function ModeButton({ selected, label, onPress }: { selected: boolean; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.modeButton, selected && styles.modeButtonSelected]}>
      <Text style={[styles.modeText, selected && styles.modeTextSelected]}>{label}</Text>
    </Pressable>
  );
}

function FormField({
  control,
  name,
  label,
  placeholder,
  error,
  ...inputProps
}: {
  control: ReturnType<typeof useForm<AccountForm>>["control"];
  name: keyof AccountForm;
  label: string;
  placeholder: string;
  error?: string;
  keyboardType?: "default" | "email-address";
  secureTextEntry?: boolean;
  autoCapitalize?: "none" | "sentences" | "words" | "characters";
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <Controller
        control={control}
        name={name}
        render={({ field: { onChange, onBlur, value } }) => (
          <TextInput
            value={value ?? ""}
            onChangeText={onChange}
            onBlur={onBlur}
            placeholder={placeholder}
            placeholderTextColor="#8A8178"
            autoCapitalize={inputProps.autoCapitalize}
            keyboardType={inputProps.keyboardType}
            secureTextEntry={inputProps.secureTextEntry}
            autoCorrect={false}
            style={[styles.input, error ? styles.inputError : null]}
          />
        )}
      />
      {error ? <Text style={styles.fieldError}>{error}</Text> : null}
    </View>
  );
}

function Impact({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.impactMetric}>
      <Text style={styles.impactValue} numberOfLines={1}>{value}</Text>
      <Text style={styles.impactLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  content: { paddingHorizontal: 22, flexGrow: 1 },
  loading: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.paper },
  brandMark: { width: 44, height: 44, borderRadius: 14, backgroundColor: colors.forest, alignItems: "center", justifyContent: "center", marginBottom: 20 },
  kicker: { color: colors.amber, fontSize: 10, fontWeight: "800", letterSpacing: 1.3 },
  heading: { color: colors.ink, fontSize: 29, lineHeight: 35, fontWeight: "800", marginTop: 5 },
  subheading: { color: colors.muted, fontSize: 14, lineHeight: 20, marginTop: 6, marginBottom: 21 },
  modeSwitch: { flexDirection: "row", padding: 4, borderRadius: 13, backgroundColor: "#EFEAE3", marginBottom: 17 },
  modeButton: { flex: 1, minHeight: 42, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  modeButtonSelected: { backgroundColor: colors.white },
  modeText: { color: colors.muted, fontSize: 13, fontWeight: "600" },
  modeTextSelected: { color: colors.forest, fontWeight: "800" },
  field: { marginBottom: 13 },
  fieldLabel: { color: colors.ink, fontSize: 12, fontWeight: "700", marginBottom: 6 },
  input: { height: 48, borderWidth: 1, borderColor: colors.line, borderRadius: 12, paddingHorizontal: 13, backgroundColor: colors.white, color: colors.ink, fontSize: 14 },
  inputError: { borderColor: colors.danger },
  fieldError: { color: colors.danger, fontSize: 11, marginTop: 5 },
  errorMessage: { color: colors.danger, backgroundColor: colors.dangerLight, borderRadius: 11, padding: 11, fontSize: 12, marginBottom: 12 },
  submitButton: { minHeight: 50, backgroundColor: colors.forest, borderRadius: 13, alignItems: "center", justifyContent: "center", marginTop: 4 },
  submitText: { color: colors.white, fontSize: 14, fontWeight: "800" },
  pressed: { opacity: 0.84 },
  disabled: { opacity: 0.6 },
  privacyNote: { color: colors.muted, fontSize: 11, textAlign: "center", marginTop: 14 },
  profileCard: { flexDirection: "row", alignItems: "center", gap: 11, borderWidth: 1, borderColor: colors.line, borderRadius: 16, backgroundColor: colors.white, padding: 14, marginTop: 4 },
  avatar: { width: 42, height: 42, borderRadius: 14, backgroundColor: colors.forestLight, alignItems: "center", justifyContent: "center" },
  profileName: { color: colors.ink, fontSize: 14, fontWeight: "800" },
  profileEmail: { color: colors.muted, fontSize: 11, marginTop: 3 },
  impactCard: { borderWidth: 1, borderColor: colors.line, borderRadius: 16, backgroundColor: colors.white, padding: 15, marginTop: 14 },
  impactTitle: { color: colors.ink, fontSize: 14, fontWeight: "800" },
  impactRow: { flexDirection: "row", gap: 8, marginTop: 14 },
  impactMetric: { flex: 1 },
  impactValue: { color: colors.forest, fontSize: 17, fontWeight: "800" },
  impactLabel: { color: colors.muted, fontSize: 10, marginTop: 4 },
  signOutButton: { minHeight: 48, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, borderWidth: 1, borderColor: "#F2C9C5", borderRadius: 12, marginTop: 18 },
  signOutText: { color: colors.danger, fontSize: 13, fontWeight: "700" },
});