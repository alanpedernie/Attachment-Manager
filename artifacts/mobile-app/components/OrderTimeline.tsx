import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useColors } from '@/hooks/useColors';
import { t } from '@/lib/i18n';
import { useAuth } from '@/context/AuthContext';

// All statuses in order, excluding terminal negative states
const TIMELINE_STATUSES = [
  'pending_review',
  'info_requested',
  'quoted',
  'accepted',
  'payment_submitted',
  'partial_payment',
  'payment_verified',
  'ordered',
  'supplier_preparing',
  'inspection',
  'shipped',
  'in_transit',
  'arrived',
  'customs',
  'out_for_delivery',
  'delivered',
] as const;

const TERMINAL_NEGATIVE = new Set(['cancelled', 'cancellation_requested', 'rejected', 'refunded']);

function getStatusIndex(status: string) {
  return TIMELINE_STATUSES.indexOf(status as typeof TIMELINE_STATUSES[number]);
}

interface Props {
  currentStatus: string;
}

export function OrderTimeline({ currentStatus }: Props) {
  const colors = useColors();
  const { lang } = useAuth();
  const isNegative = TERMINAL_NEGATIVE.has(currentStatus);
  const currentIdx = getStatusIndex(currentStatus);

  if (isNegative) {
    return (
      <View style={[ss.negativeBox, { backgroundColor: '#FEF2F2', borderColor: '#FECACA' }]}>
        <Feather name="x-circle" size={20} color="#EF4444" />
        <Text style={[ss.negativeLabel, { color: '#991B1B' }]}>
          {t(currentStatus, lang)}
        </Text>
      </View>
    );
  }

  return (
    <View style={ss.container}>
      {TIMELINE_STATUSES.map((status, idx) => {
        const isDone = idx < currentIdx;
        const isCurrent = idx === currentIdx;
        const isFuture = idx > currentIdx;

        return (
          <View key={status} style={ss.step}>
            {/* Connector line above */}
            {idx > 0 && (
              <View style={[
                ss.connector,
                { backgroundColor: isDone || isCurrent ? colors.primary : colors.border },
              ]} />
            )}

            {/* Icon */}
            <View style={[
              ss.iconWrap,
              {
                backgroundColor: isDone ? colors.primary
                  : isCurrent ? colors.accent
                  : colors.muted,
                borderColor: isDone ? colors.primary
                  : isCurrent ? colors.accent
                  : colors.border,
              },
            ]}>
              {isDone ? (
                <Feather name="check" size={12} color="#FFFFFF" />
              ) : isCurrent ? (
                <View style={ss.activeDot} />
              ) : (
                <View style={[ss.futureDot, { backgroundColor: colors.border }]} />
              )}
            </View>

            {/* Label */}
            <Text style={[
              ss.stepLabel,
              {
                color: isDone ? colors.mutedForeground
                  : isCurrent ? colors.primary
                  : colors.border,
                fontFamily: isCurrent ? 'Inter_600SemiBold' : 'Inter_400Regular',
              },
            ]}>
              {t(status, lang)}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const ss = StyleSheet.create({
  container: {
    paddingVertical: 8,
  },
  step: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 2,
    position: 'relative',
    minHeight: 36,
  },
  connector: {
    position: 'absolute',
    left: 12,
    top: -18,
    width: 2,
    height: 20,
    marginLeft: -1,
  },
  iconWrap: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
    flexShrink: 0,
  },
  activeDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FFFFFF',
  },
  futureDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  stepLabel: {
    fontSize: 13,
    flexShrink: 1,
  },
  negativeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
  },
  negativeLabel: {
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
  },
});
