import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';
import { useAuth } from '@/context/AuthContext';
import { t } from '@/lib/i18n';

export default function RegisterScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { register, lang } = useAuth();

  const [firstName, setFirstName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    if (!firstName.trim() || !email.trim() || !password) {
      setError('Please fill in all fields');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await register(email, password, firstName);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace('/(tabs)');
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Registration failed';
      setError(msg);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[ss.flex, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={[
          ss.content,
          {
            paddingTop: insets.top + (Platform.OS === 'web' ? 67 : 40),
            paddingBottom: insets.bottom + (Platform.OS === 'web' ? 34 : 32),
          },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={ss.header}>
          <View style={[ss.logoWrap, { backgroundColor: colors.primary }]}>
            <Text style={ss.logoText}>D</Text>
          </View>
          <Text style={[ss.title, { color: colors.foreground }]}>{t('signUp', lang)}</Text>
          <Text style={[ss.subtitle, { color: colors.mutedForeground }]}>
            Dalbo iyo Faa'iido
          </Text>
        </View>

        {/* Form */}
        <View style={ss.form}>
          {error ? (
            <View style={[ss.errorBox, { backgroundColor: '#FEF2F2', borderColor: '#FECACA' }]}>
              <Text style={[ss.errorText, { color: '#DC2626' }]}>{error}</Text>
            </View>
          ) : null}

          <View style={ss.field}>
            <Text style={[ss.label, { color: colors.foreground }]}>{t('firstName', lang)}</Text>
            <TextInput
              style={[ss.input, { backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground }]}
              value={firstName}
              onChangeText={setFirstName}
              autoCapitalize="words"
              autoComplete="given-name"
              placeholderTextColor={colors.mutedForeground}
              placeholder="Ahmed"
            />
          </View>

          <View style={ss.field}>
            <Text style={[ss.label, { color: colors.foreground }]}>{t('email', lang)}</Text>
            <TextInput
              style={[ss.input, { backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground }]}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              placeholderTextColor={colors.mutedForeground}
              placeholder="you@example.com"
            />
          </View>

          <View style={ss.field}>
            <Text style={[ss.label, { color: colors.foreground }]}>{t('password', lang)}</Text>
            <TextInput
              style={[ss.input, { backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground }]}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoComplete="new-password"
              placeholderTextColor={colors.mutedForeground}
              placeholder="Min. 8 characters"
            />
          </View>

          <Pressable
            style={({ pressed }) => [
              ss.primaryBtn,
              { backgroundColor: colors.primary, opacity: pressed || loading ? 0.8 : 1 },
            ]}
            onPress={handleRegister}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <Text style={ss.primaryBtnText}>{t('signUp', lang)}</Text>
            )}
          </Pressable>

          <Pressable onPress={() => router.back()} style={ss.linkRow}>
            <Text style={[ss.linkLabel, { color: colors.mutedForeground }]}>
              {t('haveAccount', lang)}{' '}
            </Text>
            <Text style={[ss.link, { color: colors.accent }]}>{t('signIn', lang)}</Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const ss = StyleSheet.create({
  flex: { flex: 1 },
  content: {
    flexGrow: 1,
    paddingHorizontal: 24,
    justifyContent: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
    gap: 8,
  },
  logoWrap: {
    width: 64,
    height: 64,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  logoText: {
    color: '#FFFFFF',
    fontSize: 32,
    fontFamily: 'Inter_700Bold',
  },
  title: {
    fontSize: 24,
    fontFamily: 'Inter_700Bold',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
    textAlign: 'center',
  },
  form: {
    gap: 16,
  },
  errorBox: {
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
  },
  errorText: {
    fontSize: 14,
    fontFamily: 'Inter_500Medium',
  },
  field: {
    gap: 6,
  },
  label: {
    fontSize: 14,
    fontFamily: 'Inter_500Medium',
  },
  input: {
    height: 50,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 16,
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
  },
  primaryBtn: {
    height: 52,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontFamily: 'Inter_600SemiBold',
  },
  linkRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 4,
  },
  linkLabel: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
  },
  link: {
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
  },
});
