import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { Clock3, Leaf, MapPin, Minus, Plus, Search, Star, X } from "lucide-react-native";
import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "../../src/auth/AuthProvider";
import { apiRequest, resolveImageUri } from "../../src/lib/api";
import { colors } from "../../src/theme";
import type { OrderItem, PackageCategory, PackageItem } from "../../src/types/api";

type CategoryFilter = "All" | PackageCategory;

const categories: CategoryFilter[] = ["All", "Bread", "Pastry", "Sweets"];

export default function ExploreScreen() {
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<CategoryFilter>("All");
  const [selectedPackage, setSelectedPackage] = useState<PackageItem | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [feedback, setFeedback] = useState("");

  const packagesQuery = useQuery({
    queryKey: ["packages", category, search],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (category !== "All") params.set("category", category);
      if (search.trim()) params.set("search", search.trim());
      const suffix = params.size ? `?${params.toString()}` : "";
      const response = await apiRequest<{ packages: PackageItem[] }>(`/packages${suffix}`);
      return response.packages;
    },
  });

  const reserveMutation = useMutation({
    mutationFn: (item: PackageItem) =>
      apiRequest<{ order: OrderItem }>("/orders", {
        method: "POST",
        body: JSON.stringify({
          packageId: item.id,
          quantity,
          paymentMethod: "Cash",
        }),
      }),
    onSuccess: async () => {
      setSelectedPackage(null);
      setFeedback("Reserved. Your pickup code is available in Orders.");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["packages"] }),
        queryClient.invalidateQueries({ queryKey: ["orders"] }),
        queryClient.invalidateQueries({ queryKey: ["profile"] }),
      ]);
    },
  });

  const filteredPackages = useMemo(
    () => packagesQuery.data ?? [],
    [packagesQuery.data]
  );

  function openReservation(item: PackageItem) {
    setQuantity(1);
    setFeedback("");
    setSelectedPackage(item);
  }

  function confirmReservation() {
    if (!selectedPackage) return;
    if (!user) {
      setSelectedPackage(null);
      router.push("/(tabs)/account");
      return;
    }
    reserveMutation.mutate(selectedPackage);
  }

  return (
    <View style={styles.screen}>
      <FlatList
        data={filteredPackages}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={[styles.listContent, { paddingTop: insets.top + 10 }]}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={packagesQuery.isRefetching}
            onRefresh={() => void packagesQuery.refetch()}
            tintColor={colors.forest}
          />
        }
        ListHeaderComponent={
          <>
            <View style={styles.brandRow}>
              <View style={styles.brandMark}><Leaf color={colors.white} size={18} /></View>
              <View>
                <Text style={styles.brandName}>CrumbSave</Text>
                <Text style={styles.brandCaption}>GOOD FOOD, RESCUED</Text>
              </View>
            </View>
            <Text style={styles.heading}>Tonight&apos;s good finds</Text>
            <Text style={styles.subheading}>Fresh bakery bags, saved from waste and ready for pickup.</Text>
            <View style={styles.searchBox}>
              <Search color={colors.muted} size={18} />
              <TextInput
                accessibilityLabel="Search bakery bags"
                value={search}
                onChangeText={setSearch}
                placeholder="Search bread, bakery, city..."
                placeholderTextColor="#8A8178"
                returnKeyType="search"
                style={styles.searchInput}
              />
              {search.length > 0 && (
                <Pressable onPress={() => setSearch("")} hitSlop={10} accessibilityLabel="Clear search">
                  <X color={colors.muted} size={18} />
                </Pressable>
              )}
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryRow}>
              {categories.map((item) => (
                <Pressable
                  key={item}
                  accessibilityRole="button"
                  accessibilityState={{ selected: category === item }}
                  onPress={() => setCategory(item)}
                  style={[styles.categoryChip, category === item && styles.categoryChipActive]}
                >
                  <Text style={[styles.categoryText, category === item && styles.categoryTextActive]}>{item}</Text>
                </Pressable>
              ))}
            </ScrollView>
            {feedback ? <Text style={styles.successMessage}>{feedback}</Text> : null}
            <View style={styles.sectionHeading}>
              <Text style={styles.sectionTitle}>Available near you</Text>
              <Text style={styles.countText}>{filteredPackages.length} bags</Text>
            </View>
          </>
        }
        renderItem={({ item }) => (
          <PackageCard item={item} onPress={() => openReservation(item)} />
        )}
        ItemSeparatorComponent={() => <View style={{ height: 14 }} />}
        ListEmptyComponent={
          packagesQuery.isLoading ? (
            <ActivityIndicator color={colors.forest} style={{ marginTop: 48 }} size="large" />
          ) : (
            <View style={styles.emptyState}>
              <Text style={styles.emptyTitle}>{packagesQuery.isError ? "Could not load bags" : "No bags found"}</Text>
              <Text style={styles.emptyText}>
                {packagesQuery.error instanceof Error
                  ? packagesQuery.error.message
                  : "Try another category or search."}
              </Text>
              {packagesQuery.isError ? (
                <Pressable style={styles.retryButton} onPress={() => void packagesQuery.refetch()}>
                  <Text style={styles.retryText}>Try again</Text>
                </Pressable>
              ) : null}
            </View>
          )
        }
      />

      <Modal
        visible={selectedPackage !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedPackage(null)}
      >
        <View style={styles.modalScrim}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setSelectedPackage(null)} accessibilityLabel="Close reservation" />
          {selectedPackage ? (
            <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 20) + 18 }]}>
              <View style={styles.sheetHandle} />
              <View style={styles.sheetTitleRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.sheetEyebrow}>{selectedPackage.businessName}</Text>
                  <Text style={styles.sheetTitle}>{selectedPackage.title}</Text>
                </View>
                <Pressable onPress={() => setSelectedPackage(null)} hitSlop={12} accessibilityLabel="Close">
                  <X color={colors.ink} size={22} />
                </Pressable>
              </View>
              <View style={styles.pickupInfo}>
                <Clock3 color={colors.amber} size={17} />
                <Text style={styles.pickupText}>{selectedPackage.pickupTime}</Text>
                <MapPin color={colors.forest} size={16} />
                <Text numberOfLines={1} style={[styles.pickupText, { flex: 1 }]}>{selectedPackage.businessCity}</Text>
              </View>
              <View style={styles.quantityRow}>
                <View>
                  <Text style={styles.quantityLabel}>Number of bags</Text>
                  <Text style={styles.quantityHint}>€{selectedPackage.discountPrice.toFixed(2)} each</Text>
                </View>
                <View style={styles.stepper}>
                  <Pressable
                    accessibilityLabel="Decrease quantity"
                    disabled={quantity <= 1}
                    onPress={() => setQuantity((value) => Math.max(1, value - 1))}
                    style={styles.stepperButton}
                  ><Minus color={colors.ink} size={16} /></Pressable>
                  <Text style={styles.quantityValue}>{quantity}</Text>
                  <Pressable
                    accessibilityLabel="Increase quantity"
                    disabled={quantity >= selectedPackage.quantity || quantity >= 10}
                    onPress={() => setQuantity((value) => Math.min(selectedPackage.quantity, 10, value + 1))}
                    style={styles.stepperButton}
                  ><Plus color={colors.ink} size={16} /></Pressable>
                </View>
              </View>
              <View style={styles.totalRow}>
                <View>
                  <Text style={styles.totalLabel}>Cash on pickup</Text>
                  <Text style={styles.totalHint}>Payment is due at the bakery</Text>
                </View>
                <Text style={styles.totalPrice}>€{(selectedPackage.discountPrice * quantity).toFixed(2)}</Text>
              </View>
              {reserveMutation.isError ? <Text style={styles.errorMessage}>{reserveMutation.error.message}</Text> : null}
              <Pressable
                disabled={reserveMutation.isPending}
                onPress={confirmReservation}
                style={({ pressed }) => [styles.primaryButton, pressed && styles.buttonPressed, reserveMutation.isPending && styles.buttonDisabled]}
              >
                {reserveMutation.isPending ? <ActivityIndicator color={colors.white} /> : <Text style={styles.primaryButtonText}>{user ? "Reserve bags" : "Sign in to reserve"}</Text>}
              </Pressable>
            </View>
          ) : null}
        </View>
      </Modal>
    </View>
  );
}

