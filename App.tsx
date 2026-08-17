import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { getStatus, sendCommand, type EaStatus } from "./src/api";

const DEFAULT_API = "https://YOUR-RENDER-SERVICE.onrender.com";

type Tab = "Dashboard" | "Positions" | "History" | "Settings";

function Card({ children }: { children: React.ReactNode }) {
  return <View style={styles.card}>{children}</View>;
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
    </View>
  );
}

export default function App() {
  const [tab, setTab] = useState<Tab>("Dashboard");
  const [apiUrl, setApiUrl] = useState(DEFAULT_API);
  const [secret, setSecret] = useState("");
  const [status, setStatus] = useState<EaStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const trading = status?.command === "START";
  const connection = status?.online === true;

  async function refresh() {
    if (!apiUrl || apiUrl.includes("YOUR-RENDER")) return;
    try {
      setError("");
      const s = await getStatus(apiUrl, secret);
      setStatus(s);
    } catch (e: any) {
      setError(e?.message || "Unable to reach backend");
      setStatus(null);
    }
  }

  async function command(kind: "start" | "stop" | "emergency-stop") {
    if (!secret) {
      Alert.alert("Control secret required", "Enter your backend control secret in Settings.");
      setTab("Settings");
      return;
    }
    try {
      setBusy(true);
      await sendCommand(apiUrl, secret, kind);
      await refresh();
    } catch (e: any) {
      Alert.alert("Command failed", e?.message || "Unknown error");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    refresh();
    const timer = setInterval(refresh, 5000);
    return () => clearInterval(timer);
  }, [apiUrl, secret]);

  const content = useMemo(() => {
    if (tab === "Positions") {
      return (
        <View>
          <Text style={styles.title}>Positions</Text>
          <Card>
            <Text style={styles.muted}>
              Live positions are not exposed by the current backend yet.
            </Text>
            <Text style={styles.small}>
              We can add MT5 telemetry endpoints next.
            </Text>
          </Card>
        </View>
      );
    }

    if (tab === "History") {
      return (
        <View>
          <Text style={styles.title}>Trade History</Text>
          <Card>
            <Text style={styles.muted}>
              Trade history is not exposed by the current backend yet.
            </Text>
          </Card>
        </View>
      );
    }

    if (tab === "Settings") {
      return (
        <View>
          <Text style={styles.title}>Settings</Text>
          <Card>
            <Text style={styles.inputLabel}>Backend URL</Text>
            <TextInput
              value={apiUrl}
              onChangeText={setApiUrl}
              autoCapitalize="none"
              keyboardType="url"
              style={styles.input}
              placeholder="https://your-service.onrender.com"
              placeholderTextColor="#6f7785"
            />
            <Text style={styles.inputLabel}>EA Control Secret</Text>
            <TextInput
              value={secret}
              onChangeText={setSecret}
              secureTextEntry
              autoCapitalize="none"
              style={styles.input}
              placeholder="Enter secret"
              placeholderTextColor="#6f7785"
            />
            <Pressable style={styles.secondaryButton} onPress={refresh}>
              <Text style={styles.secondaryText}>Test Connection</Text>
            </Pressable>
            <Text style={styles.warning}>
              For a public release, do not embed a shared backend secret in the APK.
              Replace this with user authentication.
            </Text>
          </Card>
        </View>
      );
    }

    return (
      <ScrollView showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>ScalperPro MT5</Text>

        <Card>
          <View style={styles.statusRow}>
            <View>
              <Text style={styles.section}>EA STATUS</Text>
              <Text style={styles.statusText}>
                <Text style={connection ? styles.online : styles.offline}>● </Text>
                {connection ? "ONLINE" : "OFFLINE"}
              </Text>
            </View>
            <View>
              <Text style={styles.section}>TRADING</Text>
              <Text style={styles.statusText}>
                <Text style={trading ? styles.online : styles.offline}>● </Text>
                {trading ? "RUNNING" : "STOPPED"}
              </Text>
            </View>
          </View>

          <View style={styles.grid}>
            <Stat label="LAST HEARTBEAT" value={status?.lastPollAt ? new Date(status.lastPollAt).toLocaleTimeString() : "Never"} />
            <Stat label="LAST COMMAND" value={status?.command || "—"} />
            <Stat label="EA VERSION" value="1.0.0" />
            <Stat label="COMMAND UPDATED" value={status?.updatedAt ? new Date(status.updatedAt).toLocaleTimeString() : "—"} />
          </View>
        </Card>

        <Card>
          <Text style={styles.section}>TRADING CONTROL</Text>
          <View style={styles.buttonRow}>
            <Pressable
              disabled={busy}
              onPress={() => command("start")}
              style={[styles.action, styles.start, busy && styles.disabled]}
            >
              <Text style={styles.actionText}>START</Text>
            </Pressable>
            <Pressable
              disabled={busy}
              onPress={() => command("stop")}
              style={[styles.action, styles.stop, busy && styles.disabled]}
            >
              <Text style={styles.actionText}>STOP</Text>
            </Pressable>
          </View>
          <Pressable
            disabled={busy}
            onPress={() =>
              Alert.alert(
                "Emergency stop",
                "Send EMERGENCY_STOP to the EA?",
                [
                  { text: "Cancel", style: "cancel" },
                  { text: "Confirm", style: "destructive", onPress: () => command("emergency-stop") }
                ]
              )
            }
            style={[styles.emergency, busy && styles.disabled]}
          >
            <Text style={styles.emergencyText}>EMERGENCY STOP</Text>
          </Pressable>
        </Card>

        <Card>
          <Text style={styles.section}>ACCOUNT METRICS</Text>
          <View style={styles.grid}>
            <Stat label="BALANCE" value="—" />
            <Stat label="EQUITY" value="—" />
            <Stat label="OPEN POSITIONS" value="—" />
            <Stat label="TODAY P/L" value="—" />
          </View>
          <Text style={styles.small}>
            These values require MT5 telemetry endpoints, which are not in the supplied backend yet.
          </Text>
        </Card>

        {!!error && <Text style={styles.error}>{error}</Text>}
        {busy && <ActivityIndicator style={{ marginVertical: 12 }} />}
      </ScrollView>
    );
  }, [tab, apiUrl, secret, status, busy, error, connection, trading]);

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="light" />
      <View style={styles.container}>{content}</View>

      <View style={styles.nav}>
        {([
          ["Dashboard", "grid-outline"],
          ["Positions", "trending-up-outline"],
          ["History", "time-outline"],
          ["Settings", "settings-outline"]
        ] as const).map(([name, icon]) => (
          <Pressable key={name} onPress={() => setTab(name)} style={styles.navItem}>
            <Ionicons name={icon} size={23} color={tab === name ? "#D4AF37" : "#8892a5"} />
            <Text style={[styles.navText, tab === name && styles.navActive]}>{name}</Text>
          </Pressable>
        ))}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#07101d" },
  container: { flex: 1, padding: 18 },
  title: { color: "#fff", fontSize: 28, fontWeight: "800", marginBottom: 16 },
  card: {
    backgroundColor: "#101b2b",
    borderWidth: 1,
    borderColor: "#1d2b40",
    borderRadius: 18,
    padding: 16,
    marginBottom: 14
  },
  section: { color: "#7f8ca1", fontSize: 12, fontWeight: "800", letterSpacing: 1, marginBottom: 8 },
  statusRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 18 },
  statusText: { color: "#e8edf5", fontWeight: "800", fontSize: 15 },
  online: { color: "#36d27b" },
  offline: { color: "#8791a3" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  stat: { width: "47%", paddingVertical: 8 },
  statLabel: { color: "#7f8ca1", fontSize: 10, fontWeight: "700" },
  statValue: { color: "#f4f7fb", fontSize: 17, fontWeight: "800", marginTop: 4 },
  buttonRow: { flexDirection: "row", gap: 10 },
  action: { flex: 1, padding: 17, borderRadius: 12, alignItems: "center" },
  start: { backgroundColor: "#1c7a4c" },
  stop: { backgroundColor: "#9c2d32" },
  actionText: { color: "#fff", fontWeight: "900" },
  emergency: { marginTop: 10, borderWidth: 1, borderColor: "#b83c44", padding: 14, borderRadius: 12, alignItems: "center" },
  emergencyText: { color: "#ff6870", fontWeight: "900" },
  disabled: { opacity: 0.5 },
  muted: { color: "#c1cad8", fontSize: 15, lineHeight: 22 },
  small: { color: "#768398", fontSize: 12, marginTop: 10, lineHeight: 18 },
  inputLabel: { color: "#9aa6b8", fontSize: 12, fontWeight: "700", marginTop: 8, marginBottom: 7 },
  input: { backgroundColor: "#0a1422", color: "#fff", borderWidth: 1, borderColor: "#26354a", borderRadius: 10, padding: 13, marginBottom: 8 },
  secondaryButton: { backgroundColor: "#d4af37", padding: 14, borderRadius: 10, alignItems: "center", marginTop: 8 },
  secondaryText: { color: "#111827", fontWeight: "900" },
  warning: { color: "#d6a84f", fontSize: 11, lineHeight: 17, marginTop: 12 },
  error: { color: "#ff6b73", textAlign: "center", marginVertical: 8 },
  nav: { height: 74, backgroundColor: "#0b1421", borderTopWidth: 1, borderTopColor: "#1d2b40", flexDirection: "row", justifyContent: "space-around", paddingTop: 9 },
  navItem: { alignItems: "center", minWidth: 70 },
  navText: { color: "#8892a5", fontSize: 11, marginTop: 3 },
  navActive: { color: "#D4AF37", fontWeight: "800" }
});
