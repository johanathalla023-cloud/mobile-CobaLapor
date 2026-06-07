'use client';
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  TouchableOpacity,
  TextInput,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import { useAlert } from '@/hooks/useAlert';
import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';

export default function RegisterScreen() {
  const router = useRouter();
  const { register, user, loading: authLoading } = useAuth();
  const { showAlert } = useAlert();

  const [formData, setFormData] = useState({
    nik: '',
    nama_lengkap: '',
    email: '',
    password: '',
    confirmPassword: '',
    alamat: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!authLoading && user) {
      router.replace('/(tabs)/home');
    }
  }, [user, authLoading, router]);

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
    if (!formData.nik.trim()) {
      newErrors.nik = 'NIK wajib diisi';
    } else if (!/^\d{16}$/.test(formData.nik)) {
      newErrors.nik = 'NIK harus 16 digit angka';
    }
    if (!formData.nama_lengkap.trim()) {
      newErrors.nama_lengkap = 'Nama lengkap wajib diisi';
    } else if (formData.nama_lengkap.trim().length < 5) {
      newErrors.nama_lengkap = 'Nama lengkap minimal 5 karakter';
    }
    if (!formData.email.trim()) {
      newErrors.email = 'Email wajib diisi';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Format email tidak valid';
    }
    if (!formData.alamat.trim()) {
      newErrors.alamat = 'Alamat wajib diisi';
    } else if (formData.alamat.trim().length < 10) {
      newErrors.alamat = 'Alamat minimal 10 karakter';
    }
    if (!formData.password) {
      newErrors.password = 'Password wajib diisi';
    } else if (formData.password.length < 6) {
      newErrors.password = 'Password minimal 6 karakter';
    }
    if (!formData.confirmPassword) {
      newErrors.confirmPassword = 'Konfirmasi password wajib diisi';
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Password tidak cocok';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;
    setLoading(true);
    const result = await register(
      formData.nik,
      formData.nama_lengkap,
      formData.email,
      formData.password,
      formData.alamat
    );
    setLoading(false);
    if (result.success) {
      showAlert('Register Berhasil', result.message || 'Silakan login dengan akun Anda', () => {
        router.push('/(auth)/login');
      });
    } else {
      showAlert('Register Gagal', result.message || 'Terjadi kesalahan');
    }
  };

  const handleNavigateToLogin = () => {
    router.push('/(auth)/login');
  };

  if (authLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <ActivityIndicator size="large" color="#7C6FE0" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Header / Logo */}
          <View style={styles.header}>
            <View style={styles.logoRow}>
              <Ionicons name="layers-outline" size={22} color="#7C6FE0" />
              <Text style={styles.logoText}>  LaporYuk!</Text>
            </View>
          </View>

          {/* Title */}
          <View style={styles.titleSection}>
            <Text style={styles.titleText}>Buat Akun Baru</Text>
            <Text style={styles.subtitleText}>
              Lengkapi data diri Anda untuk mulai{'\n'}melaporkan aspirasi dan pengaduan.
            </Text>
          </View>

          {/* Form Card */}
          <View style={styles.card}>
            {/* NIK Field */}
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>NIK (16 DIGIT)</Text>
              <View style={[styles.inputWrapper, errors.nik ? styles.inputWrapperError : null]}>
                <Ionicons name="card-outline" size={18} color="#6B7A9A" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Contoh: 320123 ..."
                  placeholderTextColor="#4A5570"
                  keyboardType="numeric"
                  maxLength={16}
                  value={formData.nik}
                  onChangeText={(text) => handleChange('nik', text)}
                />
              </View>
              {errors.nik ? <Text style={styles.errorText}>{errors.nik}</Text> : null}
            </View>

            {/* Nama Lengkap */}
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>NAMA LENGKAP</Text>
              <View style={[styles.inputWrapper, errors.nama_lengkap ? styles.inputWrapperError : null]}>
                <Ionicons name="person-outline" size={18} color="#6B7A9A" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Nama sesuai KTP"
                  placeholderTextColor="#4A5570"
                  value={formData.nama_lengkap}
                  onChangeText={(text) => handleChange('nama_lengkap', text)}
                />
              </View>
              {errors.nama_lengkap ? <Text style={styles.errorText}>{errors.nama_lengkap}</Text> : null}
            </View>

            {/* Email */}
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>EMAIL</Text>
              <View style={[styles.inputWrapper, errors.email ? styles.inputWrapperError : null]}>
                <Ionicons name="mail-outline" size={18} color="#6B7A9A" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="nama@email.com"
                  placeholderTextColor="#4A5570"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={formData.email}
                  onChangeText={(text) => handleChange('email', text)}
                />
              </View>
              {errors.email ? <Text style={styles.errorText}>{errors.email}</Text> : null}
            </View>

            {/* Alamat Lengkap */}
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>ALAMAT LENGKAP</Text>
              <View style={[styles.inputWrapper, styles.textAreaWrapper, errors.alamat ? styles.inputWrapperError : null]}>
                <Ionicons name="location-outline" size={18} color="#6B7A9A" style={[styles.inputIcon, { alignSelf: 'flex-start', marginTop: 13 }]} />
                <TextInput
                  style={[styles.input, styles.textArea]}
                  placeholder="Jl. Raya Utama No. 123..."
                  placeholderTextColor="#4A5570"
                  multiline
                  numberOfLines={3}
                  value={formData.alamat}
                  onChangeText={(text) => handleChange('alamat', text)}
                />
              </View>
              {errors.alamat ? <Text style={styles.errorText}>{errors.alamat}</Text> : null}
            </View>

            {/* Password */}
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>PASSWORD</Text>
              <View style={[styles.inputWrapper, errors.password ? styles.inputWrapperError : null]}>
                <Ionicons name="lock-closed-outline" size={18} color="#6B7A9A" style={styles.inputIcon} />
                <TextInput
                  style={[styles.input, { paddingRight: 44 }]}
                  placeholder="••••••••"
                  placeholderTextColor="#4A5570"
                  secureTextEntry={!showPassword}
                  value={formData.password}
                  onChangeText={(text) => handleChange('password', text)}
                />
                <TouchableOpacity style={styles.eyeBtn} onPress={() => setShowPassword(!showPassword)}>
                  <Ionicons
                    name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                    size={20}
                    color="#6B7A9A"
                  />
                </TouchableOpacity>
              </View>
              {errors.password ? <Text style={styles.errorText}>{errors.password}</Text> : null}
            </View>

            {/* Konfirmasi Password */}
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>KONFIRMASI PASSWORD</Text>
              <View style={[styles.inputWrapper, errors.confirmPassword ? styles.inputWrapperError : null]}>
                <Ionicons name="shield-checkmark-outline" size={18} color="#6B7A9A" style={styles.inputIcon} />
                <TextInput
                  style={[styles.input, { paddingRight: 44 }]}
                  placeholder="••••••••"
                  placeholderTextColor="#4A5570"
                  secureTextEntry={!showConfirmPassword}
                  value={formData.confirmPassword}
                  onChangeText={(text) => handleChange('confirmPassword', text)}
                />
                <TouchableOpacity style={styles.eyeBtn} onPress={() => setShowConfirmPassword(!showConfirmPassword)}>
                  <Ionicons
                    name={showConfirmPassword ? 'eye-off-outline' : 'eye-outline'}
                    size={20}
                    color="#6B7A9A"
                  />
                </TouchableOpacity>
              </View>
              {errors.confirmPassword ? <Text style={styles.errorText}>{errors.confirmPassword}</Text> : null}
            </View>

            {/* Register Button */}
            <TouchableOpacity
              onPress={handleSubmit}
              disabled={loading}
              activeOpacity={0.85}
              style={styles.registerBtnOuter}
            >
              <LinearGradient
                colors={['#8B80F0', '#6A5AE0']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.registerBtn}
              >
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <View style={styles.registerBtnInner}>
                    <Text style={styles.registerBtnText}>Daftar Sekarang</Text>
                    <Ionicons name="arrow-forward" size={20} color="#fff" style={{ marginLeft: 6 }} />
                  </View>
                )}
              </LinearGradient>
            </TouchableOpacity>
          </View>

          {/* Login Link */}
          <View style={styles.loginRow}>
            <Text style={styles.loginText}>Sudah memiliki akun?</Text>
            <TouchableOpacity onPress={handleNavigateToLogin}>
              <Text style={styles.loginLink}>  Masuk di sini</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Bottom Tab Bar */}
      <View style={styles.bottomTab}>
        <TouchableOpacity style={styles.tabItem} onPress={handleNavigateToLogin}>
          <Ionicons name="log-in-outline" size={22} color="#6B7A9A" />
          <Text style={styles.tabLabel}>Masuk</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.tabItemActive}>
          <LinearGradient
            colors={['#7C6FE0', '#5A4FCF']}
            style={styles.tabActiveGradient}
          >
            <Ionicons name="person-add-outline" size={20} color="#fff" />
          </LinearGradient>
          <Text style={styles.tabLabelActive}>Daftar</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const DARK_BG = '#0F1624';
