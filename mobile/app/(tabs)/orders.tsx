import { useQuery } from "@tanstack/react-query";
import { Link } from "expo-router";
import { Clock3, MapPin, RefreshCw, ShoppingBag } from "lucide-react-native";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "../../src/auth/AuthProvider";
import { apiRequest } from "../../src/lib/api";
import { colors } from "../../src/theme";
import type { OrderItem } from "../../src/types/api";

export default function OrdersScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const ordersQuery = useQuery({
    queryKey: ["orders", user?.id],
    queryFn: async () => {
      const response = await apiRequest<{ orders: OrderItem[] }>("/orders/my");
      return response.orders;
    },
    enabled: Boolean(user),
  });

  if (!user) {
    return (
      <View style={[styles.centered, { paddingTop: insets.top + 20 }]}>
        <View style={styles.emptyIcon}><ShoppingBag color={colors.forest} size={25} /></View>
        <Text style={styles.title}>Your orders</Text>
        <Text style={styles.body}>Sign in to see reservations and pickup codes.</Text>
        <Link href="/(tabs)/account" asChild>
          <Pressable style={styles.button}><Text style={styles.buttonText}>Go to account</Text></Pressable>
        </Link>
      </View>
    );
  }

  return (
    <FlatList
      style={styles.screen}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 20 }]}
      data={ordersQuery.data ?? []}
      keyExtractor={(item) => String(item.id)}
      refreshControl={
        <RefreshControl
          refreshing={ordersQuery.isRefetching}
          onRefresh={() => void ordersQuery.refetch()}
          tintColor={colors.forest}
        />
      }
      ListHeaderComponent={
        <>
          <Text style={styles.kicker}>YOUR CRUMBSAVE</Text>
          <Text style={styles.title}>Orders & pickups</Text>
          <Text style={styles.body}>Your reservation tickets and bakery pickup details.</Text>
        </>
      }
      renderItem={({ item }) => <OrderCard order={item} />}
      ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
      ListEmptyComponent={
        ordersQuery.isLoading ? (
          <ActivityIndicator color={colors.forest} size="large" style={{ marginTop: 40 }} />
        ) : (
          <View style={styles.emptyCard}>
            <ShoppingBag color={colors.forest} size={24} />
            <Text style={styles.emptyTitle}>{ordersQuery.isError ? "Orders unavailable" : "No reservations yet"}</Text>
            <Text style={styles.body}>
              {ordersQuery.error instanceof Error ? ordersQuery.error.message : "Find a bakery bag and reserve it before pickup."}
            </Text>
            {ordersQuery.isError ? (
              <Pressable style={styles.retry} onPress={() => void ordersQuery.refetch()}>
                <RefreshCw color={colors.forest} size={15} />
                <Text style={styles.retryText}>Retry</Text>
              </Pressable>
            ) : null}
          </View>
        )
      }
    />
  );
}

function OrderCard({ order }: { order: OrderItem }) {
  const active = order.pickupStatus === "Reserved";
  return (
    <View style={styles.orderCard}>
      <View style={styles.orderHeading}>
        <Text style={styles.bakery} numberOfLines={1}>{order.businessName}</Text>
        <Text style={[styles.status, active ? styles.statusActive : styles.statusPast]}>{order.pickupStatus}</Text>
      </View>
      <Text style={styles.packageName}>{order.quantity} × {order.packageTitle}</Text>
      <View style={styles.metaRow}>
        <Clock3 color={colors.amber} size={15} />
        <Text style={styles.metaText}>{order.pickupTime}</Text>
      </View>
      <View style={styles.metaRow}>
        <MapPin color={colors.forest} size={15} />
        <Text style={styles.metaText} numberOfLines={2}>{order.businessAddress}, {order.businessCity}</Text>
      </View>
      {active ? (
        <View style={styles.ticket}>
          <Text style={styles.ticketLabel}>PICKUP CODE</Text>
          <Text selectable style={styles.pickupCode}>{order.pickupCode}</Text>
          <Text style={styles.ticketHint}>Show this code to bakery staff at handover.</Text>
        </View>
      ) : null}
      <View style={styles.orderFooter}>
        <Text style={styles.paymentText}>{order.payment?.method ?? "Payment"} · {order.payment?.status ?? "Pending"}</Text>
        <Text style={styles.price}>€{order.totalPrice.toFixed(2)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  content: { paddingHorizontal: 18, paddingBottom: 26 },
  kicker: { color: colors.amber, fontSize: 10, fontWeight: "800", letterSpacing: 1.2 },
  title: { color: colors.ink, fontSize: 28, lineHeight: 34, fontWeight: "800", marginTop: 5 },
  body: { color: colors.muted, fontSize: 14, lineHeight: 20, marginTop: 6, textAlign: "center" },
  orderCard: { backgroundColor: colors.white, borderRadius: 18, borderWidth: 1, borderColor: colors.line, padding: 16, marginTop: 16 },
  orderHeading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  bakery: { color: colors.forest, fontSize: 13, fontWeight: "700", flex: 1 },
  status: { overflow: "hidden", borderRadius: 14, paddingHorizontal: 9, paddingVertical: 5, fontSize: 10, fontWeight: "800" },
  statusActive: { color: "#92400E", backgroundColor: "#FEF3C7" },
  statusPast: { color: colors.forest, backgroundColor: colors.forestLight },
  packageName: { color: colors.ink, fontSize: 17, lineHeight: 22, fontWeight: "800", marginTop: 10, marginBottom: 10 },
  metaRow: { flexDirection: "row", alignItems: "flex-start", gap: 7, marginTop: 7 },
  metaText: { color: colors.muted, fontSize: 12, lineHeight: 17, flex: 1 },
  ticket: { alignItems: "center", padding: 14, marginTop: 15, borderRadius: 14, borderWidth: 1, borderStyle: "dashed", borderColor: "#8BAA91", backgroundColor: "#F4F8F3" },
  ticketLabel: { color: colors.muted, fontSize: 9, letterSpacing: 1.2, fontWeight: "800" },
  pickupCode: { color: colors.forest, fontSize: 25, letterSpacing: 1.2, fontWeight: "900", marginTop: 5 },
  ticketHint: { color: colors.muted, fontSize: 10, textAlign: "center", marginTop: 4 },
  orderFooter: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", borderTopWidth: 1, borderTopColor: colors.line, marginTop: 14, paddingTop: 12 },
  paymentText: { color: colors.muted, fontSize: 11, fontWeight: "600" },
  price: { color: colors.forest, fontSize: 17, fontWeight: "800" },
  centered: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.paper, paddingHorizontal: 30 },
  emptyIcon: { width: 54, height: 54, borderRadius: 17, alignItems: "center", justifyContent: "center", backgroundColor: colors.forestLight },
  button: { minHeight: 46, justifyContent: "center", paddingHorizontal: 20, borderRadius: 12, backgroundColor: colors.forest, marginTop: 18 },
  buttonText: { color: colors.white, fontWeight: "700", fontSize: 13 },
  emptyCard: { alignItems: "center", padding: 22, marginTop: 16, borderRadius: 18, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line },
  emptyTitle: { color: colors.ink, fontWeight: "800", fontSize: 16, marginTop: 9 },
  retry: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 13, padding: 10 },
  retryText: { color: colors.forest, fontWeight: "700", fontSize: 12 },
});