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
import { router, useLocalSearchParams } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';
import { useAuth } from '@/context/AuthContext';
import { OrderStatusBadge } from '@/components/OrderStatusBadge';
import { t } from '@/lib/i18n';
import { customFetch } from '@workspace/api-client-react';
import type { Order } from '@workspace/api-client-react';

export default function CustomerDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { lang } = useAuth();

  const { data: ordersData, isLoading, isError, refetch, isFetching } = useQuery({
    queryKey: ['agent-customer-orders', id],
    queryFn: () => customFetch<{ orders: Order[] }>(`/api/agent/customers/${id}/orders`),
    enabled: !!id,
  });
  const orders = ordersData?.orders;

  const formatDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    } catch {
      return iso;
    }
  };

  return (
    <View style={[ss.flex, { backgroundColor: colors.background }]}>
      {/* Back button */}
      <View style={[
        ss.backWrap,
        { top: Platform.OS === 'web' ? insets.top + 67 : insets.top + 8 },
      ]}>
        <Pressable
          style={({ pressed }) => [ss.backBtn, { backgroundColor: colors.card, opacity: pressed ? 0.7 : 1 }]}
          onPress={() => router.back()}
        >
          <Feather name="arrow-left" size={20} color={colors.foreground} />
        </Pressable>
      </View>

      {isLoading ? (
        <View style={ss.center}><ActivityIndicator color={colors.primary} size="large" /></View>
      ) : isError ? (
        <View style={ss.center}>
          <Feather name="alert-circle" size={40} color={colors.destructive} />
          <Text style={[ss.emptyTitle, { color: colors.foreground }]}>{t('error', lang)}</Text>
          <Pressable onPress={() => refetch()} style={[ss.btn, { backgroundColor: colors.primary }]}>
            <Text style={ss.btnText}>{t('retry', lang)}</Text>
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
                <Text style={[ss.orderDate, { color: colors.mutedForeground }]}>{formatDate(item.createdAt)}</Text>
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
            {
              paddingTop: Platform.OS === 'web' ? insets.top + 67 + 52 : insets.top + 60,
              paddingBottom: insets.bottom + (Platform.OS === 'web' ? 34 : 32),
            },
          ]}
          refreshControl={
            <RefreshControl refreshing={isFetching && !isLoading} onRefresh={refetch} tintColor={colors.primary} />
          }
          scrollEnabled={!!(orders ?? []).length}
          ListHeaderComponent={
            <Text style={[ss.sectionTitle, { color: colors.foreground }]}>
              Customer Orders
            </Text>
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

const ss = StyleSheet.create({
  flex: { flex: 1 },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    padding: 32,
  },
  backWrap: { position: 'absolute', left: 16, zIndex: 10 },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  listContent: { padding: 16 },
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
  orderRef: { fontSize: 14, fontFamily: 'Inter_600SemiBold' },
  orderDate: { fontSize: 12, fontFamily: 'Inter_400Regular' },
  productName: { fontSize: 15, fontFamily: 'Inter_500Medium' },
  orderFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  btn: { paddingHorizontal: 24, paddingVertical: 12, borderRadius: 10 },
  btnText: { color: '#FFFFFF', fontFamily: 'Inter_600SemiBold', fontSize: 15 },
});
