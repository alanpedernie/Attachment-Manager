import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { useColors } from '@/hooks/useColors';
import { useAuth } from '@/context/AuthContext';
import { OrderStatusBadge } from '@/components/OrderStatusBadge';
import { OrderTimeline } from '@/components/OrderTimeline';
import { t } from '@/lib/i18n';
import { useGetOrder, useAcceptQuotation, useRejectQuotation, useCancelOrder } from '@workspace/api-client-react';

export default function OrderDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const orderId = parseInt(id ?? '', 10);
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { lang } = useAuth();
  const qc = useQueryClient();

  const { data: order, isLoading, isError, refetch } = useGetOrder(orderId, {
    query: { enabled: !!orderId },
  });

  const acceptMutation = useAcceptQuotation({
    mutation: {
      onSuccess: () => {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        qc.invalidateQueries({ queryKey: ['/api/orders'] });
        refetch();
      },
    },
  });

  const rejectMutation = useRejectQuotation({
    mutation: {
      onSuccess: () => {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        qc.invalidateQueries({ queryKey: ['/api/orders'] });
        refetch();
      },
    },
  });

  const cancelMutation = useCancelOrder({
    mutation: {
      onSuccess: () => {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        qc.invalidateQueries({ queryKey: ['/api/orders'] });
        refetch();
      },
    },
  });

  const handleAccept = () => {
    const doAccept = () => acceptMutation.mutate({ id: orderId });
    if (Platform.OS === 'web') {
      doAccept();
    } else {
      Alert.alert('Accept Quote', 'Are you sure you want to accept this quotation?', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Accept', onPress: doAccept },
      ]);
    }
  };

  const handleReject = () => {
    const doReject = () => rejectMutation.mutate({ id: orderId });
    if (Platform.OS === 'web') {
      doReject();
    } else {
      Alert.alert('Reject Quote', 'Are you sure you want to reject this quotation?', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Reject', style: 'destructive', onPress: doReject },
      ]);
    }
  };

  const handleCancel = () => {
    const doCancel = () => cancelMutation.mutate({ id: orderId, data: { reason: 'Customer requested cancellation' } });
    if (Platform.OS === 'web') {
      doCancel();
    } else {
      Alert.alert('Cancel Order', 'Are you sure you want to cancel this order?', [
        { text: 'No', style: 'cancel' },
        { text: 'Cancel Order', style: 'destructive', onPress: doCancel },
      ]);
    }
  };

  const formatDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleDateString('en-GB', {
        day: 'numeric', month: 'short', year: 'numeric',
        hour: '2-digit', minute: '2-digit',
      });
    } catch {
      return iso;
    }
  };

  if (isLoading) {
    return (
      <View style={[ss.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  if (isError || !order) {
    return (
      <View style={[ss.center, { backgroundColor: colors.background }]}>
        <Feather name="alert-circle" size={40} color={colors.destructive} />
        <Text style={[ss.emptyTitle, { color: colors.foreground }]}>{t('error', lang)}</Text>
        <Pressable onPress={() => router.back()} style={[ss.btn, { backgroundColor: colors.primary }]}>
          <Text style={ss.btnText}>Go Back</Text>
        </Pressable>
      </View>
    );
  }

  const canAcceptReject = order.status === 'quoted' && order.quotation;
  const canCancel = ['pending_review', 'info_requested', 'quoted'].includes(order.status);

  return (
    <View style={[ss.flex, { backgroundColor: colors.background }]}>
      {/* Back */}
      <View style={[ss.backWrap, { top: Platform.OS === 'web' ? insets.top + 67 : insets.top + 8 }]}>
        <Pressable
          style={({ pressed }) => [ss.backBtn, { backgroundColor: colors.card, opacity: pressed ? 0.7 : 1 }]}
          onPress={() => router.back()}
        >
          <Feather name="arrow-left" size={20} color={colors.foreground} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={[
          ss.content,
          {
            paddingTop: Platform.OS === 'web' ? insets.top + 67 + 52 : insets.top + 60,
            paddingBottom: insets.bottom + (Platform.OS === 'web' ? 34 : 32),
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={ss.header}>
          <View>
            <Text style={[ss.orderId, { color: colors.primary }]}>Order #{order.id}</Text>
            <Text style={[ss.orderDate, { color: colors.mutedForeground }]}>
              {formatDate(order.createdAt)}
            </Text>
          </View>
          <OrderStatusBadge status={order.status} />
        </View>

        {/* Product info */}
        <View style={[ss.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[ss.cardTitle, { color: colors.mutedForeground }]}>ORDER DETAILS</Text>
          {order.productName && (
            <Row label="Product" value={order.productName} colors={colors} />
          )}
          <Row label="Platform" value={order.platform} colors={colors} />
          <Row label={t('quantity', lang)} value={String(order.quantity)} colors={colors} />
          {order.color && <Row label="Color" value={order.color} colors={colors} />}
          {order.size && <Row label="Size" value={order.size} colors={colors} />}
          {order.model && <Row label="Model" value={order.model} colors={colors} />}
          {order.customerNotes && (
            <Row label={t('notes', lang)} value={order.customerNotes} colors={colors} />
          )}
        </View>

        {/* Quotation */}
        {order.quotation && (
          <View style={[ss.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[ss.cardTitle, { color: colors.mutedForeground }]}>{t('quotation', lang).toUpperCase()}</Text>
            <Row label={t('productPrice', lang)} value={`$${order.quotation.productPrice.toFixed(2)}`} colors={colors} />
            <Row label={t('localDelivery', lang)} value={`$${order.quotation.localDelivery.toFixed(2)}`} colors={colors} />
            <Row label={t('shipping', lang)} value={`$${order.quotation.shippingEstimate.toFixed(2)}`} colors={colors} />
            {order.quotation.otherCharges ? (
              <Row label="Other" value={`$${order.quotation.otherCharges.toFixed(2)}`} colors={colors} />
            ) : null}
            <View style={[ss.totalRow, { borderTopColor: colors.border }]}>
              <Text style={[ss.totalLabel, { color: colors.foreground }]}>{t('totalPrice', lang)}</Text>
              <Text style={[ss.totalValue, { color: colors.accent }]}>
                ${order.quotation.totalPrice.toFixed(2)}
              </Text>
            </View>
            {order.quotation.notes && (
              <Text style={[ss.quoteNotes, { color: colors.mutedForeground }]}>{order.quotation.notes}</Text>
            )}
          </View>
        )}

        {/* Accept/Reject */}
        {canAcceptReject && (
          <View style={ss.actionRow}>
            <Pressable
              style={({ pressed }) => [
                ss.actionBtn,
                { backgroundColor: colors.destructive, opacity: pressed || rejectMutation.isPending ? 0.8 : 1 },
              ]}
              onPress={handleReject}
              disabled={rejectMutation.isPending || acceptMutation.isPending}
            >
              {rejectMutation.isPending
                ? <ActivityIndicator color="#FFF" size="small" />
                : <Text style={ss.actionBtnText}>{t('rejectQuote', lang)}</Text>
              }
            </Pressable>
            <Pressable
              style={({ pressed }) => [
                ss.actionBtn,
                { backgroundColor: '#16A34A', opacity: pressed || acceptMutation.isPending ? 0.8 : 1 },
              ]}
              onPress={handleAccept}
              disabled={acceptMutation.isPending || rejectMutation.isPending}
            >
              {acceptMutation.isPending
                ? <ActivityIndicator color="#FFF" size="small" />
                : <Text style={ss.actionBtnText}>{t('acceptQuote', lang)}</Text>
              }
            </Pressable>
          </View>
        )}

        {/* Timeline */}
        <View style={[ss.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[ss.cardTitle, { color: colors.mutedForeground }]}>STATUS TIMELINE</Text>
          <OrderTimeline currentStatus={order.status} />
        </View>

        {/* Cancel */}
        {canCancel && (
          <Pressable
            style={({ pressed }) => [
              ss.cancelBtn,
              { borderColor: colors.destructive, opacity: pressed || cancelMutation.isPending ? 0.8 : 1 },
            ]}
            onPress={handleCancel}
            disabled={cancelMutation.isPending}
          >
            {cancelMutation.isPending
              ? <ActivityIndicator color={colors.destructive} size="small" />
              : <Text style={[ss.cancelBtnText, { color: colors.destructive }]}>{t('cancelOrder', lang)}</Text>
            }
          </Pressable>
        )}
      </ScrollView>
    </View>
  );
}

function Row({ label, value, colors }: { label: string; value: string; colors: ReturnType<typeof useColors> }) {
  return (
    <View style={[rowSs.row, { borderBottomColor: colors.border }]}>
      <Text style={[rowSs.label, { color: colors.mutedForeground }]}>{label}</Text>
      <Text style={[rowSs.value, { color: colors.foreground }]}>{value}</Text>
    </View>
  );
}

const rowSs = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: 10,
    borderBottomWidth: 1,
    gap: 12,
  },
  label: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    flexShrink: 0,
  },
  value: {
    fontSize: 14,
    fontFamily: 'Inter_500Medium',
    textAlign: 'right',
    flex: 1,
  },
});

const ss = StyleSheet.create({
  flex: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24 },
  emptyTitle: { fontSize: 16, fontFamily: 'Inter_500Medium', textAlign: 'center' },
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
  content: { paddingHorizontal: 16, gap: 16 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  orderId: { fontSize: 20, fontFamily: 'Inter_700Bold' },
  orderDate: { fontSize: 13, fontFamily: 'Inter_400Regular', marginTop: 2 },
  card: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    gap: 0,
  },
  cardTitle: {
    fontSize: 11,
    fontFamily: 'Inter_600SemiBold',
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    marginTop: 4,
  },
  totalLabel: { fontSize: 15, fontFamily: 'Inter_600SemiBold' },
  totalValue: { fontSize: 20, fontFamily: 'Inter_700Bold' },
  quoteNotes: { fontSize: 13, fontFamily: 'Inter_400Regular', marginTop: 8, fontStyle: 'italic' },
  actionRow: { flexDirection: 'row', gap: 12 },
  actionBtn: {
    flex: 1,
    height: 50,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBtnText: { color: '#FFFFFF', fontSize: 15, fontFamily: 'Inter_600SemiBold' },
  cancelBtn: {
    height: 48,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: { fontSize: 15, fontFamily: 'Inter_600SemiBold' },
  btn: { paddingHorizontal: 24, paddingVertical: 12, borderRadius: 10 },
  btnText: { color: '#FFFFFF', fontFamily: 'Inter_600SemiBold', fontSize: 15 },
});
