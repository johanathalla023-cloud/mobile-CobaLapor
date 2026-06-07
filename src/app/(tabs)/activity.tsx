import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  SafeAreaView,
  FlatList,
  RefreshControl,
  ActivityIndicator,
  Text,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import api from '@/config/api';
import Ionicons from '@expo/vector-icons/Ionicons';

interface Laporan {
  id: number;
  title: string;
  description: string;
  status: string;
  created_at: string;
}

interface ActivityLog {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  icon: any;
  iconColor: string;
}

export default function ActivityScreen() {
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
      
      let result: Laporan[] = [];
      if (Array.isArray(raw)) {
        result = raw;
      } else if (raw && Array.isArray(raw.data)) {
        result = raw.data;
      } else if (raw && Array.isArray(raw.laporan)) {
        result = raw.laporan;
      }
      setLaporans(result);
    } catch (error) {
      console.error('Error fetching laporans in activity screen:', error);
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

  const formatDate = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      return date.toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return dateStr;
    }
  };

  // Generate dynamic logs based on report status
  const generateLogs = (): ActivityLog[] => {
    const logs: ActivityLog[] = [];
    const safeList = Array.isArray(laporans) ? laporans : [];

    safeList.forEach((r) => {
      // 1. Log creation
      logs.push({
        id: `${r.id}-created`,
        title: 'Aduan Baru Terkirim',
        message: `Laporan "${r.title}" berhasil diunggah ke sistem.`,
        timestamp: r.created_at,
        icon: 'paper-plane-outline',
        iconColor: '#C7D2FE',
      });

      // 2. Log status change
      if (r.status === 'approved') {
        logs.push({
          id: `${r.id}-approved`,
          title: 'Aduan Disetujui',
          message: `Laporan "${r.title}" disetujui admin dan sedang dalam proses.`,
          timestamp: r.created_at, // Normally updated_at, fall back to created_at
          icon: 'checkmark-circle-outline',
          iconColor: '#34D399',
        });
      } else if (r.status === 'rejected') {
        logs.push({
          id: `${r.id}-rejected`,
          title: 'Aduan Ditolak',
          message: `Laporan "${r.title}" ditolak oleh petugas.`,
          timestamp: r.created_at,
          icon: 'close-circle-outline',
          iconColor: '#F87171',
        });
      }
    });

    // Sort by timestamp descending
    return logs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  };

  const activityLogs = generateLogs();

  return (
    <SafeAreaView style={styles.container}>
      {/* ── Header ── */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Aktivitas Terbaru</Text>
        <Text style={styles.headerSubtitle}>Riwayat status dan pembaruan laporan Anda</Text>
      </View>

      {/* ── Timeline List ── */}
      {loading && !refreshing ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#C7D2FE" />
          <Text style={styles.loadingText}>Memuat riwayat...</Text>
        </View>
      ) : (
        <FlatList
          data={activityLogs}
          keyExtractor={(item) => item.id}
          renderItem={({ item, index }) => {
            const isLast = index === activityLogs.length - 1;
            return (
              <View style={styles.timelineItem}>
                {/* Left Line & Dot */}
                <View style={styles.timelineGraphic}>
                  <View style={[styles.timelineDot, { backgroundColor: item.iconColor }]} />
                  {!isLast && <View style={styles.timelineLine} />}
                </View>
                
                {/* Card Content */}
                <View style={styles.timelineCard}>
                  <View style={styles.cardHeader}>
                    <View style={styles.cardHeaderLeft}>
                      <Ionicons name={item.icon} size={18} color={item.iconColor} style={{ marginRight: 6 }} />
                      <Text style={styles.cardTitle}>{item.title}</Text>
                    </View>
                    <Text style={styles.cardTime}>{formatDate(item.timestamp)}</Text>
                  </View>
                  <Text style={styles.cardMessage}>{item.message}</Text>
                </View>
              </View>
            );
          }}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#C7D2FE" />}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="time-outline" size={48} color="#8F9CAE" style={{ marginBottom: 12 }} />
              <Text style={styles.emptyTitle}>Belum Ada Aktivitas</Text>
              <Text style={styles.emptySubtitle}>Pembaruan laporan Anda akan muncul di halaman ini.</Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0E1A',
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 16,
    marginBottom: 20,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 13,
    color: '#8F9CAE',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    color: '#8F9CAE',
    fontSize: 14,
  },
  timelineItem: {
    flexDirection: 'row',
    minHeight: 80,
  },
  timelineGraphic: {
    alignItems: 'center',
    width: 24,
    marginRight: 12,
  },
  timelineDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginTop: 18,
    zIndex: 2,
  },
  timelineLine: {
    flex: 1,
    width: 2,
    backgroundColor: '#1F293D',
    marginTop: 6,
    marginBottom: -6,
  },
  timelineCard: {
    flex: 1,
    backgroundColor: '#131826',
    borderRadius: 16,
    padding: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#1F293D',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  cardHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  cardTime: {
    fontSize: 11,
    color: '#8F9CAE',
  },
  cardMessage: {
    fontSize: 12,
    color: '#8F9CAE',
    lineHeight: 18,
    paddingLeft: 24,
  },
  emptyContainer: {
    paddingVertical: 80,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 13,
    color: '#8F9CAE',
    textAlign: 'center',
    paddingHorizontal: 32,
    lineHeight: 18,
  },
});
