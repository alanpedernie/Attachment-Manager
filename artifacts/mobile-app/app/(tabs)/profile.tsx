import React from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';
import { useAuth } from '@/context/AuthContext';
import { t } from '@/lib/i18n';

function roleLabel(role: string, lang: 'en' | 'so'): string {
  if (role === 'customer') return t('role_customer', lang);
  if (role === 'agent') return t('role_agent', lang);
  if (role === 'admin') return t('role_admin', lang);
  if (role === 'staff') return t('role_staff', lang);
  return role;
}

function roleColor(role: string): string {
  if (role === 'agent') return '#F5A613';
  if (role === 'admin' || role === 'staff') return '#6366F1';
  return '#162B61';
}

export default function ProfileTab() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user, logout, lang, setLang, isLoading } = useAuth();

  const handleLogout = async () => {
    const doLogout = async () => {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      await logout();
      router.replace('/(auth)/login');
    };

    if (Platform.OS === 'web') {
      await doLogout();
    } else {
      Alert.alert(
        t('logout', lang),
        'Are you sure you want to sign out?',
        [
          { text: t('cancel', lang), style: 'cancel' },
          { text: t('logout', lang), style: 'destructive', onPress: doLogout },
        ]
      );
    }
  };

  const isSomali = lang === 'so';

  if (isLoading) {
    return (
      <View style={[ss.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  const displayName = [user?.firstName, user?.lastName].filter(Boolean).join(' ') || 'User';
  const initial = displayName.charAt(0).toUpperCase();

  return (
    <ScrollView
      style={[ss.flex, { backgroundColor: colors.background }]}
      contentContainerStyle={[
        ss.content,
        {
          paddingTop: Platform.OS === 'web' ? insets.top + 67 : insets.top + 16,
          paddingBottom: insets.bottom + (Platform.OS === 'web' ? 84 : 96),
        },
      ]}
      showsVerticalScrollIndicator={false}
    >
      {/* Avatar & name */}
      <View style={ss.heroSection}>
        <View style={[ss.avatar, { backgroundColor: colors.primary }]}>
          <Text style={ss.avatarText}>{initial}</Text>
        </View>
        <Text style={[ss.name, { color: colors.foreground }]}>{displayName}</Text>
        {user?.email && (
          <Text style={[ss.email, { color: colors.mutedForeground }]}>{user.email}</Text>
        )}
        {user?.role && (
          <View style={[ss.roleBadge, { backgroundColor: `${roleColor(user.role)}18` }]}>
            <Text style={[ss.roleText, { color: roleColor(user.role) }]}>
              {roleLabel(user.role, lang)}
            </Text>
          </View>
        )}
      </View>

      {/* Settings */}
      <View style={[ss.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[ss.sectionHeader, { color: colors.mutedForeground }]}>
          SETTINGS
        </Text>

        {/* Language toggle */}
        <View style={[ss.row, { borderBottomColor: colors.border }]}>
          <View style={ss.rowLeft}>
            <Feather name="globe" size={20} color={colors.primary} />
            <View>
              <Text style={[ss.rowLabel, { color: colors.foreground }]}>Somali / English</Text>
              <Text style={[ss.rowSub, { color: colors.mutedForeground }]}>
                {isSomali ? 'Af-Soomaali' : 'English'}
              </Text>
            </View>
          </View>
          <Switch
            value={isSomali}
            onValueChange={(v) => setLang(v ? 'so' : 'en')}
            trackColor={{ false: colors.border, true: colors.primary }}
            thumbColor="#FFFFFF"
          />
        </View>

        {/* My Orders shortcut */}
        {user?.role === 'customer' && (
          <Pressable
            style={({ pressed }) => [ss.row, { borderBottomColor: colors.border, opacity: pressed ? 0.7 : 1 }]}
            onPress={() => router.push('/(tabs)/orders')}
          >
            <View style={ss.rowLeft}>
              <Feather name="shopping-bag" size={20} color={colors.primary} />
              <Text style={[ss.rowLabel, { color: colors.foreground }]}>{t('myOrders', lang)}</Text>
            </View>
            <Feather name="chevron-right" size={18} color={colors.mutedForeground} />
          </Pressable>
        )}
      </View>

      {/* Sign out */}
      <Pressable
        style={({ pressed }) => [
          ss.logoutBtn,
          { borderColor: colors.destructive, opacity: pressed ? 0.8 : 1 },
        ]}
        onPress={handleLogout}
      >
        <Feather name="log-out" size={18} color={colors.destructive} />
        <Text style={[ss.logoutText, { color: colors.destructive }]}>{t('logout', lang)}</Text>
      </Pressable>

      <Text style={[ss.versionText, { color: colors.mutedForeground }]}>
        Dalbo iyo Faa'iido v1.0
      </Text>
    </ScrollView>
  );
}

const ss = StyleSheet.create({
  flex: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: {
    paddingHorizontal: 16,
    gap: 16,
  },
  heroSection: {
    alignItems: 'center',
    paddingVertical: 24,
    gap: 8,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 32,
    fontFamily: 'Inter_700Bold',
  },
  name: {
    fontSize: 22,
    fontFamily: 'Inter_700Bold',
  },
  email: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
  },
  roleBadge: {
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: 20,
    marginTop: 4,
  },
  roleText: {
    fontSize: 13,
    fontFamily: 'Inter_600SemiBold',
  },
  section: {
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
  },
  sectionHeader: {
    fontSize: 11,
    fontFamily: 'Inter_600SemiBold',
    letterSpacing: 1,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    flex: 1,
  },
  rowLabel: {
    fontSize: 15,
    fontFamily: 'Inter_500Medium',
  },
  rowSub: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    marginTop: 1,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    padding: 16,
    borderRadius: 14,
    borderWidth: 1.5,
    marginTop: 4,
  },
  logoutText: {
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
  },
  versionText: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    textAlign: 'center',
    marginTop: 8,
  },
});
