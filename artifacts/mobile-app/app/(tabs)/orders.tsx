import React from 'react';
import {
  ActivityIndicator,
  FlatList,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';
import { useAuth } from '@/context/AuthContext';
import { OrderStatusBadge } from '@/components/OrderStatusBadge';
import { t } from '@/lib/i18n';
import { customFetch, useListMyOrders } from '@workspace/api-client-react';
import type { Order } from '@workspace/api-client-react';

// ─── Customer: My Orders ────────────────────────────────────────────────────

function CustomerOrdersScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { lang } = useAuth();

  const { data: orders, isLoading, isError, refetch, isFetching } = useListMyOrders({
    query: { refetchOnWindowFocus: true },
  });

  const formatDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    } catch {
      return iso;
    }
  };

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
          data={orders ?? []}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => (
            <Pressable
              style={({ pressed }) => [
                ss.orderCard,
                { backgroundColor: colors.card, borderColor: colors.border, opacity: pressed ? 0.85 : 1 },
              ]}
              onPress={() => router.push(`/order/${item.id}`)}
            >
              <View style={ss.orderHeader}>
                <Text style={[ss.orderRef, { color: colors.primary }]}>
                  {t('orderRef', lang)} #{item.id}
                </Text>
                <Text style={[ss.orderDate, { color: colors.mutedForeground }]}>
                  {formatDate(item.createdAt)}
                </Text>
              </View>

              {item.productName && (
                <Text style={[ss.productName, { color: colors.foreground }]} numberOfLines={1}>
                  {item.productName}
                </Text>
              )}

              <View style={ss.orderMeta}>
                <View style={[ss.metaPill, { backgroundColor: colors.muted }]}>
                  <Text style={[ss.metaText, { color: colors.mutedForeground }]}>{item.platform}</Text>
                </View>
                <View style={[ss.metaPill, { backgroundColor: colors.muted }]}>
                  <Text style={[ss.metaText, { color: colors.mutedForeground }]}>
                    Qty: {item.quantity}
                  </Text>
                </View>
              </View>

              <View style={ss.orderFooter}>
                <OrderStatusBadge status={item.status} size="sm" />
                <Feather name="chevron-right" size={18} color={colors.mutedForeground} />
              </View>
            </Pressable>
          )}
          contentContainerStyle={[
            ss.listContent,
            { paddingBottom: insets.bottom + (Platform.OS === 'web' ? 84 : 96) },
          ]}
          refreshControl={
            <RefreshControl refreshing={isFetching && !isLoading} onRefresh={refetch} tintColor={colors.primary} />
          }
          scrollEnabled={!!(orders ?? []).length}
          ListHeaderComponent={
            <Text style={[ss.sectionTitle, { color: colors.foreground }]}>{t('myOrders', lang)}</Text>
          }
          ListEmptyComponent={
            <View style={ss.center}>
              <Feather name="shopping-bag" size={48} color={colors.mutedForeground} />
              <Text style={[ss.emptyTitle, { color: colors.foreground }]}>{t('noOrders', lang)}</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

// ─── Agent: Orders ──────────────────────────────────────────────────────────

function AgentOrdersScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { lang } = useAuth();

  const { data: agentOrdersData, isLoading, isError, refetch, isFetching } = useQuery({
    queryKey: ['agent-orders'],
    queryFn: () => customFetch<{ orders: Order[] }>('/api/agent/orders'),
  });
  const orders = agentOrdersData?.orders;

  const formatDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    } catch {
      return iso;
    }
  };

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
          data={orders ?? []}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => (
            <Pressable
              style={({ pressed }) => [
                ss.orderCard,
                { backgroundColor: colors.card, borderColor: colors.border, opacity: pressed ? 0.85 : 1 },
              ]}
              onPress={() => router.push(`/order/${item.id}`)}
            >
              <View style={ss.orderHeader}>
                <Text style={[ss.orderRef, { color: colors.primary }]}>Order #{item.id}</Text>
                <Text style={[ss.orderDate, { color: colors.mutedForeground }]}>
                  {formatDate(item.createdAt)}
                </Text>
              </View>
              {item.productName && (
                <Text style={[ss.productName, { color: colors.foreground }]} numberOfLines={1}>
                  {item.productName}
                </Text>
              )}
              <View style={ss.orderFooter}>
                <OrderStatusBadge status={item.status} size="sm" />
                <Feather name="chevron-right" size={18} color={colors.mutedForeground} />
              </View>
            </Pressable>
          )}
          contentContainerStyle={[
            ss.listContent,
            { paddingBottom: insets.bottom + (Platform.OS === 'web' ? 84 : 96) },
          ]}
          refreshControl={
            <RefreshControl refreshing={isFetching && !isLoading} onRefresh={refetch} tintColor={colors.primary} />
          }
          scrollEnabled={!!(orders ?? []).length}
          ListHeaderComponent={
            <Text style={[ss.sectionTitle, { color: colors.foreground }]}>{t('agentOrders', lang)}</Text>
          }
          ListEmptyComponent={
            <View style={ss.center}>
              <Feather name="clipboard" size={48} color={colors.mutedForeground} />
              <Text style={[ss.emptyTitle, { color: colors.foreground }]}>{t('noOrders', lang)}</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

export default function OrdersTab() {
  const { isAgent } = useAuth();
  return isAgent ? <AgentOrdersScreen /> : <CustomerOrdersScreen />;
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
  orderCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    marginBottom: 12,
    gap: 10,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  orderRef: {
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
  },
  orderDate: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
  },
  productName: {
    fontSize: 15,
    fontFamily: 'Inter_500Medium',
  },
  orderMeta: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  metaPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  metaText: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
  },
  orderFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});
