import { ScrollView, View, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { useTheme } from '@/store/ThemeContext';
import { useAuthStore } from '@/store/useAuthStore';
import { CText } from '@/components/primitives/CText';
import { Surface } from '@/components/primitives/Surface';
import { spacing } from '@/constants/theme';
import type { ThemeMode } from '@/store/ThemeContext';

export default function SettingsScreen() {
  const nav = useNavigation<any>();
  const { colors, mode, setMode } = useTheme();
  const insets = useSafeAreaInsets();
  const logout = useAuthStore((s) => s.logout);
  const user = useAuthStore((s) => s.user);

  const themeOptions: { label: string; value: ThemeMode; icon: string }[] = [
    { label: 'Dark', value: 'dark', icon: 'moon' },
    { label: 'Light', value: 'light', icon: 'sunny' },
    { label: 'System', value: 'system', icon: 'phone-portrait' },
  ];

  const handleLogout = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    logout();
  };

  return (
    <View style={[s.container, { backgroundColor: colors.bg0 }]}>
      {/* Header */}
      <View style={[s.header, { borderBottomColor: colors.strokeSubtle, paddingTop: insets.top + spacing[2] }]}>
        <TouchableOpacity onPress={() => nav.goBack()} style={s.back}>
          <Ionicons name="chevron-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <CText variant="title">Settings</CText>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.scroll}>
        {/* Account */}
        <CText variant="sectionLabel" tone="muted" style={s.sectionTitle}>Account</CText>
        <Surface layer="bg1" rounded="xl" border style={s.card}>
          <View style={s.row}>
            <View style={[s.iconBox, { backgroundColor: colors.primaryDim }]}>
              <Ionicons name="person-outline" size={18} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <CText variant="body">{user?.name ?? 'User'}</CText>
              <CText variant="caption" tone="sub">{user?.email}</CText>
            </View>
          </View>
        </Surface>

        <CText variant="sectionLabel" tone="muted" style={s.sectionTitle}>Routines</CText>
        <Surface layer="bg1" rounded="xl" border style={s.card}>
          <TouchableOpacity style={[s.row, { borderBottomWidth: 1, borderBottomColor: colors.strokeSubtle }]} onPress={() => nav.navigate('FocusMode')}>
            <View style={[s.iconBox, { backgroundColor: colors.primaryDim }]}>
              <Ionicons name="timer-outline" size={18} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <CText variant="body">Focus sprint</CText>
              <CText variant="caption" tone="sub">Jump into a clean timer when you need deep work.</CText>
            </View>
            <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
          </TouchableOpacity>
          <TouchableOpacity style={s.row} onPress={() => nav.navigate('Search')}>
            <View style={[s.iconBox, { backgroundColor: colors.bg2 }]}>
              <Ionicons name="search-outline" size={18} color={colors.text} />
            </View>
            <View style={{ flex: 1 }}>
              <CText variant="body">Search everything</CText>
              <CText variant="caption" tone="sub">Find missions, routines, and social context faster.</CText>
            </View>
            <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
          </TouchableOpacity>
        </Surface>

        {/* Theme */}
        <CText variant="sectionLabel" tone="muted" style={s.sectionTitle}>Appearance</CText>
        <Surface layer="bg1" rounded="xl" border style={s.card}>
          {themeOptions.map((opt, i) => (
            <TouchableOpacity
              key={opt.value}
              style={[
                s.row,
                i < themeOptions.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.strokeSubtle },
              ]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                setMode(opt.value);
              }}
            >
              <View style={[s.iconBox, { backgroundColor: colors.bg2 }]}>
                <Ionicons name={opt.icon as any} size={18} color={colors.textMuted} />
              </View>
              <CText variant="body" style={{ flex: 1 }}>{opt.label}</CText>
              {mode === opt.value && (
                <Ionicons name="checkmark-circle" size={20} color={colors.primary} />
              )}
            </TouchableOpacity>
          ))}
        </Surface>

        {/* Logout */}
        <CText variant="sectionLabel" tone="muted" style={s.sectionTitle}>Account Actions</CText>
        <Surface layer="bg1" rounded="xl" border style={s.card}>
          <TouchableOpacity style={s.row} onPress={handleLogout}>
            <View style={[s.iconBox, { backgroundColor: colors.errorDim ?? colors.redDim }]}>
              <Ionicons name="log-out-outline" size={18} color={colors.error ?? colors.red} />
            </View>
            <CText variant="body" style={{ flex: 1, color: colors.error ?? colors.red }}>
              Sign Out
            </CText>
            <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
          </TouchableOpacity>
        </Surface>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing[4],
    paddingBottom: spacing[4],
    borderBottomWidth: 0.5,
  },
  back: { width: 40, alignItems: 'flex-start' },
  scroll: { padding: spacing[4], gap: spacing[4], paddingBottom: 80 },
  sectionTitle: { marginBottom: spacing[2] },
  card: { overflow: 'hidden' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    padding: spacing[4],
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
