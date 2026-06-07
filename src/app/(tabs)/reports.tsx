import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  SafeAreaView,
  FlatList,
  RefreshControl,
  ActivityIndicator,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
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

export default function ReportsScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [laporans, setLaporans] = useState<Laporan[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');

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
      console.error('Error fetching laporans in reports screen:', error);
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

  const handleLaporanPress = (id: number) => router.push(`/(tabs)/laporan/${id}`);

  const safeList = Array.isArray(laporans) ? laporans : [];
  
  const filteredList = safeList.filter(item => {
    const matchesSearch = 
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
      item.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFilter = selectedFilter === 'all' || item.status === selectedFilter;
    return matchesSearch && matchesFilter;
  });

  return (
    <SafeAreaView style={styles.container}>
      {/* ── Header ── */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Laporan Saya</Text>
        <Text style={styles.headerSubtitle}>Daftar aduan yang Anda kirimkan</Text>
      </View>

      {/* ── Search Bar ── */}
      <View style={styles.searchContainer}>
        <Ionicons name="search-outline" size={20} color="#8F9CAE" style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Cari laporan..."
          placeholderTextColor="#8F9CAE"
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <Ionicons name="close-circle" size={18} color="#8F9CAE" />
          </TouchableOpacity>
        )}
      </View>

      {/* ── Filter Tags ── */}
      <View style={styles.filterContainer}>
        {(['all', 'pending', 'approved', 'rejected'] as const).map((filter) => {
          const isActive = selectedFilter === filter;
          const labels: Record<string, string> = {
            all: 'Semua',
            pending: 'Menunggu',
            approved: 'Proses',
            rejected: 'Ditolak',
          };
          return (
            <TouchableOpacity
              key={filter}
              style={[
                styles.filterBtn,
                isActive && styles.filterBtnActive,
              ]}
              onPress={() => setSelectedFilter(filter)}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.filterText,
                  isActive && styles.filterTextActive,
                ]}
              >
                {labels[filter]}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* ── Main List ── */}
      {loading && !refreshing ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#C7D2FE" />
          <Text style={styles.loadingText}>Memuat data...</Text>
        </View>
      ) : (
        <FlatList
          data={filteredList}
          keyExtractor={(item) => item.id.toString()}
          renderItem={({ item }) => (
            <TouchableOpacity 
              style={styles.card} 
              onPress={() => handleLaporanPress(item.id)}
              activeOpacity={0.9}
            >
              <View style={styles.cardRow}>
                {item.image ? (
                  <Image source={{ uri: getImageUrl(item.image) }} style={styles.cardThumb} />
                ) : (
                  <View style={styles.cardThumbPlaceholder}>
                    <Ionicons name="document-text-outline" size={24} color="#8F9CAE" />
                  </View>
                )}
                <View style={styles.cardContent}>
                  <Text style={styles.cardTitle} numberOfLines={1}>{item.title}</Text>
                  <Text style={styles.cardDesc} numberOfLines={2}>{item.description}</Text>
                  <Text style={styles.cardCategory}>{item.category_name || 'Infrastruktur'}</Text>
                </View>
                <StatusBadge status={item.status} />
              </View>
            </TouchableOpacity>
          )}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#C7D2FE" />}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="document-text-outline" size={48} color="#8F9CAE" style={{ marginBottom: 12 }} />
              <Text style={styles.emptyTitle}>Tidak Ada Laporan</Text>
              <Text style={styles.emptySubtitle}>Aduan Anda tidak ditemukan atau belum pernah dibuat.</Text>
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
    marginBottom: 16,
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
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#131826',
    borderRadius: 14,
    marginHorizontal: 16,
    paddingHorizontal: 12,
    height: 46,
    borderWidth: 1,
    borderColor: '#1F293D',
    marginBottom: 16,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 14,
  },
  filterContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    gap: 8,
    marginBottom: 16,
  },
  filterBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 12,
    backgroundColor: '#131826',
    borderWidth: 1,
    borderColor: '#1F293D',
  },
  filterBtnActive: {
    backgroundColor: '#C7D2FE',
    borderColor: '#818CF8',
  },
  filterText: {
    fontSize: 12,
    color: '#8F9CAE',
    fontWeight: '600',
  },
  filterTextActive: {
    color: '#1E1B4B',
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
  card: {
    backgroundColor: '#131826',
    borderRadius: 16,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#1F293D',
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardThumb: {
    width: 54,
    height: 54,
    borderRadius: 12,
    marginRight: 12,
    backgroundColor: '#1C2333',
  },
  cardThumbPlaceholder: {
    width: 54,
    height: 54,
    borderRadius: 12,
    marginRight: 12,
    backgroundColor: '#1C2333',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardContent: {
    flex: 1,
    marginRight: 8,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 2,
  },
  cardDesc: {
    fontSize: 12,
    color: '#8F9CAE',
    marginBottom: 4,
    lineHeight: 16,
  },
  cardCategory: {
    fontSize: 11,
    color: '#C7D2FE',
    fontWeight: '500',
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
