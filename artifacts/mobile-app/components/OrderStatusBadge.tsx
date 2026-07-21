import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useColors } from '@/hooks/useColors';
import { t } from '@/lib/i18n';
import { useAuth } from '@/context/AuthContext';

type Status = string;

function getStatusStyle(status: Status): { bg: string; text: string; dot: string } {
  switch (status) {
    case 'pending_review':
    case 'info_requested':
      return { bg: '#FEF3C7', text: '#92400E', dot: '#F59E0B' };
    case 'quoted':
      return { bg: '#EFF6FF', text: '#1E40AF', dot: '#3B82F6' };
    case 'accepted':
    case 'payment_submitted':
    case 'partial_payment':
      return { bg: '#F0FDF4', text: '#166534', dot: '#22C55E' };
    case 'payment_verified':
    case 'ordered':
    case 'supplier_preparing':
    case 'inspection':
      return { bg: '#F0F9FF', text: '#0C4A6E', dot: '#0EA5E9' };
    case 'shipped':
    case 'in_transit':
    case 'arrived':
    case 'customs':
    case 'out_for_delivery':
      return { bg: '#EEF2FF', text: '#3730A3', dot: '#6366F1' };
    case 'delivered':
      return { bg: '#F0FDF4', text: '#14532D', dot: '#16A34A' };
    case 'cancelled':
    case 'cancellation_requested':
    case 'rejected':
    case 'refunded':
      return { bg: '#FEF2F2', text: '#991B1B', dot: '#EF4444' };
    default:
      return { bg: '#F9FAFB', text: '#374151', dot: '#9CA3AF' };
  }
}

interface Props {
  status: Status;
  size?: 'sm' | 'md';
}

export function OrderStatusBadge({ status, size = 'md' }: Props) {
  const { lang } = useAuth();
  const style = getStatusStyle(status);

  return (
    <View style={[
      ss.badge,
      { backgroundColor: style.bg },
      size === 'sm' && ss.badgeSm,
    ]}>
      <View style={[ss.dot, { backgroundColor: style.dot }]} />
      <Text style={[ss.label, { color: style.text }, size === 'sm' && ss.labelSm]}>
        {t(status, lang)}
      </Text>
    </View>
  );
}

const ss = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    alignSelf: 'flex-start',
  },
  badgeSm: {
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  label: {
    fontSize: 13,
    fontFamily: 'Inter_500Medium',
  },
  labelSm: {
    fontSize: 11,
  },
});
