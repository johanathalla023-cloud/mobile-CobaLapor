import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  ActivityIndicator,
  Image,
  Text,
  Alert,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Dimensions,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import { useAlert } from '@/hooks/useAlert';
import api, { getImageUrl } from '@/config/api';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import Ionicons from '@expo/vector-icons/Ionicons';

const { width: SCREEN_W } = Dimensions.get('window');

interface Comment {
  id: number;
  comment: string;
  user_id: number;
  username: string;
  role?: string;
  created_at: string;
}

interface Laporan {
  id: number;
  title: string;
  description: string;
  status: string;
  image?: string;
  images?: string[];
  user_id: number;
  username: string;
  category_name?: string;
  created_at: string;
  tanggal_kejadian?: string;
  lokasi_kejadian?: string;
  instansi_tujuan?: string;
  rejection_reason?: string;
  comments?: Comment[];
}

export default function LaporanDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const { user } = useAuth();
  const { showAlert, showConfirm } = useAlert();

  const [laporan, setLaporan] = useState<Laporan | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [newComment, setNewComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (id) {
      fetchLaporan();
    }
  }, [id]);

  const fetchLaporan = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/laporan/${id}`);
      setLaporan(response.data);
    } catch (error) {
      console.error('Error fetching laporan:', error);
      showAlert('Error', 'Gagal memuat detail laporan', () => {
        router.back();
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = () => {
    showConfirm(
      'Hapus Laporan',
      'Apakah Anda yakin ingin menghapus laporan ini? Tindakan ini tidak dapat dibatalkan.',
      async () => {
        try {
          setDeleting(true);
          await api.delete(`/laporan/${id}`);
          showAlert('Berhasil', 'Laporan berhasil dihapus', () => {
            router.replace('/(tabs)/home');
          });
        } catch (error: any) {
          console.error('Error deleting laporan:', error);
          const errorMessage = error.response?.data?.error || 'Gagal menghapus laporan';
          showAlert('Error', errorMessage);
        } finally {
          setDeleting(false);
        }
      }
    );
  };

  const handleEdit = () => {
    router.push(`/(tabs)/laporan/${id}/edit`);
  };

  const handleAddComment = async () => {
    if (!newComment.trim()) return;
    setSubmitting(true);
    try {
      await api.post(`/comments/${id}`, { comment: newComment.trim() });
      setNewComment('');
      const response = await api.get(`/laporan/${id}`);
      setLaporan(response.data);
    } catch (error: any) {
      const msg = error.response?.data?.error || 'Gagal menambahkan komentar';
      showAlert('Error', msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteComment = (commentId: number) => {
    showConfirm(
      'Hapus Komentar',
      'Apakah Anda yakin ingin menghapus komentar ini?',
      async () => {
        try {
          await api.delete(`/comments/${commentId}`);
          const response = await api.get(`/laporan/${id}`);
          setLaporan(response.data);
        } catch (error: any) {
          const msg = error.response?.data?.error || 'Gagal menghapus komentar';
          showAlert('Error', msg);
        }
      }
    );
  };

  const formatTimeAgo = (dateStr: string) => {
    const now = new Date();
    const date = new Date(dateStr);
    const diffMs = now.getTime() - date.getTime();
    const diffMin = Math.floor(diffMs / 60000);
    if (diffMin < 1) return 'Baru saja';
    if (diffMin < 60) return `${diffMin}m lalu`;
    const diffHour = Math.floor(diffMin / 60);
    if (diffHour < 24) return `${diffHour}j lalu`;
    const diffDay = Math.floor(diffHour / 24);
    if (diffDay < 7) return `${diffDay}h lalu`;
    return date.toLocaleDateString('id-ID');
  };

  const canDeleteComment = (comment: Comment) => {
    if (!user) return false;
    if (user.id === comment.user_id) return true;
    if (user.role === 'admin' || user.role === 'super_admin') return true;
    return false;
  };

  const getInitial = (name: string) => name?.charAt(0).toUpperCase() || '?';

  const getAvatarColor = (role?: string) => {
    if (role === 'admin' || role === 'super_admin') return '#C7D2FE';
    return '#1F293D';
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'approved':
        return <Ionicons name="checkmark-circle" size={20} color="#34D399" />;
      case 'rejected':
        return <Ionicons name="close-circle" size={20} color="#F87171" />;
      case 'pending':
      default:
        return <Ionicons name="time" size={20} color="#A78BFA" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved':
        return '#34D399';
      case 'rejected':
        return '#F87171';
      case 'pending':
      default:
        return '#A78BFA';
    }
  };

  const getStatusBg = (status: string) => {
    switch (status) {
      case 'approved':
        return 'rgba(52, 211, 153, 0.15)';
      case 'rejected':
        return 'rgba(248, 113, 113, 0.15)';
      case 'pending':
      default:
        return 'rgba(167, 139, 250, 0.15)';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'approved':
        return 'Proses';
      case 'rejected':
        return 'Ditolak';
      case 'pending':
      default:
        return 'Menunggu';
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#C7D2FE" />
        </View>
      </SafeAreaView>
    );
  }

  if (!laporan) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centerContainer}>
          <Text style={styles.errorText}>Laporan tidak ditemukan</Text>
        </View>
      </SafeAreaView>
    );
  }

  const isOwnLaporan = user?.id === laporan.user_id;
  
  const images: string[] = (() => {
    if (Array.isArray(laporan.images) && laporan.images.length > 0) return laporan.images;
    if (laporan.image) return [laporan.image];
    return [];
  })();

  const comments = laporan.comments || [];

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Detail Laporan</Text>
        <View style={styles.spacer} />
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Images */}
          {images.length > 0 && (
            <View style={styles.imagesContainer}>
              <ScrollView
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
              >
                {images.map((img, index) => (
                  <Image
                    key={index}
                    source={{ uri: getImageUrl(img) }}
                    style={[styles.image, { width: SCREEN_W }]}
                    defaultSource={require('@/assets/images/placeholder.png')}
                  />
                ))}
              </ScrollView>
            </View>
          )}

          <View style={styles.contentContainer}>
            {/* Status */}
              <View
                style={[
                  styles.statusBadge,
                  { backgroundColor: getStatusBg(laporan.status) },
                ]}
              >
              <View style={styles.statusContent}>
                {getStatusIcon(laporan.status)}
                <Text style={[styles.statusLabel, { color: getStatusColor(laporan.status) }]}>
                  {getStatusLabel(laporan.status)}
                </Text>
              </View>
            </View>

            {/* Title */}
            <Text style={styles.title}>{laporan.title}</Text>

            {/* Metadata */}
            <View style={styles.metadataContainer}>
              <Card style={styles.card}>
                <View style={styles.metadataRow}>
                  <Text style={styles.metadataLabel}>Oleh</Text>
                  <Text style={styles.metadataValue}>{laporan.username}</Text>
                </View>
                <View style={styles.metadataRow}>
                  <Text style={styles.metadataLabel}>Tanggal</Text>
                  <Text style={styles.metadataValue}>
                    {new Date(laporan.created_at).toLocaleDateString('id-ID')}
                  </Text>
                </View>
                {laporan.category_name && (
                  <View style={styles.metadataRow}>
                    <Text style={styles.metadataLabel}>Kategori</Text>
                    <Text style={styles.metadataValue}>{laporan.category_name}</Text>
                  </View>
                )}
              </Card>
            </View>

            {/* Description */}
            <Card style={styles.card}>
              <Text style={styles.sectionTitle}>Deskripsi</Text>
              <Text style={styles.description}>{laporan.description}</Text>
            </Card>

            {/* Additional Info */}
            {(laporan.tanggal_kejadian || laporan.lokasi_kejadian || laporan.instansi_tujuan) && (
              <Card style={styles.card}>
                {laporan.tanggal_kejadian && (
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Tanggal Kejadian</Text>
                    <Text style={styles.infoValue}>{laporan.tanggal_kejadian}</Text>
                  </View>
                )}
                {laporan.lokasi_kejadian && (
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Lokasi Kejadian</Text>
                    <Text style={styles.infoValue}>{laporan.lokasi_kejadian}</Text>
                  </View>
                )}
                {laporan.instansi_tujuan && (
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Institusi Tujuan</Text>
                    <Text style={styles.infoValue}>{laporan.instansi_tujuan}</Text>
                  </View>
                )}
              </Card>
            )}

            {/* Rejection Reason */}
            {laporan.status === 'rejected' && laporan.rejection_reason && (
              <View style={styles.rejectionCard}>
                <Ionicons name="close-circle" size={20} color="#F87171" style={{ marginBottom: 8 }} />
                <Text style={styles.rejectionTitle}>Alasan Penolakan</Text>
                <Text style={styles.rejectionReason}>{laporan.rejection_reason}</Text>
              </View>
            )}

            {/* Action Buttons */}
            {isOwnLaporan && (
              <View style={styles.actionButtons}>
                <Button
                  onPress={handleEdit}
                  title="Edit"
                  variant="primary"
                  style={styles.editButton}
                />
                <Button
                  onPress={handleDelete}
                  title="Hapus"
                  variant="danger"
                  loading={deleting}
                  style={styles.deleteButton}
                />
              </View>
            )}

            {/* ── Comments Section ── */}
            <View style={styles.commentsSection}>
              {/* Header */}
              <View style={styles.commentsHeader}>
                <View style={styles.commentsHeaderLeft}>
                  <Ionicons name="chatbubbles-outline" size={20} color="#C7D2FE" />
                  <Text style={styles.commentsHeaderTitle}>Komentar & Koordinasi</Text>
                </View>
                <View style={styles.commentCountBadge}>
                  <Text style={styles.commentCountText}>{comments.length}</Text>
                </View>
              </View>

              {/* Comment List */}
              {comments.length === 0 ? (
                <View style={styles.emptyComments}>
                  <Ionicons name="chatbox-ellipses-outline" size={32} color="#8F9CAE" />
                  <Text style={styles.emptyCommentsText}>Belum ada komentar</Text>
                </View>
              ) : (
                comments.map((comment) => (
                  <View key={comment.id} style={styles.commentItem}>
                    <View style={styles.commentAvatar}>
                      <Text style={styles.commentAvatarText}>
                        {getInitial(comment.username)}
                      </Text>
                    </View>
                    <View style={styles.commentBody}>
                      <View style={styles.commentHeader}>
                        <View style={styles.commentUserRow}>
                          <Text style={styles.commentUsername}>{comment.username}</Text>
                          {(comment.role === 'admin' || comment.role === 'super_admin') && (
                            <View style={styles.adminBadge}>
                              <Text style={styles.adminBadgeText}>Admin</Text>
                            </View>
                          )}
                        </View>
                        <View style={styles.commentMeta}>
                          <Text style={styles.commentTime}>
                            {formatTimeAgo(comment.created_at)}
                          </Text>
                          {canDeleteComment(comment) && (
                            <TouchableOpacity
                              onPress={() => handleDeleteComment(comment.id)}
                              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                            >
                              <Ionicons name="trash-outline" size={16} color="#F87171" />
                            </TouchableOpacity>
                          )}
                        </View>
                      </View>
                      <Text style={styles.commentText}>{comment.comment}</Text>
                    </View>
                  </View>
                ))
              )}
            </View>
          </View>
        </ScrollView>

        {/* ── Comment Input ── */}
        <View style={styles.commentInputContainer}>
          <TextInput
            style={styles.commentInput}
            placeholder="Tulis komentar..."
            placeholderTextColor="#8F9CAE"
            value={newComment}
            onChangeText={setNewComment}
            multiline
            maxLength={500}
          />
          <TouchableOpacity
            style={[styles.sendButton, !newComment.trim() && styles.sendButtonDisabled]}
            onPress={handleAddComment}
            disabled={!newComment.trim() || submitting}
            activeOpacity={0.7}
          >
            {submitting ? (
              <ActivityIndicator size="small" color="#1E1B4B" />
            ) : (
              <Ionicons name="send" size={18} color="#1E1B4B" />
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0E1A',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#0A0E1A',
    borderBottomWidth: 1,
    borderBottomColor: '#1F293D',
  },
  backButton: {
    padding: 8,
    marginHorizontal: -8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
    flex: 1,
    textAlign: 'center',
  },
  spacer: {
    width: 40,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    flexGrow: 1,
  },
  imagesContainer: {
    height: 300,
    backgroundColor: '#1C2333',
  },
  image: {
    height: 300,
    resizeMode: 'cover',
  },
  contentContainer: {
    padding: 16,
  },
  statusBadge: {
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  statusContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statusLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  title: {
    fontSize: 24,
    fontWeight: '900',
    color: '#FFFFFF',
    marginBottom: 16,
    lineHeight: 32,
  },
  card: {
    backgroundColor: '#131826',
    borderWidth: 1,
    borderColor: '#1F293D',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  metadataContainer: {
    marginBottom: 16,
  },
  metadataRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#1F293D',
  },
  metadataLabel: {
    fontSize: 14,
    color: '#8F9CAE',
    fontWeight: '500',
  },
  metadataValue: {
    fontSize: 14,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  description: {
    fontSize: 14,
    color: '#8F9CAE',
    lineHeight: 20,
  },
  infoRow: {
    marginBottom: 12,
  },
  infoLabel: {
    fontSize: 12,
    color: '#8F9CAE',
    fontWeight: '500',
    marginBottom: 4,
  },
  infoValue: {
    fontSize: 14,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  rejectionCard: {
    backgroundColor: 'rgba(248, 113, 113, 0.08)',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(248, 113, 113, 0.2)',
  },
  rejectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#F87171',
    marginBottom: 8,
  },
  rejectionReason: {
    fontSize: 14,
    color: '#FCA5A5',
    lineHeight: 20,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 24,
    marginBottom: 32,
  },
  editButton: {
    flex: 1,
  },
  deleteButton: {
    flex: 1,
  },
  errorText: {
    fontSize: 16,
    color: '#8F9CAE',
  },

  // ── Comments ──
  commentsSection: {
    marginTop: 8,
    marginBottom: 16,
  },
  commentsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  commentsHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  commentsHeaderTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  commentCountBadge: {
    backgroundColor: '#C7D2FE',
    borderRadius: 10,
    minWidth: 22,
    height: 22,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  commentCountText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1E1B4B',
  },
  emptyComments: {
    alignItems: 'center',
    paddingVertical: 32,
    backgroundColor: '#131826',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#1F293D',
  },
  emptyCommentsText: {
    fontSize: 14,
    color: '#8F9CAE',
    marginTop: 8,
  },
  commentItem: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  commentAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#1F293D',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
    marginTop: 2,
  },
  commentAvatarText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#C7D2FE',
  },
  commentBody: {
    flex: 1,
    backgroundColor: '#131826',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#1F293D',
  },
  commentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 6,
  },
  commentUserRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  commentUsername: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  adminBadge: {
    backgroundColor: 'rgba(199, 210, 254, 0.15)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  adminBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#C7D2FE',
  },
  commentMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  commentTime: {
    fontSize: 11,
    color: '#8F9CAE',
  },
  commentText: {
    fontSize: 14,
    color: '#D1D5DB',
    lineHeight: 20,
  },
  commentInputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#0A0E1A',
    borderTopWidth: 1,
    borderTopColor: '#1F293D',
  },
  commentInput: {
    flex: 1,
    backgroundColor: '#131826',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    color: '#FFFFFF',
    maxHeight: 100,
    borderWidth: 1,
    borderColor: '#1F293D',
    marginRight: 10,
  },
  sendButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#C7D2FE',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonDisabled: {
    opacity: 0.4,
  },
});
