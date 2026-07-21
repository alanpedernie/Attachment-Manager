import React, { useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
  Platform,
} from 'react-native';
import { router } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';
import { useAuth } from '@/context/AuthContext';
import { ProductCard, type Product } from '@/components/ProductCard';
import { t } from '@/lib/i18n';
import { customFetch } from '@workspace/api-client-react';

// ─── Customer: Gallery ──────────────────────────────────────────────────────

function GalleryScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { token, lang } = useAuth();
  const domain = process.env['EXPO_PUBLIC_DOMAIN'] ?? '';
  const [search, setSearch] = useState('');

  const { data: galleryData, isLoading, isError, refetch, isFetching } = useQuery({
    queryKey: ['gallery'],
    queryFn: () => customFetch<{ total: number; products: Product[] }>('/api/gallery'),
  });

  const products = galleryData?.products ?? [];
  const filtered = products.filter((p: Product) =>
    !search || p.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <View style={[ss.flex, { backgroundColor: colors.background }]}>
      {/* Search bar */}
      <View style={[
        ss.searchWrap,
        {
          backgroundColor: colors.background,
          borderBottomColor: colors.border,
          paddingTop: Platform.OS === 'web' ? insets.top + 67 : insets.top + 8,
        },
      ]}>
        <View style={[ss.searchBar, { backgroundColor: colors.muted, borderColor: colors.border }]}>
          <Feather name="search" size={16} color={colors.mutedForeground} />
          <TextInput
            style={[ss.searchInput, { color: colors.foreground }]}
            value={search}
            onChangeText={setSearch}
            placeholder={t('searchProducts', lang)}
            placeholderTextColor={colors.mutedForeground}
          />
          {search ? (
            <Pressable onPress={() => setSearch('')}>
              <Feather name="x" size={16} color={colors.mutedForeground} />
            </Pressable>
          ) : null}
        </View>
      </View>

      {isLoading ? (
        <View style={ss.center}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      ) : isError ? (
        <View style={ss.center}>
          <Feather name="alert-circle" size={40} color={colors.destructive} />
          <Text style={[ss.emptyTitle, { color: colors.foreground }]}>{t('error', lang)}</Text>
          <Pressable onPress={() => refetch()} style={[ss.retryBtn, { backgroundColor: colors.primary }]}>
            <Text style={ss.retryBtnText}>{t('retry', lang)}</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => (
            <ProductCard
              product={item}
              domain={domain}
              token={token}
              onPress={() => router.push(`/product/${item.slug}`)}
            />
          )}
          contentContainerStyle={[
            ss.listContent,
            { paddingBottom: insets.bottom + (Platform.OS === 'web' ? 84 : 96) },
          ]}
          refreshControl={
            <RefreshControl refreshing={isFetching && !isLoading} onRefresh={refetch} tintColor={colors.primary} />
          }
          scrollEnabled={!!filtered.length}
          ListEmptyComponent={
            <View style={ss.center}>
              <Feather name="package" size={48} color={colors.mutedForeground} />
              <Text style={[ss.emptyTitle, { color: colors.foreground }]}>{t('noProducts', lang)}</Text>
            </View>
          }
          ListHeaderComponent={
            <Text style={[ss.sectionTitle, { color: colors.foreground }]}>
              {t('gallery', lang)}
            </Text>
          }
        />
      )}
    </View>
  );
}

// ─── Agent: Customers ───────────────────────────────────────────────────────

interface AgentCustomer {
  id: string;
  email: string | null;
  firstName: string | null;
  lastName: string | null;
  orderCount?: number;
}

function AgentCustomersScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { lang } = useAuth();

  const { data: customersData, isLoading, isError, refetch, isFetching } = useQuery({
    queryKey: ['agent-customers'],
    queryFn: () => customFetch<{ customers: AgentCustomer[] }>('/api/agent/customers'),
  });
  const customers = customersData?.customers;

  const displayName = (c: AgentCustomer) =>
    [c.firstName, c.lastName].filter(Boolean).join(' ') || c.email || 'Customer';

  return (
    <View style={[ss.flex, { backgroundColor: colors.background }]}>
      {isLoading ? (
        <View style={ss.center}><ActivityIndicator color={colors.primary} size="large" /></View>
      ) : isError ? (
        <View style={ss.center}>
          <Feather name="alert-circle" size={40} color={colors.destructive} />
          <Text style={[ss.emptyTitle, { color: colors.foreground }]}>{t('error', lang)}</Text>
          <Pressable onPress={() => refetch()} style={[ss.retryBtn, { backgroundColor: colors.primary }]}>
            <Text style={ss.retryBtnText}>{t('retry', lang)}</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={customers ?? []}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <Pressable
              style={({ pressed }) => [
                ss.customerCard,
                { backgroundColor: colors.card, borderColor: colors.border, opacity: pressed ? 0.85 : 1 },
              ]}
              onPress={() => router.push(`/customer/${item.id}` as never)}
            >
              <View style={[ss.customerAvatar, { backgroundColor: colors.primary }]}>
                <Text style={ss.customerAvatarText}>
                  {displayName(item).charAt(0).toUpperCase()}
                </Text>
              </View>
              <View style={ss.customerInfo}>
                <Text style={[ss.customerName, { color: colors.foreground }]}>{displayName(item)}</Text>
                {item.email && (
                  <Text style={[ss.customerEmail, { color: colors.mutedForeground }]}>{item.email}</Text>
                )}
                {typeof item.orderCount === 'number' && (
                  <Text style={[ss.customerOrders, { color: colors.mutedForeground }]}>
                    {item.orderCount} {item.orderCount === 1 ? 'order' : 'orders'}
                  </Text>
                )}
              </View>
              <Feather name="chevron-right" size={20} color={colors.mutedForeground} />
            </Pressable>
          )}
          contentContainerStyle={[
            ss.listContent,
            { paddingBottom: insets.bottom + (Platform.OS === 'web' ? 84 : 96) },
          ]}
          refreshControl={
            <RefreshControl refreshing={isFetching && !isLoading} onRefresh={refetch} tintColor={colors.primary} />
          }
          scrollEnabled={!!(customers ?? []).length}
          ListHeaderComponent={
            <Text style={[ss.sectionTitle, { color: colors.foreground }]}>{t('myCustomers', lang)}</Text>
          }
          ListEmptyComponent={
            <View style={ss.center}>
              <Feather name="users" size={48} color={colors.mutedForeground} />
              <Text style={[ss.emptyTitle, { color: colors.foreground }]}>{t('noCustomers', lang)}</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

export default function HomeTab() {
  const { isAgent } = useAuth();
  return isAgent ? <AgentCustomersScreen /> : <GalleryScreen />;
}

const ss = StyleSheet.create({
  flex: { flex: 1 },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    padding: 32,
  },
  searchWrap: {
    paddingHorizontal: 16,
    paddingBottom: 10,
    borderBottomWidth: 1,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
    padding: 0,
  },
  listContent: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 22,
    fontFamily: 'Inter_700Bold',
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 16,
    fontFamily: 'Inter_500Medium',
    textAlign: 'center',
  },
  retryBtn: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 10,
    marginTop: 4,
  },
  retryBtnText: {
    color: '#FFFFFF',
    fontFamily: 'Inter_600SemiBold',
    fontSize: 15,
  },
  // Agent customers
  customerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 10,
  },
  customerAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  customerAvatarText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontFamily: 'Inter_700Bold',
  },
  customerInfo: {
    flex: 1,
    gap: 2,
  },
  customerName: {
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
  },
  customerEmail: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
  },
  customerOrders: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
  },
});
