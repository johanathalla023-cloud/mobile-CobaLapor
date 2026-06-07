import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  ActivityIndicator,
  TouchableOpacity,
  Image,
  Text,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Animated,
  TextInput,
  Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import { useImagePicker } from '@/hooks/useImagePicker';
import api from '@/config/api';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Ionicons from '@expo/vector-icons/Ionicons';

interface Category {
  id: number;
  name: string;
}

interface Institution {
  id: number;
  name: string;
}

// ── Success Modal ────────────────────────────────────────────────────
const SuccessModal = ({ visible, onDone }: { visible: boolean; onDone: () => void }) => {
  const scaleAnim = useRef(new Animated.Value(0)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(scaleAnim, { toValue: 1, tension: 60, friction: 8, useNativeDriver: true }),
        Animated.timing(opacityAnim, { toValue: 1, duration: 200, useNativeDriver: true }),
      ]).start();
    } else {
      scaleAnim.setValue(0);
      opacityAnim.setValue(0);
    }
  }, [visible]);

  if (!visible) return null;

  return (
    <Animated.View style={[modalStyles.overlay, { opacity: opacityAnim }]}>
      <Animated.View style={[modalStyles.card, { transform: [{ scale: scaleAnim }] }]}>
        <View style={modalStyles.iconCircle}>
          <Ionicons name="checkmark-circle" size={56} color="#10B981" />
        </View>
        <Text style={modalStyles.title}>Laporan Berhasil!</Text>
        <Text style={modalStyles.subtitle}>
          Laporan Anda telah berhasil dikirim dan sedang menunggu verifikasi.
        </Text>
        <TouchableOpacity style={modalStyles.btn} onPress={onDone} activeOpacity={0.85}>
          <Text style={modalStyles.btnText}>Lihat Dashboard →</Text>
        </TouchableOpacity>
      </Animated.View>
    </Animated.View>
  );
};

const modalStyles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 9999,
  },
  card: {
    backgroundColor: '#1F2937',
    borderRadius: 24,
    padding: 32,
    width: '82%',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#374151',
  },
  iconCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: '#064E3B',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: '#F9FAFB',
    marginBottom: 10,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: '#9CA3AF',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
  },
  btn: {
    backgroundColor: '#3B82F6',
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 32,
    width: '100%',
    alignItems: 'center',
  },
  btnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
  },
});

// ── Main Screen ────────────────────────────────────────────────────
const { width: SCREEN_W } = Dimensions.get('window');