const CARD_BG = '#141E30';
const INPUT_BG = '#0D1526';
const BORDER_COLOR = '#1E2D45';
const PURPLE = '#7C6FE0';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: DARK_BG,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 20,
  },
  header: {
    alignItems: 'center',
    marginBottom: 24,
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  titleSection: {
    marginBottom: 20,
  },
  titleText: {
    fontSize: 24,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 6,
  },
  subtitleText: {
    fontSize: 14,
    color: '#8A9BBB',
    lineHeight: 20,
  },
  card: {
    backgroundColor: CARD_BG,
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: BORDER_COLOR,
  },
  fieldGroup: {
    marginBottom: 14,
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#8A9BBB',
    marginBottom: 7,
    letterSpacing: 1,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: INPUT_BG,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: BORDER_COLOR,
  },
  textAreaWrapper: {
    alignItems: 'flex-start',
  },
  inputWrapperError: {
    borderColor: '#EF4444',
  },
  inputIcon: {
    marginLeft: 12,
  },
  input: {
    flex: 1,
    paddingHorizontal: 10,
    paddingVertical: 13,
    fontSize: 14,
    color: '#FFFFFF',
  },
  textArea: {
    paddingTop: 13,
    minHeight: 80,
    textAlignVertical: 'top',
  },
  eyeBtn: {
    padding: 12,
  },
  errorText: {
    color: '#EF4444',
    fontSize: 12,
    marginTop: 5,
  },
  registerBtnOuter: {
    marginTop: 6,
    borderRadius: 12,
    overflow: 'hidden',
  },
  registerBtn: {
    paddingVertical: 15,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
  },
  registerBtnInner: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  registerBtnText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  loginRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  loginText: {
    fontSize: 14,
    color: '#8A9BBB',
  },
  loginLink: {
    fontSize: 14,
    color: PURPLE,
    fontWeight: '700',
  },
  bottomTab: {
    flexDirection: 'row',
    backgroundColor: '#0D1526',
    borderTopWidth: 1,
    borderTopColor: BORDER_COLOR,
    paddingVertical: 10,
    paddingHorizontal: 40,
    justifyContent: 'space-around',
  },
  tabItemActive: {
    alignItems: 'center',
    gap: 4,
  },
  tabActiveGradient: {
    width: 48,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabLabelActive: {
    fontSize: 12,
    color: PURPLE,
    fontWeight: '600',
  },
  tabItem: {
    alignItems: 'center',
    gap: 4,
    paddingTop: 4,
  },
  tabLabel: {
    fontSize: 12,
    color: '#6B7A9A',
  },
});
