import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  FlatList,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { Feather } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { useColors } from '@/hooks/useColors';
import { useAuth } from '@/context/AuthContext';
import { t } from '@/lib/i18n';
import { customFetch } from '@workspace/api-client-react';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface ProductImage {
  id: number;
  objectPath: string;
  isPrimary?: boolean;
}

interface ProductDetail {
  id: number;
  name: string;
  slug: string;
  platform?: string | null;
  category?: string | null;
  description?: string | null;
  basePrice?: number | null;
  currency?: string | null;
  images?: ProductImage[];
}

export default function ProductDetailScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { token, lang } = useAuth();
  const qc = useQueryClient();
  const domain = process.env['EXPO_PUBLIC_DOMAIN'] ?? '';

  const [quantity, setQuantity] = useState('1');
  const [notes, setNotes] = useState('');
  const [selectedImage, setSelectedImage] = useState(0);
  const [showInquiryForm, setShowInquiryForm] = useState(false);

  const { data: productData, isLoading, isError } = useQuery({
    queryKey: ['product', slug],
    queryFn: () => customFetch<{ product: ProductDetail }>(`/api/gallery/${slug}`),
    enabled: !!slug,
  });
  const product = productData?.product;

  const inquiryMutation = useMutation({
    mutationFn: (payload: { quantity: number; customerNotes?: string }) =>
      customFetch<{ success: boolean }>(`/api/gallery/${slug}/inquiry`, {
        method: 'POST',
        body: JSON.stringify(payload),
        headers: { 'Content-Type': 'application/json' },
      }),
    onSuccess: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      qc.invalidateQueries({ queryKey: ['orders'] });
      setShowInquiryForm(false);
      if (Platform.OS === 'web') {
        alert('Your inquiry has been submitted! We\'ll get back to you soon.');
        router.back();
      } else {
        Alert.alert('Inquiry Sent!', 'Your inquiry has been submitted. We\'ll get back to you soon.', [
          { text: 'OK', onPress: () => router.back() },
        ]);
      }
    },
    onError: (e: Error) => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      if (Platform.OS === 'web') {
        alert(e.message || 'Failed to submit inquiry');
      } else {
        Alert.alert('Error', e.message || 'Failed to submit inquiry');
      }
    },
  });

  const getImageUri = (path: string) => {
    if (!path) return null;
    if (path.startsWith('http')) return path;
    return `https://${domain}/api/gallery/image/objects/${path}`;
  };

  const headers = token ? { Authorization: `Bearer ${token}` } : undefined;

  const handleSubmitInquiry = () => {
    const qty = parseInt(quantity, 10);
    if (!qty || qty < 1) {
      if (Platform.OS === 'web') alert('Please enter a valid quantity');
      else Alert.alert('Error', 'Please enter a valid quantity');
      return;
    }
    inquiryMutation.mutate({ quantity: qty, customerNotes: notes.trim() || undefined });
  };

  if (isLoading) {
    return (
      <View style={[ss.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  if (isError || !product) {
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

  const images = product.images ?? [];

  return (
    <View style={[ss.flex, { backgroundColor: colors.background }]}>
      {/* Back button */}
      <View style={[
        ss.backBtnWrap,
        {
          top: Platform.OS === 'web' ? insets.top + 67 : insets.top + 8,
        },
      ]}>
        <Pressable
          style={({ pressed }) => [ss.backBtn, { backgroundColor: colors.card, opacity: pressed ? 0.7 : 1 }]}
          onPress={() => router.back()}
        >
          <Feather name="arrow-left" size={20} color={colors.foreground} />
        </Pressable>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Image gallery */}
        <View style={[ss.imageWrap, { backgroundColor: colors.secondary }]}>
          {images.length > 0 ? (
            <>
              <Image
                source={{
                  uri: getImageUri(images[selectedImage]?.objectPath ?? '') ?? undefined,
                  headers,
                }}
                style={ss.mainImage}
                contentFit="contain"
                transition={200}
              />
              {images.length > 1 && (
                <FlatList
                  data={images}
                  keyExtractor={(item) => String(item.id)}
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={ss.thumbList}
                  contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}
                  renderItem={({ item, index }) => (
                    <Pressable
                      onPress={() => setSelectedImage(index)}
                      style={[
                        ss.thumb,
                        {
                          borderColor: index === selectedImage ? colors.accent : colors.border,
                          borderWidth: index === selectedImage ? 2 : 1,
                        },
                      ]}
                    >
                      <Image
                        source={{ uri: getImageUri(item.objectPath) ?? undefined, headers }}
                        style={ss.thumbImage}
                        contentFit="contain"
                      />
                    </Pressable>
                  )}
                />
              )}
            </>
          ) : (
            <View style={ss.noImagePlaceholder}>
              <Feather name="image" size={48} color={colors.mutedForeground} />
            </View>
          )}
        </View>

        {/* Info */}
        <View style={[
          ss.infoSection,
          { paddingBottom: Platform.OS === 'web' ? insets.bottom + 34 : insets.bottom + 100 },
        ]}>
          <View style={ss.nameRow}>
            <Text style={[ss.productName, { color: colors.foreground }]}>{product.name}</Text>
            {product.platform && (
              <View style={[ss.platformBadge, { backgroundColor: colors.primary }]}>
                <Text style={ss.platformText}>{product.platform}</Text>
              </View>
            )}
          </View>

          {product.category && (
            <Text style={[ss.category, { color: colors.mutedForeground }]}>{product.category}</Text>
          )}

          {product.description && (
            <Text style={[ss.description, { color: colors.foreground }]}>{product.description}</Text>
          )}

          {/* Inquiry Form */}
          {showInquiryForm ? (
            <View style={[ss.inquiryForm, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[ss.inquiryTitle, { color: colors.foreground }]}>{t('askForPrice', lang)}</Text>

              <View style={ss.field}>
                <Text style={[ss.fieldLabel, { color: colors.foreground }]}>{t('quantity', lang)}</Text>
                <View style={ss.qtyRow}>
                  <Pressable
                    style={[ss.qtyBtn, { borderColor: colors.border }]}
                    onPress={() => setQuantity(String(Math.max(1, parseInt(quantity, 10) - 1)))}
                  >
                    <Feather name="minus" size={16} color={colors.foreground} />
                  </Pressable>
                  <TextInput
                    style={[ss.qtyInput, { borderColor: colors.border, color: colors.foreground }]}
                    value={quantity}
                    onChangeText={setQuantity}
                    keyboardType="number-pad"
                    textAlign="center"
                  />
                  <Pressable
                    style={[ss.qtyBtn, { borderColor: colors.border }]}
                    onPress={() => setQuantity(String(parseInt(quantity, 10) + 1))}
                  >
                    <Feather name="plus" size={16} color={colors.foreground} />
                  </Pressable>
                </View>
              </View>

              <View style={ss.field}>
                <Text style={[ss.fieldLabel, { color: colors.foreground }]}>{t('notes', lang)}</Text>
                <TextInput
                  style={[ss.notesInput, { borderColor: colors.border, color: colors.foreground, backgroundColor: colors.background }]}
                  value={notes}
                  onChangeText={setNotes}
                  multiline
                  numberOfLines={3}
                  placeholder="Color, size, model, or any special requirements..."
                  placeholderTextColor={colors.mutedForeground}
                />
              </View>

              <View style={ss.formBtns}>
                <Pressable
                  style={({ pressed }) => [ss.cancelBtn, { borderColor: colors.border, opacity: pressed ? 0.7 : 1 }]}
                  onPress={() => setShowInquiryForm(false)}
                >
                  <Text style={[ss.cancelBtnText, { color: colors.foreground }]}>{t('cancel', lang)}</Text>
                </Pressable>
                <Pressable
                  style={({ pressed }) => [
                    ss.submitBtn,
                    { backgroundColor: colors.accent, opacity: pressed || inquiryMutation.isPending ? 0.8 : 1 },
                  ]}
                  onPress={handleSubmitInquiry}
                  disabled={inquiryMutation.isPending}
                >
                  {inquiryMutation.isPending ? (
                    <ActivityIndicator color="#FFFFFF" size="small" />
                  ) : (
                    <Text style={ss.submitBtnText}>{t('submit', lang)}</Text>
                  )}
                </Pressable>
              </View>
            </View>
          ) : (
            <Pressable
              style={({ pressed }) => [
                ss.askBtn,
                { backgroundColor: colors.accent, opacity: pressed ? 0.85 : 1 },
              ]}
              onPress={() => setShowInquiryForm(true)}
            >
              <Feather name="message-circle" size={20} color="#FFFFFF" />
              <Text style={ss.askBtnText}>{t('askForPrice', lang)}</Text>
            </Pressable>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const ss = StyleSheet.create({
  flex: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24 },
  emptyTitle: { fontSize: 16, fontFamily: 'Inter_500Medium', textAlign: 'center' },
  backBtnWrap: {
    position: 'absolute',
    left: 16,
    zIndex: 10,
  },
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
  imageWrap: {
    height: 300,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mainImage: {
    width: SCREEN_WIDTH,
    height: 250,
  },
  noImagePlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbList: {
    position: 'absolute',
    bottom: 8,
  },
  thumb: {
    width: 52,
    height: 52,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
  },
  thumbImage: {
    width: '100%',
    height: '100%',
  },
  infoSection: {
    padding: 20,
    gap: 12,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  productName: {
    fontSize: 22,
    fontFamily: 'Inter_700Bold',
    flex: 1,
    lineHeight: 30,
  },
  platformBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    alignSelf: 'flex-start',
    flexShrink: 0,
  },
  platformText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontFamily: 'Inter_600SemiBold',
  },
  category: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
  },
  description: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    lineHeight: 22,
  },
  askBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    height: 52,
    borderRadius: 12,
  },
  askBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontFamily: 'Inter_600SemiBold',
  },
  inquiryForm: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    gap: 16,
  },
  inquiryTitle: {
    fontSize: 17,
    fontFamily: 'Inter_600SemiBold',
  },
  field: { gap: 6 },
  fieldLabel: {
    fontSize: 14,
    fontFamily: 'Inter_500Medium',
  },
  qtyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  qtyBtn: {
    width: 40,
    height: 40,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyInput: {
    width: 60,
    height: 40,
    borderRadius: 8,
    borderWidth: 1,
    fontSize: 16,
    fontFamily: 'Inter_600SemiBold',
  },
  notesInput: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 12,
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    minHeight: 80,
    textAlignVertical: 'top',
  },
  formBtns: {
    flexDirection: 'row',
    gap: 12,
  },
  cancelBtn: {
    flex: 1,
    height: 48,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontSize: 15,
    fontFamily: 'Inter_500Medium',
  },
  submitBtn: {
    flex: 1,
    height: 48,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
  },
  btn: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 10,
  },
  btnText: {
    color: '#FFFFFF',
    fontFamily: 'Inter_600SemiBold',
    fontSize: 15,
  },
});