function PackageCard({ item, onPress }: { item: PackageItem; onPress: () => void }) {
  return (
    <View style={styles.packageCard}>
      <Image source={{ uri: resolveImageUri(item.imageUrl) }} style={styles.packageImage} />
      <View style={styles.packageBody}>
        <View style={styles.packageTopline}>
          <Text style={styles.bakeryName} numberOfLines={1}>{item.businessName}</Text>
          {item.businessRating > 0 ? (
            <View style={styles.rating}>
              <Star color={colors.amber} fill={colors.amber} size={13} />
              <Text style={styles.ratingText}>{item.businessRating.toFixed(1)}</Text>
            </View>
          ) : null}
        </View>
        <Text style={styles.packageTitle}>{item.title}</Text>
        {item.description ? <Text style={styles.packageDescription} numberOfLines={2}>{item.description}</Text> : null}
        <View style={styles.packageMeta}>
          <View style={styles.metaItem}><Clock3 color={colors.amber} size={14} /><Text style={styles.metaText}>{item.pickupTime}</Text></View>
          <View style={styles.metaItem}><MapPin color={colors.forest} size={14} /><Text style={styles.metaText}>{item.businessCity}</Text></View>
        </View>
        <View style={styles.packageFooter}>
          <View>
            <Text style={styles.oldPrice}>€{item.price.toFixed(2)}</Text>
            <Text style={styles.price}>€{item.discountPrice.toFixed(2)}</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={onPress}
            style={({ pressed }) => [styles.reserveButton, pressed && styles.buttonPressed]}
          >
            <Text style={styles.reserveButtonText}>Reserve</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  listContent: { paddingHorizontal: 18, paddingBottom: 28 },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 24 },
  brandMark: { width: 38, height: 38, borderRadius: 12, backgroundColor: colors.forest, alignItems: "center", justifyContent: "center" },
  brandName: { color: colors.forest, fontSize: 18, fontWeight: "800" },
  brandCaption: { color: colors.muted, fontSize: 9, fontWeight: "700", letterSpacing: 1.1, marginTop: 2 },
  heading: { color: colors.ink, fontSize: 29, lineHeight: 34, fontWeight: "800", letterSpacing: 0 },
  subheading: { color: colors.muted, fontSize: 14, lineHeight: 20, marginTop: 6, marginBottom: 17 },
  searchBox: { minHeight: 48, borderRadius: 14, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.white, flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 13 },
  searchInput: { flex: 1, color: colors.ink, fontSize: 14, paddingVertical: 10 },
  categoryRow: { gap: 8, paddingTop: 14, paddingBottom: 3 },
  categoryChip: { minHeight: 38, paddingHorizontal: 15, borderRadius: 20, borderWidth: 1, borderColor: colors.line, alignItems: "center", justifyContent: "center", backgroundColor: colors.white },
  categoryChipActive: { backgroundColor: colors.forest, borderColor: colors.forest },
  categoryText: { color: colors.muted, fontSize: 13, fontWeight: "600" },
  categoryTextActive: { color: colors.white },
  sectionHeading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 21, marginBottom: 12 },
  sectionTitle: { color: colors.ink, fontSize: 17, fontWeight: "800" },
  countText: { color: colors.muted, fontSize: 12, fontWeight: "600" },
  successMessage: { color: colors.forest, backgroundColor: colors.forestLight, borderRadius: 12, overflow: "hidden", padding: 11, marginTop: 13, fontSize: 13, fontWeight: "600" },
  emptyState: { alignItems: "center", padding: 26, marginTop: 6, borderRadius: 18, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line },
  emptyTitle: { color: colors.ink, fontSize: 16, fontWeight: "700", textAlign: "center" },
  emptyText: { color: colors.muted, fontSize: 13, lineHeight: 19, textAlign: "center", marginTop: 6 },
  retryButton: { backgroundColor: colors.forest, borderRadius: 11, paddingHorizontal: 18, paddingVertical: 11, marginTop: 14 },
  retryText: { color: colors.white, fontSize: 13, fontWeight: "700" },
  packageCard: { backgroundColor: colors.white, borderRadius: 18, overflow: "hidden", borderWidth: 1, borderColor: colors.line },
  packageImage: { width: "100%", height: 180, backgroundColor: "#E9E4DC" },
  packageBody: { padding: 15 },
  packageTopline: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  bakeryName: { color: colors.forest, fontSize: 12, fontWeight: "700", flex: 1 },
  rating: { flexDirection: "row", alignItems: "center", gap: 4 },
  ratingText: { color: colors.ink, fontSize: 12, fontWeight: "700" },
  packageTitle: { color: colors.ink, fontSize: 19, lineHeight: 24, fontWeight: "800", marginTop: 5 },
  packageDescription: { color: colors.muted, fontSize: 13, lineHeight: 18, marginTop: 5 },
  packageMeta: { flexDirection: "row", flexWrap: "wrap", gap: 12, marginTop: 12 },
  metaItem: { flexDirection: "row", alignItems: "center", gap: 5 },
  metaText: { color: colors.muted, fontSize: 11, fontWeight: "600", flexShrink: 1 },
  packageFooter: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", borderTopWidth: 1, borderTopColor: colors.line, marginTop: 14, paddingTop: 12 },
  oldPrice: { color: colors.muted, textDecorationLine: "line-through", fontSize: 11 },
  price: { color: colors.forest, fontSize: 22, lineHeight: 27, fontWeight: "800" },
  reserveButton: { minHeight: 44, paddingHorizontal: 22, alignItems: "center", justifyContent: "center", backgroundColor: colors.forest, borderRadius: 12 },
  reserveButtonText: { color: colors.white, fontWeight: "700", fontSize: 13 },
  modalScrim: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(21, 28, 23, 0.48)" },
  sheet: { backgroundColor: colors.white, paddingHorizontal: 20, paddingTop: 11, borderTopLeftRadius: 24, borderTopRightRadius: 24 },
  sheetHandle: { width: 38, height: 4, borderRadius: 2, alignSelf: "center", backgroundColor: colors.line, marginBottom: 17 },
  sheetTitleRow: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  sheetEyebrow: { color: colors.forest, fontSize: 12, fontWeight: "700" },
  sheetTitle: { color: colors.ink, fontSize: 21, lineHeight: 26, fontWeight: "800", marginTop: 3 },
  pickupInfo: { flexDirection: "row", alignItems: "center", gap: 7, borderRadius: 12, backgroundColor: colors.paper, padding: 11, marginTop: 17 },
  pickupText: { color: colors.ink, fontSize: 11, fontWeight: "600" },
  quantityRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 18, borderBottomWidth: 1, borderBottomColor: colors.line },
  quantityLabel: { color: colors.ink, fontSize: 14, fontWeight: "700" },
  quantityHint: { color: colors.muted, fontSize: 12, marginTop: 4 },
  stepper: { flexDirection: "row", alignItems: "center", gap: 14 },
  stepperButton: { width: 40, height: 40, borderRadius: 11, borderWidth: 1, borderColor: colors.line, alignItems: "center", justifyContent: "center" },
  quantityValue: { color: colors.ink, fontSize: 16, fontWeight: "800", minWidth: 16, textAlign: "center" },
  totalRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 17 },
  totalLabel: { color: colors.forest, fontSize: 13, fontWeight: "700" },
  totalHint: { color: colors.muted, fontSize: 11, marginTop: 4 },
  totalPrice: { color: colors.forest, fontSize: 25, fontWeight: "800" },
  primaryButton: { minHeight: 50, borderRadius: 13, backgroundColor: colors.forest, alignItems: "center", justifyContent: "center", marginTop: 3 },
  primaryButtonText: { color: colors.white, fontSize: 14, fontWeight: "800" },
  buttonPressed: { opacity: 0.84 },
  buttonDisabled: { opacity: 0.6 },
  errorMessage: { color: colors.danger, backgroundColor: colors.dangerLight, borderRadius: 11, padding: 10, fontSize: 12, marginBottom: 11 },
});