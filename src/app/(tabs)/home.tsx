import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  SafeAreaView,
  RefreshControl,
  ActivityIndicator,
  Text,
  TouchableOpacity,
  Image,
  Dimensions,
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import api, { getImageUrl } from '@/config/api';
import Ionicons from '@expo/vector-icons/Ionicons';

interface Laporan {
  id: number;
  title: string;
  description: string;
  status: string;
  image?: string;
  user_id: number;
  created_at: string;
  category_name?: string;
  lokasi_kejadian?: string;
}

const { width: SCREEN_W } = Dimensions.get('window');

// Local Asset Fallsbacks
const avatarPlaceholder = require('@/assets/images/avatar_bambang.png');
const bridgePlaceholder = require('@/assets/images/bridge_sunset.png');

// ── Status Badge Map ──────────────────────────────────────────────────
const mapStatus: Record<string, { bg: string; text: string; label: string }> = {
  pending:  { bg: 'rgba(167, 139, 250, 0.15)', text: '#A78BFA', label: 'Menunggu' },
  approved: { bg: 'rgba(52, 211, 153, 0.15)',  text: '#34D399', label: 'Proses' },
  rejected: { bg: 'rgba(248, 113, 113, 0.15)', text: '#F87171', label: 'Ditolak' },
};

const StatusBadge = ({ status }: { status: string }) => {
  const config = mapStatus[status] ?? mapStatus.pending;
  return (
    <View style={[badgeStyles.wrap, { backgroundColor: config.bg }]}>
      <Text style={[badgeStyles.text, { color: config.text }]}>{config.label}</Text>
    </View>
  );
};

const badgeStyles = StyleSheet.create({
  wrap: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  text: { fontSize: 11, fontWeight: '700' },
});

// ── Laporan Card ─────────────────────────────────────────────────────
const LaporanCard = ({ item, onPress }: { item: Laporan; onPress: () => void }) => {
  return (
    <TouchableOpacity style={cardStyles.container} onPress={onPress} activeOpacity={0.9}>
      <View style={cardStyles.row}>
        {item.image ? (
          <Image source={{ uri: getImageUrl(item.image) }} style={cardStyles.thumb} />
        ) : (
          <View style={cardStyles.thumbPlaceholder}>
            <Ionicons name="document-text-outline" size={24} color="#8F9CAE" />
          </View>
        )}
        <View style={cardStyles.content}>
          <Text style={cardStyles.title} numberOfLines={1}>{item.title}</Text>
          <Text style={cardStyles.category}>{item.category_name || 'Infrastruktur'}</Text>
        </View>
        <StatusBadge status={item.status} />
      </View>
    </TouchableOpacity>
  );
};

const cardStyles = StyleSheet.create({
  container: {
    backgroundColor: '#131826',
    borderRadius: 16,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#1F293D',
  },
  row: { flexDirection: 'row', alignItems: 'center' },
  thumb: { width: 48, height: 48, borderRadius: 10, marginRight: 12, backgroundColor: '#1C2333' },
  thumbPlaceholder: {
    width: 48, height: 48, borderRadius: 10, marginRight: 12,
    backgroundColor: '#1C2333', justifyContent: 'center', alignItems: 'center',
  },
  content: { flex: 1, justifyContent: 'center' },
  title: { fontSize: 14, fontWeight: '700', color: '#FFFFFF', marginBottom: 2 },
  category: { fontSize: 12, color: '#8F9CAE' },
});

// ── Stat Card ─────────────────────────────────────────────────────────
const StatCard = ({ icon, label, value, iconColor }: { icon: any; label: string; value: number; iconColor: string }) => (
  <View style={statStyles.card}>
    <View style={statStyles.iconWrap}>
      <Ionicons name={icon} size={20} color={iconColor} />
    </View>
    <Text style={statStyles.label}>{label}</Text>
    <Text style={statStyles.value}>{value}</Text>
  </View>
);

const statStyles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: '#131826',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#1F293D',
    minHeight: 110,
    justifyContent: 'space-between',
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.05)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  label: { fontSize: 12, color: '#8F9CAE', fontWeight: '500' },
  value: { fontSize: 24, fontWeight: '800', color: '#FFFFFF', marginTop: 4 },
});

