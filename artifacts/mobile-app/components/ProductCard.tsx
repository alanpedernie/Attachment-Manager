import React from 'react';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useColors } from '@/hooks/useColors';
import { useAuth } from '@/context/AuthContext';
import { t } from '@/lib/i18n';

export interface Product {
  id: number;
  name: string;
  slug: string;
  platform?: string | null;
  category?: string | null;
  basePrice?: number | null;
  currency?: string | null;
  description?: string | null;
  thumbnailUrl?: string | null;
  imageUrls?: string[];
}

interface Props {
  product: Product;
  onPress: () => void;
  domain: string;
  token: string | null;
}

export function ProductCard({ product, onPress, domain, token }: Props) {
  const colors = useColors();
  const { lang } = useAuth();

  const imageUri = product.thumbnailUrl
    ? `https://${domain}${product.thumbnailUrl.startsWith('/') ? '' : '/api/gallery/image/objects/'}${product.thumbnailUrl}`
    : null;

  const headers = token ? { Authorization: `Bearer ${token}` } : undefined;

  return (
    <Pressable
      style={({ pressed }) => [
        ss.card,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
          opacity: pressed ? 0.85 : 1,
        },
      ]}
      onPress={onPress}
    >
      {/* Image */}
      <View style={[ss.imageWrap, { backgroundColor: colors.secondary }]}>
        {imageUri ? (
          <Image
            source={{ uri: imageUri, headers }}
            style={ss.image}
            contentFit="contain"
            transition={200}
          />
        ) : (
          <View style={ss.imagePlaceholder}>
            <Feather name="image" size={32} color={colors.mutedForeground} />
          </View>
        )}
        {product.platform && (
          <View style={[ss.platformBadge, { backgroundColor: colors.primary }]}>
            <Text style={ss.platformText}>{product.platform}</Text>
          </View>
        )}
      </View>

      {/* Info */}
      <View style={ss.info}>
        <Text style={[ss.name, { color: colors.foreground }]} numberOfLines={2}>
          {product.name}
        </Text>
        {product.category && (
          <Text style={[ss.category, { color: colors.mutedForeground }]} numberOfLines={1}>
            {product.category}
          </Text>
        )}
        <View style={ss.footer}>
          <Text style={[ss.askPrice, { color: colors.accent }]}>
            {t('askForPrice', lang)}
          </Text>
          <Feather name="chevron-right" size={16} color={colors.accent} />
        </View>
      </View>
    </Pressable>
  );
}

const ss = StyleSheet.create({
  card: {
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 12,
  },
  imageWrap: {
    height: 180,
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  imagePlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  platformBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  platformText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontFamily: 'Inter_600SemiBold',
  },
  info: {
    padding: 12,
    gap: 4,
  },
  name: {
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
    lineHeight: 20,
  },
  category: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  askPrice: {
    fontSize: 13,
    fontFamily: 'Inter_600SemiBold',
  },
});
