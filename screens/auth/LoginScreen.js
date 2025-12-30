import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { signIn } from '../../services/authService';
import { colors, spacing, layout, typography } from '../../constants/theme';

export default function LoginScreen() {
  const navigation = useNavigation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({ email: '', password: '' });
  const [validating, setValidating] = useState({ email: false, password: false });

  // 이메일 유효성 검사
  const validateEmail = async (value) => {
    setValidating(prev => ({ ...prev, email: true }));
    setErrors(prev => ({ ...prev, email: '' }));

    if (!value) {
      setErrors(prev => ({ ...prev, email: '이메일을 입력해주세요.' }));
      setValidating(prev => ({ ...prev, email: false }));
      return false;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(value)) {
      setErrors(prev => ({ ...prev, email: '올바른 이메일 형식이 아닙니다.' }));
      setValidating(prev => ({ ...prev, email: false }));
      return false;
    }

    setValidating(prev => ({ ...prev, email: false }));
    return true;
  };

  // 비밀번호 유효성 검사
  const validatePassword = async (value) => {
    setValidating(prev => ({ ...prev, password: true }));
    setErrors(prev => ({ ...prev, password: '' }));

    if (!value) {
      setErrors(prev => ({ ...prev, password: '비밀번호를 입력해주세요.' }));
      setValidating(prev => ({ ...prev, password: false }));
      return false;
    }

    if (value.length < 6) {
      setErrors(prev => ({ ...prev, password: '비밀번호는 최소 6자 이상이어야 합니다.' }));
      setValidating(prev => ({ ...prev, password: false }));
      return false;
    }

    setValidating(prev => ({ ...prev, password: false }));
    return true;
  };

  useEffect(() => {
    if (email) {
      const timer = setTimeout(() => validateEmail(email), 500);
      return () => clearTimeout(timer);
    }
  }, [email]);

  useEffect(() => {
    if (password) {
      const timer = setTimeout(() => validatePassword(password), 500);
      return () => clearTimeout(timer);
    }
  }, [password]);

  const handleLogin = async () => {
    const emailValid = await validateEmail(email);
    const passwordValid = await validatePassword(password);

    if (!emailValid || !passwordValid) {
      return;
    }

    setLoading(true);
    const result = await signIn(email, password);
    setLoading(false);

    if (!result.success) {
      const errorMessage = result.error || '로그인에 실패했습니다.';
      const errorField = result.errorField || 'general';
      
      // 에러 필드에 따라 적절한 위치에 메시지 표시
      if (errorField === 'email') {
        setErrors(prev => ({ ...prev, email: errorMessage, password: '' }));
      } else if (errorField === 'password') {
        setErrors(prev => ({ ...prev, password: errorMessage, email: '' }));
      } else {
        // 일반 에러는 Alert로 표시
        const isWeb = Platform.OS === 'web';
        if (isWeb) {
          window.alert('로그인 실패: ' + errorMessage);
        } else {
          Alert.alert('로그인 실패', errorMessage);
        }
        // 입력 필드 에러 초기화
        setErrors({ email: '', password: '' });
      }
    } else {
      // 성공 시 에러 초기화
      setErrors({ email: '', password: '' });
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={styles.title}>Haul</Text>
          <Text style={styles.subtitle}>패션 하울 커뮤니티</Text>
        </View>

        <View style={styles.form}>
          <View style={styles.inputContainer}>
            <TextInput
              style={[styles.input, errors.email && styles.inputError]}
              placeholder="이메일"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
            />
            {validating.email && (
              <ActivityIndicator size="small" color={colors.accent.primary} style={styles.validatingIndicator} />
            )}
            {errors.email ? (
              <Text style={styles.errorText}>{errors.email}</Text>
            ) : null}
          </View>

          <View style={styles.inputContainer}>
            <TextInput
              style={[styles.input, errors.password && styles.inputError]}
              placeholder="비밀번호"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoCapitalize="none"
            />
            {validating.password && (
              <ActivityIndicator size="small" color={colors.accent.primary} style={styles.validatingIndicator} />
            )}
            {errors.password ? (
              <Text style={styles.errorText}>{errors.password}</Text>
            ) : null}
          </View>

          <TouchableOpacity
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={handleLogin}
            disabled={loading}
          >
            <Text style={styles.buttonText}>
              {loading ? '로그인 중...' : '로그인'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.linkButton}
            onPress={() => navigation.navigate('SignUp')}
          >
            <Text style={styles.linkText}>
              계정이 없으신가요? 회원가입
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background.primary,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: layout.containerPadding,
    maxWidth: layout.maxWidth,
    alignSelf: 'center',
    width: '100%',
  },
  header: {
    marginBottom: spacing.xxl,
    alignItems: 'center',
  },
  title: {
    ...typography.h1,
    color: colors.accent.primary, // 화이트 액센트
    marginBottom: spacing.sm,
  },
  subtitle: {
    ...typography.bodySmall,
    color: colors.text.secondary,
  },
  form: {
    width: '100%',
  },
  inputContainer: {
    marginBottom: spacing.md,
    position: 'relative',
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border.main,
    borderRadius: layout.borderRadiusSmall,
    padding: spacing.md,
    fontSize: 16,
    backgroundColor: colors.background.card,
    color: colors.text.primary,
  },
  inputError: {
    borderColor: colors.error,
  },
  validatingIndicator: {
    position: 'absolute',
    right: spacing.md,
    top: spacing.md + 2,
  },
  errorText: {
    fontSize: 12,
    color: colors.error,
    marginTop: spacing.xs,
    paddingHorizontal: spacing.xs,
  },
  button: {
    backgroundColor: colors.button.primary, // 브라운톤으로 변경
    borderRadius: layout.borderRadiusSmall,
    padding: spacing.md,
    alignItems: 'center',
    marginTop: spacing.md,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: colors.text.primary, // 화이트톤으로 변경
    fontSize: 16,
    fontWeight: '600',
  },
  linkButton: {
    marginTop: spacing.md,
    alignItems: 'center',
  },
  linkText: {
    ...typography.bodySmall,
    color: colors.text.secondary,
  },
});