// ── Main Screen ────────────────────────────────────────────────────────
export default function HomeScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [laporans, setLaporans] = useState<Laporan[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (user) fetchLaporans();
  }, [user]);

  const fetchLaporans = async () => {
    try {
      setLoading(true);
      const response = await api.get('/laporan/user/my');
      const raw = response.data;
      
      if (raw && raw.error) {
        console.error('Error from backend:', raw.error);
        setLaporans([]);
        return;
      }
      
      let result: Laporan[] = [];
      if (Array.isArray(raw)) {
        result = raw;
      } else if (raw && Array.isArray(raw.data)) {
        result = raw.data;
      } else if (raw && Array.isArray(raw.laporan)) {
        result = raw.laporan;
      } else if (raw && Array.isArray(raw.laporans)) {
        result = raw.laporans;
      }
      setLaporans(result);
    } catch (error) {
      console.error('Error fetching laporans:', error);
      setLaporans([]);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchLaporans();
    setRefreshing(false);
  };

  const handleCreate = () => router.push('/(tabs)/create');
  const handleLaporanPress = (id: number) => router.push(`/(tabs)/laporan/${id}`);
  const handleSeeAll = () => router.push('/(tabs)/reports');

  const safeList = Array.isArray(laporans) ? laporans : [];
  const statPending  = safeList.filter(l => l.status === 'pending').length;
  const statApproved = safeList.filter(l => l.status === 'approved').length;
  const statRejected = safeList.filter(l => l.status === 'rejected').length;

  // Show only top 2 latest reports in dashboard
  const latestReports = safeList.slice(0, 2);

  const getGreetingName = () => {
    return user?.nama_lengkap?.split(' ')[0] || 'Bambang';
  };

  if (loading && safeList.length === 0) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#C7D2FE" />
          <Text style={styles.loadingText}>Memuat laporan...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#C7D2FE" />}
        showsVerticalScrollIndicator={false}
      >
        
        {/* ── Top Bar Header ── */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>CobaLapor!</Text>
          <View style={styles.headerActions}>
            <TouchableOpacity style={styles.headerIconBtn} activeOpacity={0.75}>
              <Ionicons name="notifications-outline" size={24} color="#FFFFFF" />
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.avatarBorder} 
              activeOpacity={0.85}
              onPress={() => router.push('/(tabs)/profile')}
            >
              <Image source={avatarPlaceholder} style={styles.avatarImg} />
            </TouchableOpacity>
          </View>
        </View>

        {/* ── Greeting ── */}
        <View style={styles.greetingSection}>
          <Text style={styles.greetingText}>Halo, {getGreetingName()}! 👋</Text>
          <Text style={styles.subGreetingText}>Ada masalah di sekitarmu? Laporkan sekarang.</Text>
        </View>

        {/* ── Main Action Button ── */}
        <TouchableOpacity style={styles.primaryBtn} onPress={handleCreate} activeOpacity={0.85}>
          <Ionicons name="add-circle-outline" size={20} color="#312E81" style={styles.primaryBtnIcon} />
          <Text style={styles.primaryBtnText}>Buat Laporan Baru</Text>
        </TouchableOpacity>

        {/* ── Stats Grid ── */}
        <View style={styles.statsGrid}>
          <View style={styles.statsRow}>
            <StatCard icon="stats-chart-outline" label="Total Laporan" value={safeList.length} iconColor="#C7D2FE" />
            <View style={{ width: 12 }} />
            <StatCard icon="time-outline" label="Pending" value={statPending} iconColor="#FB923C" />
          </View>
          <View style={{ height: 12 }} />
          <View style={styles.statsRow}>
            <StatCard icon="checkmark-circle-outline" label="Disetujui" value={statApproved} iconColor="#34D399" />
            <View style={{ width: 12 }} />
            <StatCard icon="close-circle-outline" label="Ditolak" value={statRejected} iconColor="#F87171" />
          </View>
        </View>

        {/* ── Laporan Terbaru Section ── */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Laporan Terbaru</Text>
          <TouchableOpacity onPress={handleSeeAll}>
            <Text style={styles.seeAllText}>Lihat Semua</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.reportsSection}>
          {latestReports.length === 0 ? (
            <View style={styles.emptyReportsCard}>
              <Ionicons name="document-text-outline" size={32} color="#8F9CAE" style={{ marginBottom: 6 }} />
              <Text style={styles.emptyText}>Belum ada laporan dari Anda</Text>
            </View>
          ) : (
            latestReports.map((item) => (
              <LaporanCard key={item.id} item={item} onPress={() => handleLaporanPress(item.id)} />
            ))
          )}
        </View>

        {/* ── Info Kota Section ── */}
        <View style={styles.infoKotaCard}>
          <View style={styles.infoKotaImgContainer}>
            <Image source={bridgePlaceholder} style={styles.infoKotaImg} />
            <View style={styles.infoKotaBadge}>
              <Text style={styles.infoKotaBadgeText}>INFO KOTA</Text>
            </View>
          </View>
          <View style={styles.infoKotaContent}>
            <Text style={styles.infoKotaTitle}>Pembangunan Jembatan Layang Baru Dimulai</Text>
            <Text style={styles.infoKotaDesc}>
              Proyek infrastruktur strategis untuk mengurangi kemacetan di area pusat kota...
            </Text>
          </View>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0E1A',
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: '#0A0E1A',
    justifyContent: 'center',
    alignItems: 'center',
  },
  center: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    color: '#8F9CAE',
    fontSize: 14,
    fontWeight: '500',
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 24,
  },
  
  // Header
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
    marginTop: 8,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.5,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  headerIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  avatarBorder: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#C7D2FE',
    overflow: 'hidden',
  },
  avatarImg: {
    width: '100%',
    height: '100%',
  },

  // Greeting
  greetingSection: {
    marginBottom: 20,
  },
  greetingText: {
    fontSize: 24,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 6,
  },
  subGreetingText: {
    fontSize: 14,
    color: '#8F9CAE',
    lineHeight: 20,
  },

  // Main Action Button
  primaryBtn: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#C7D2FE',
    borderRadius: 16,
    paddingVertical: 14,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#818CF8',
  },
  primaryBtnIcon: {
    marginRight: 8,
  },
  primaryBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1E1B4B',
  },

  // Stats Grid
  statsGrid: {
    marginBottom: 24,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },

  // Section Header
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  seeAllText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#8F9CAE',
  },

  // Reports
  reportsSection: {
    marginBottom: 24,
  },
  emptyReportsCard: {
    backgroundColor: '#131826',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#1F293D',
  },
  emptyText: {
    color: '#8F9CAE',
    fontSize: 13,
  },

  // Info Kota Banner Card
  infoKotaCard: {
    backgroundColor: '#131826',
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#1F293D',
    marginBottom: 16,
  },
  infoKotaImgContainer: {
    width: '100%',
    height: 180,
    position: 'relative',
  },
  infoKotaImg: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  infoKotaBadge: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    backgroundColor: '#C7D2FE',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  infoKotaBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#1E1B4B',
  },
  infoKotaContent: {
    padding: 16,
  },
  infoKotaTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 8,
    lineHeight: 22,
  },
  infoKotaDesc: {
    fontSize: 13,
    color: '#8F9CAE',
    lineHeight: 18,
  },
});

