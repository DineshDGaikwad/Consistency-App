import { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '@/store/ThemeContext';
import { CText } from '@/components/primitives/CText';
import { spacing } from '@/constants/theme';
import { Surface } from '@/components/primitives/Surface';
import SwipeableTabs from '@/components/SwipeableTabs';
import { useConnections, useGroups, useLeaderboard } from '@/hooks/useSocial';
import { ConnectionsTab } from './tabs/ConnectionsTab';
import { GroupsTab } from './tabs/GroupsTab';
import { LeaderboardTab } from './tabs/LeaderboardTab';
import { FeedTab } from './tabs/FeedTab';

type Tab = 'connections' | 'groups' | 'leaderboard' | 'feed';

export function SocialScreen() {
  const { colors } = useTheme();
  const [activeTab, setActiveTab] = useState<Tab>('connections');
  const { data: connections } = useConnections();
  const { data: groups } = useGroups();
  const { data: leaderboard } = useLeaderboard();

  const acceptedCount = connections?.filter((item) => item.status === 'accepted').length ?? 0;
  const pendingCount = connections?.filter((item) => item.status === 'pending').length ?? 0;

  const tabs: { key: Tab; label: string }[] = [
    { key: 'connections', label: 'Connections' },
    { key: 'groups', label: 'Groups' },
    { key: 'leaderboard', label: 'Leaderboard' },
    { key: 'feed', label: 'Feed' },
  ];

  return (
    <View style={[s.container, { backgroundColor: colors.bg0 }]}>
      <Surface layer="bg1" rounded="xl" border style={s.hero}>
        <LinearGradient colors={[colors.primaryWash, 'transparent']} style={StyleSheet.absoluteFill} />
        <CText variant="sectionLabel" tone="primary">Social hub</CText>
        <CText variant="heroTitle" style={{ marginTop: spacing[1] }}>Compete with context.</CText>
        <CText variant="caption" tone="sub" style={{ marginTop: spacing[1] }}>
          Swipe across connections, groups, leaderboard, and feed.
        </CText>
        <View style={s.summaryRow}>
          <View style={[s.summaryPill, { backgroundColor: colors.bg2, borderColor: colors.strokeSubtle }]}>
            <CText variant="micro" tone="sub">{acceptedCount} allies</CText>
          </View>
          <View style={[s.summaryPill, { backgroundColor: colors.bg2, borderColor: colors.strokeSubtle }]}>
            <CText variant="micro" tone="sub">{groups?.length ?? 0} groups</CText>
          </View>
          <View style={[s.summaryPill, { backgroundColor: colors.bg2, borderColor: colors.strokeSubtle }]}>
            <CText variant="micro" tone="sub">{leaderboard?.length ?? 0} leaderboard peers</CText>
          </View>
          {pendingCount > 0 ? (
            <View style={[s.summaryPill, { backgroundColor: colors.primaryWash, borderColor: colors.primaryBorder }]}>
              <CText variant="micro" tone="primary">{pendingCount} pending</CText>
            </View>
          ) : null}
        </View>
      </Surface>

      <SwipeableTabs tabs={tabs} activeTab={activeTab} onTabChange={(key) => setActiveTab(key as Tab)}>
        <ConnectionsTab />
        <GroupsTab />
        <LeaderboardTab />
        <FeedTab />
      </SwipeableTabs>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: spacing[5], paddingTop: spacing[6], paddingBottom: spacing[20], gap: spacing[4] },
  hero: { padding: spacing[5], overflow: 'hidden' },
  summaryRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[2], marginTop: spacing[3] },
  summaryPill: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6 },
});
