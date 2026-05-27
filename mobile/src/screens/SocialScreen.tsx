import { useState, useEffect } from 'react';
import { View, StyleSheet, Animated, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/store/ThemeContext';
import { CText } from '@/components/primitives/CText';
import { spacing } from '@/constants/theme';
import { Surface } from '@/components/primitives/Surface';
import SwipeableTabs from '@/components/SwipeableTabs';
import { useConnections, useGroups, useLeaderboard, useFeed } from '@/hooks/useSocial';
import { ConnectionsTab } from './tabs/ConnectionsTab';
import { GroupsTab } from './tabs/GroupsTab';
import { LeaderboardTab } from './tabs/LeaderboardTab';
import { FeedTab } from './tabs/FeedTab';

type Tab = 'connections' | 'groups' | 'leaderboard' | 'feed';

const TAB_ICONS: Record<Tab, string> = {
  connections: 'people-outline',
  groups: 'layers-outline', 
  leaderboard: 'trophy-outline',
  feed: 'pulse-outline'
};

export function SocialScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [activeTab, setActiveTab] = useState<Tab>('connections');
  const pulseAnim = new Animated.Value(1);

  // Fetch all data for dynamic stats
  const { data: connections, isLoading: connectionsLoading } = useConnections();
  const { data: groups, isLoading: groupsLoading } = useGroups();
  const { data: leaderboard, isLoading: leaderboardLoading } = useLeaderboard();
  const { data: feed, isLoading: feedLoading } = useFeed();

  // Pulse animation for active elements
  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.05, duration: 1000, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 1000, useNativeDriver: true })
      ])
    );
    pulse.start();
    return () => pulse.stop();
  }, []);

  const acceptedCount = connections?.filter((item) => item.status === 'accepted').length ?? 0;
  const pendingCount = connections?.filter((item) => item.status === 'pending').length ?? 0;
  const myRank = leaderboard?.findIndex(entry => entry.user_id === connections?.[0]?.user_id) ?? -1;
  const recentActivity = feed?.length ?? 0;

  const tabs: { key: Tab; label: string; count?: number; loading?: boolean }[] = [
    { key: 'connections', label: 'Connect',  count: acceptedCount,        loading: connectionsLoading },
    { key: 'groups',      label: 'Groups',   count: groups?.length ?? 0,  loading: groupsLoading },
    { key: 'leaderboard', label: 'Ranks',    count: leaderboard?.length ?? 0, loading: leaderboardLoading },
    { key: 'feed',        label: 'Feed',     count: recentActivity,       loading: feedLoading },
  ];

  const getTabColor = (tab: Tab) => {
    switch (tab) {
      case 'connections': return colors.primary;
      case 'groups': return colors.success;
      case 'leaderboard': return colors.warning;
      case 'feed': return colors.primary2;
      default: return colors.textMuted;
    }
  };

  return (
    <View style={[s.container, { backgroundColor: colors.bg0 }]}>
      {/* Dynamic Hero Section */}
      <Surface layer="bg1" rounded="xl" border style={[s.hero, { marginTop: insets.top + spacing[3] }]}>
        <LinearGradient 
          colors={[getTabColor(activeTab) + '15', 'transparent']} 
          style={StyleSheet.absoluteFill} 
        />
        
        <View style={s.heroHeader}>
          <View>
            <CText variant="sectionLabel" style={{ color: getTabColor(activeTab) }}>Social Hub</CText>
            <CText variant="heroTitle" style={{ marginTop: spacing[1] }}>Connect & Compete</CText>
            <CText variant="caption" tone="sub" style={{ marginTop: spacing[1] }}>
              Build accountability through community
            </CText>
          </View>
          
          <Animated.View style={[s.heroIcon, { transform: [{ scale: pulseAnim }] }]}>
            <View style={[s.iconCircle, { backgroundColor: getTabColor(activeTab) + '22' }]}>
              <Ionicons name={TAB_ICONS[activeTab] as any} size={24} color={getTabColor(activeTab)} />
            </View>
          </Animated.View>
        </View>

        {/* Dynamic Stats Grid */}
        <View style={s.statsGrid}>
          {tabs.map((tab) => (
            <TouchableOpacity 
              key={tab.key}
              style={[
                s.statCard, 
                { 
                  backgroundColor: activeTab === tab.key ? getTabColor(tab.key) + '22' : colors.bg2,
                  borderColor: activeTab === tab.key ? getTabColor(tab.key) + '44' : colors.strokeSubtle
                }
              ]}
              onPress={() => setActiveTab(tab.key)}
            >
              <View style={s.statHeader}>
                <Ionicons 
                  name={TAB_ICONS[tab.key] as any} 
                  size={16} 
                  color={activeTab === tab.key ? getTabColor(tab.key) : colors.textMuted} 
                />
                {tab.loading ? (
                  <View style={[s.loadingDot, { backgroundColor: colors.textMuted }]} />
                ) : (
                  <CText 
                    variant="title" 
                    style={{ color: activeTab === tab.key ? getTabColor(tab.key) : colors.text }}
                  >
                    {tab.count}
                  </CText>
                )}
              </View>
              <CText 
                variant="micro" 
                tone={activeTab === tab.key ? undefined : 'muted'}
                style={{ color: activeTab === tab.key ? getTabColor(tab.key) : undefined }}
              >
                {tab.label}
              </CText>
            </TouchableOpacity>
          ))}
        </View>

        {/* Quick Actions */}
        <View style={s.quickActions}>
          {pendingCount > 0 && (
            <View style={[s.actionPill, { backgroundColor: colors.warning + '22', borderColor: colors.warning + '44' }]}>
              <Ionicons name="notifications" size={12} color={colors.warning} />
              <CText variant="micro" style={{ color: colors.warning }}>
                {pendingCount} pending request{pendingCount !== 1 ? 's' : ''}
              </CText>
            </View>
          )}
          {myRank >= 0 && myRank < 10 && (
            <View style={[s.actionPill, { backgroundColor: colors.success + '22', borderColor: colors.success + '44' }]}>
              <Ionicons name="trophy" size={12} color={colors.success} />
              <CText variant="micro" style={{ color: colors.success }}>Rank #{myRank + 1}</CText>
            </View>
          )}
        </View>
      </Surface>

      {/* Enhanced Swipeable Tabs */}
      <SwipeableTabs 
        tabs={tabs.map(tab => ({ key: tab.key, label: tab.label }))} 
        activeTab={activeTab} 
        onTabChange={(key) => setActiveTab(key as Tab)}
      >
        <ConnectionsTab />
        <GroupsTab />
        <LeaderboardTab />
        <FeedTab />
      </SwipeableTabs>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: spacing[5], gap: spacing[4] },
  hero: { padding: spacing[5], overflow: 'hidden' },
  heroHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  heroIcon: { alignItems: 'center', justifyContent: 'center' },
  iconCircle: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  
  statsGrid: { 
    flexDirection: 'row', 
    gap: spacing[2], 
    marginTop: spacing[4],
    marginBottom: spacing[3]
  },
  statCard: { 
    flex: 1, 
    borderWidth: 1, 
    borderRadius: 12, 
    padding: spacing[3], 
    alignItems: 'center',
    minHeight: 64
  },
  statHeader: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    gap: spacing[2], 
    marginBottom: spacing[1] 
  },
  loadingDot: { 
    width: 8, 
    height: 8, 
    borderRadius: 4 
  },
  
  quickActions: { 
    flexDirection: 'row', 
    flexWrap: 'wrap', 
    gap: spacing[2] 
  },
  actionPill: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    gap: spacing[1], 
    borderWidth: 1, 
    borderRadius: 999, 
    paddingHorizontal: spacing[2], 
    paddingVertical: spacing[1] 
  },
});