export default function CreateLaporanScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { selectedImages, addImage, removeImage, clearImages } = useImagePicker();

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    tanggal_kejadian: '',
    lokasi_kejadian: '',
    instansi_tujuan: '',
    category_id: '',
  });
  const [categories, setCategories] = useState<Category[]>([]);
  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [loading, setLoading] = useState(false);
  const [fetchLoading, setFetchLoading] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showSuccess, setShowSuccess] = useState(false);

  const progressAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!user) {
      router.replace('/(auth)/login');
      return;
    }

    const fetchData = async () => {
      try {
        const [catRes, instRes] = await Promise.all([
          api.get('/categories'),
          api.get('/institutions'),
        ]);
        setCategories(catRes.data || []);
        setInstitutions(instRes.data || []);
      } catch (error) {
        console.error('Error fetching data:', error);
      } finally {
        setFetchLoading(false);
      }
    };

    fetchData();
  }, [user, router]);

  const calcProgress = () => {
    const fields = [
      formData.title.trim(),
      formData.description.trim(),
      formData.category_id,
      formData.tanggal_kejadian,
      formData.lokasi_kejadian,
    ];
    const filled = fields.filter(Boolean).length;
    return filled / fields.length;
  };

  useEffect(() => {
    const prog = calcProgress();
    Animated.timing(progressAnim, {
      toValue: prog * (SCREEN_W - 32),
      duration: 300,
      useNativeDriver: false,
    }).start();
  }, [formData]);

  const handleChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.title.trim()) newErrors.title = 'Judul wajib diisi';
    if (!formData.description.trim()) newErrors.description = 'Deskripsi wajib diisi';
    
    if (formData.tanggal_kejadian.trim()) {
      const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
      if (!dateRegex.test(formData.tanggal_kejadian.trim())) {
        newErrors.tanggal_kejadian = 'Format tanggal harus YYYY-MM-DD (contoh: 2026-06-03)';
      } else {
        const parts = formData.tanggal_kejadian.split('-');
        const year = parseInt(parts[0], 10);
        const month = parseInt(parts[1], 10);
        const day = parseInt(parts[2], 10);
        if (month < 1 || month > 12 || day < 1 || day > 31) {
          newErrors.tanggal_kejadian = 'Tanggal tidak valid';
        }
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;
    setLoading(true);

    try {
      const token = await AsyncStorage.getItem('token');

      const formDataToSend = new FormData();
      formDataToSend.append('title', formData.title);
      formDataToSend.append('description', formData.description);
      if (formData.tanggal_kejadian) formDataToSend.append('tanggal_kejadian', formData.tanggal_kejadian);
      if (formData.lokasi_kejadian) formDataToSend.append('lokasi_kejadian', formData.lokasi_kejadian);
      if (formData.instansi_tujuan) formDataToSend.append('instansi_tujuan', formData.instansi_tujuan);
      if (formData.category_id) formDataToSend.append('category_id', formData.category_id);

      for (let index = 0; index < selectedImages.length; index++) {
        const image = selectedImages[index];
        const mimeType = image.type || 'image/jpeg';
        const fileName = image.name || `photo_${index}.jpg`;

        if (Platform.OS === 'web') {
          try {
            const response = await fetch(image.uri);
            const blob = await response.blob();
            const file = new File([blob], fileName, { type: mimeType });
            formDataToSend.append('files', file);
          } catch (e) {
            formDataToSend.append('files', {
              uri: image.uri,
              type: mimeType,
              name: fileName,
            } as any);
          }
        } else {
          formDataToSend.append('files', {
            uri: image.uri,
            type: mimeType,
            name: fileName,
          } as any);
        }
      }

      const apiBaseUrl = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000/api';
      const response = await fetch(`${apiBaseUrl}/laporan`, {
        method: 'POST',
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: formDataToSend,
      });

      const responseData = await response.json();
      if (!response.ok) {
        throw new Error(responseData?.error || `HTTP error ${response.status}`);
      }

      setShowSuccess(true);
    } catch (error: any) {
      setErrors({ submit: error.message || 'Gagal membuat laporan' });
    } finally {
      setLoading(false);
    }
  };

  const handleSuccessDone = () => {
    setShowSuccess(false);
    clearImages();
    setFormData({ title: '', description: '', tanggal_kejadian: '', lokasi_kejadian: '', instansi_tujuan: '', category_id: '' });
    router.replace('/(tabs)/home');
  };

  if (fetchLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#C7D2FE" />
          <Text style={styles.loadingText}>Memuat data...</Text>
        </View>
      </SafeAreaView>
    );
  }

  // Use fallback categories if API returned none
  const displayCategories = categories.length > 0 ? categories : [
    { id: -1, name: 'Infrastruktur' },
    { id: -2, name: 'Keamanan' },
    { id: -3, name: 'Kebersihan' },

    { id: -4, name: 'Fasilitas Umum' },
  ];

  return (
    <SafeAreaView style={styles.container}>
      <SuccessModal visible={showSuccess} onDone={handleSuccessDone} />

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>

        {/* ── Top Header ── */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} activeOpacity={0.7}>
            <Ionicons name="arrow-back" size={22} color="#FFFFFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Buat Laporan Baru</Text>
          <View style={{ width: 40 }} />
        </View>

        {/* ── Step Bar ── */}
        <View style={styles.stepBar}>
          <View style={styles.stepBarTrack}>
            <Animated.View style={[styles.stepBarFill, { width: progressAnim }]} />
          </View>
          <View style={styles.stepLabelRow}>
            <Text style={styles.stepLabel}>LANGKAH 1 DARI 1</Text>
            <Text style={styles.stepLabelRight}>Detail Pengajuan</Text>
          </View>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >

          {/* ── Judul Laporan ── */}
          <Text style={styles.fieldLabel}>JUDUL LAPORAN</Text>
          <View style={[styles.inputBox, errors.title ? styles.inputBoxError : null]}>
            <TextInput
              style={styles.textInput}
              placeholder="Apa yang ingin Anda laporkan?"
              placeholderTextColor="#4A5568"
              value={formData.title}
              onChangeText={(t) => handleChange('title', t)}
            />
          </View>
          {errors.title && <Text style={styles.errorText}>{errors.title}</Text>}

          {/* ── Kategori ── */}
          <Text style={styles.fieldLabel}>KATEGORI</Text>
          <View style={styles.chipsContainer}>
            {displayCategories.map((item, index) => {
              const isActive = formData.category_id === item.id.toString();
              return (
                <TouchableOpacity
                  key={`${item.id}-${index}`}
                  style={[styles.chip, isActive && styles.chipActive]}
                  onPress={() => item.id > 0 ? handleChange('category_id', isActive ? '' : item.id.toString()) : null}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.chipText, isActive && styles.chipTextActive]}>
                    {item.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* ── Lokasi Kejadian ── */}
          <Text style={styles.fieldLabel}>LOKASI KEJADIAN</Text>
          <View style={styles.inputBox}>
            <TextInput
              style={[styles.textInput, { flex: 1 }]}
              placeholder="Cari atau pilih lokasi..."
              placeholderTextColor="#4A5568"
              value={formData.lokasi_kejadian}
              onChangeText={(t) => handleChange('lokasi_kejadian', t)}
            />
            <Ionicons name="location-outline" size={20} color="#8F9CAE" />
          </View>

          {/* ── Unggah Foto ── */}
          <Text style={styles.fieldLabel}>UNGGAH FOTO</Text>
          <TouchableOpacity
            style={styles.photoUploadBox}
            onPress={addImage}
            activeOpacity={0.8}
          >
            {selectedImages.length === 0 ? (
              <>
                <View style={styles.photoIconWrap}>
                  <Ionicons name="camera-outline" size={32} color="#8F9CAE" />
                  <View style={styles.photoIconPlus}>
                    <Ionicons name="add" size={11} color="#FFFFFF" />
                  </View>
                </View>
                <Text style={styles.photoUploadTitle}>Klik untuk unggah foto atau bukti</Text>
                <Text style={styles.photoUploadSub}>Format JPG, PNG (Maks. 5MB)</Text>
              </>
            ) : (
              <View style={styles.photoPreviewContainer}>
                <FlatList
                  data={selectedImages}
                  keyExtractor={(_, index) => index.toString()}
                  renderItem={({ item, index }) => (
                    <View style={styles.photoThumb}>
                      <Image source={{ uri: item.uri }} style={styles.photoImg} />
                      <TouchableOpacity
                        style={styles.removePhoto}
                        onPress={() => removeImage(index)}
                      >
                        <Ionicons name="close" size={12} color="#fff" />
                      </TouchableOpacity>
                    </View>
                  )}
                  horizontal
                  showsHorizontalScrollIndicator={false}
                />
                <TouchableOpacity style={styles.addMorePhotoBtn} onPress={addImage}>
                  <Ionicons name="add" size={18} color="#C7D2FE" />
                  <Text style={styles.addMorePhotoText}>Tambah</Text>
                </TouchableOpacity>
              </View>
            )}
          </TouchableOpacity>

          {/* ── Detail Laporan ── */}
          <Text style={styles.fieldLabel}>DETAIL LAPORAN</Text>
          <View style={[styles.inputBox, styles.textareaBox, errors.description ? styles.inputBoxError : null]}>
            <TextInput
              style={[styles.textInput, styles.textarea]}
              placeholder="Jelaskan kronologi kejadian secara detail..."
              placeholderTextColor="#4A5568"
              multiline
              numberOfLines={6}
              value={formData.description}
              onChangeText={(t) => handleChange('description', t)}
              textAlignVertical="top"
            />
          </View>
          {errors.description && <Text style={styles.errorText}>{errors.description}</Text>}

          {/* ── Tanggal (Optional) ── */}
          {formData.lokasi_kejadian.length > 0 && (
            <>
              <Text style={styles.fieldLabel}>TANGGAL KEJADIAN (OPSIONAL)</Text>
              <View style={[styles.inputBox, errors.tanggal_kejadian ? styles.inputBoxError : null]}>
                <Ionicons name="calendar-outline" size={18} color="#8F9CAE" style={{ marginRight: 8 }} />
                <TextInput
                  style={styles.textInput}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor="#4A5568"
                  value={formData.tanggal_kejadian}
                  onChangeText={(t) => handleChange('tanggal_kejadian', t)}
                />
              </View>
              {errors.tanggal_kejadian && <Text style={styles.errorText}>{errors.tanggal_kejadian}</Text>}
            </>
          )}

          {/* ── Institusi (if available) ── */}
          {institutions.length > 0 && (
            <>
              <Text style={styles.fieldLabel}>INSTITUSI TUJUAN</Text>
              <View style={styles.chipsContainer}>
                {institutions.map((item) => {
                  const isActive = formData.instansi_tujuan === item.id.toString();
                  return (
                    <TouchableOpacity
                      key={item.id}
                      style={[styles.chip, isActive && styles.chipActive]}
                      onPress={() => handleChange('instansi_tujuan', isActive ? '' : item.id.toString())}
                      activeOpacity={0.8}
                    >
                      <Text style={[styles.chipText, isActive && styles.chipTextActive]}>
                        {item.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </>
          )}

          {/* ── Error Banner ── */}
          {errors.submit && (
            <View style={styles.errorBanner}>
              <Ionicons name="alert-circle" size={18} color="#F87171" />
              <Text style={styles.errorBannerText}>{errors.submit}</Text>
            </View>
          )}

          {/* ── Submit Button ── */}
          <TouchableOpacity
            style={[styles.submitBtn, loading && styles.submitBtnDisabled]}
            onPress={handleSubmit}
            disabled={loading}
            activeOpacity={0.88}
          >
            {loading ? (
              <ActivityIndicator color="#1E1B4B" />
            ) : (
              <>
                <Text style={styles.submitBtnText}>Kirim Laporan</Text>
                <Ionicons name="send" size={18} color="#1E1B4B" style={{ marginLeft: 8 }} />
              </>
            )}
          </TouchableOpacity>

          <View style={{ height: 40 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0E1A',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    color: '#8F9CAE',
    fontSize: 14,
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.05)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#C7D2FE',
    letterSpacing: -0.3,
  },

  // Step Bar
  stepBar: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  stepBarTrack: {
    height: 3,
    backgroundColor: '#1F293D',
    borderRadius: 2,
    marginBottom: 8,
    overflow: 'hidden',
  },
  stepBarFill: {
    height: 3,
    backgroundColor: '#818CF8',
    borderRadius: 2,
  },
  stepLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  stepLabel: {
    fontSize: 11,
    color: '#8F9CAE',
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  stepLabelRight: {
    fontSize: 11,
    color: '#8F9CAE',
    fontWeight: '600',
  },

  // Scroll
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 20,
  },

  // Field Label
  fieldLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#8F9CAE',
    letterSpacing: 0.8,
    marginBottom: 8,
    marginTop: 18,
  },

  // Input
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#131826',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#1F293D',
    paddingHorizontal: 14,
    minHeight: 52,
  },
  inputBoxError: {
    borderColor: '#F87171',
  },
  textareaBox: {
    alignItems: 'flex-start',
    paddingTop: 14,
    paddingBottom: 14,
  },
  textInput: {
    flex: 1,
    fontSize: 14,
    color: '#FFFFFF',
    minHeight: 44,
  },
  textarea: {
    minHeight: 130,
  },
  errorText: {
    color: '#F87171',
    fontSize: 12,
    marginTop: 6,
    marginLeft: 2,
  },

  // Category Chips
  chipsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#1F293D',
    backgroundColor: '#131826',
    marginBottom: 4,
  },
  chipActive: {
    borderColor: '#818CF8',
    backgroundColor: 'rgba(129, 140, 248, 0.1)',
  },
  chipText: {
    fontSize: 13,
    color: '#8F9CAE',
    fontWeight: '500',
  },
  chipTextActive: {
    color: '#C7D2FE',
    fontWeight: '700',
  },

  // Photo Upload
  photoUploadBox: {
    backgroundColor: '#131826',
    borderRadius: 14,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#1F293D',
    paddingVertical: 36,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 170,
  },
  photoIconWrap: {
    position: 'relative',
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(255,255,255,0.04)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  photoIconPlus: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#8F9CAE',
    justifyContent: 'center',
    alignItems: 'center',
  },
  photoUploadTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 4,
  },
  photoUploadSub: {
    fontSize: 12,
    color: '#8F9CAE',
    textAlign: 'center',
  },
  photoPreviewContainer: {
    width: '100%',
    alignItems: 'flex-start',
  },
  photoThumb: {
    position: 'relative',
    marginRight: 10,
  },
  photoImg: {
    width: 80,
    height: 80,
    borderRadius: 12,
    backgroundColor: '#1C2333',
  },
  removePhoto: {
    position: 'absolute',
    top: -5,
    right: -5,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#F87171',
    justifyContent: 'center',
    alignItems: 'center',
  },
  addMorePhotoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 10,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: 'rgba(199, 210, 254, 0.08)',
    borderWidth: 1,
    borderColor: '#1F293D',
  },
  addMorePhotoText: {
    fontSize: 13,
    color: '#C7D2FE',
    fontWeight: '600',
  },

  // Error Banner
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(248, 113, 113, 0.08)',
    borderRadius: 12,
    padding: 14,
    marginTop: 16,
    borderWidth: 1,
    borderColor: 'rgba(248, 113, 113, 0.2)',
  },
  errorBannerText: {
    color: '#F87171',
    fontSize: 13,
    flex: 1,
  },

  // Submit
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#818CF8',
    borderRadius: 16,
    paddingVertical: 17,
    marginTop: 24,
    shadowColor: '#818CF8',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 14,
    elevation: 8,
  },
  submitBtnDisabled: { opacity: 0.55 },
  submitBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 17 },
});

