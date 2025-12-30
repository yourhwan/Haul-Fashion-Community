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
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { signUp, checkNicknameAvailability, checkEmailAvailability } from '../../services/authService';
import { colors, spacing, layout, typography } from '../../constants/theme';

export default function SignUpScreen() {
  const navigation = useNavigation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [nickname, setNickname] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({ email: '', password: '', passwordConfirm: '', nickname: '' });
  const [validating, setValidating] = useState({ email: false, password: false, passwordConfirm: false, nickname: false });
  const [validStatus, setValidStatus] = useState({ email: false, password: false, passwordConfirm: false, nickname: false });

  // 이메일 유효성 검사 (중복 검사 포함)
  const validateEmail = async (value) => {
    setValidating(prev => ({ ...prev, email: true }));
    setErrors(prev => ({ ...prev, email: '' }));
    setValidStatus(prev => ({ ...prev, email: false }));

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

    // 이메일 중복 검사
    const checkResult = await checkEmailAvailability(value);
    if (!checkResult.success || !checkResult.available) {
      setErrors(prev => ({ ...prev, email: checkResult.error || '이미 사용 중인 이메일입니다.' }));
      setValidating(prev => ({ ...prev, email: false }));
      return false;
    }

    setValidating(prev => ({ ...prev, email: false }));
    setValidStatus(prev => ({ ...prev, email: true }));
    return true;
  };

  // 비밀번호 유효성 검사
  const validatePassword = async (value) => {
    setValidating(prev => ({ ...prev, password: true }));
    setErrors(prev => ({ ...prev, password: '' }));
    setValidStatus(prev => ({ ...prev, password: false }));

    if (!value) {
      setErrors(prev => ({ ...prev, password: '비밀번호를 입력해주세요.' }));
      setValidating(prev => ({ ...prev, password: false }));
      return false;
    }

    if (value.length < 8) {
      setErrors(prev => ({ ...prev, password: '비밀번호는 최소 8자 이상이어야 합니다.' }));
      setValidating(prev => ({ ...prev, password: false }));
      return false;
    }

    setValidating(prev => ({ ...prev, password: false }));
    setValidStatus(prev => ({ ...prev, password: true }));
    return true;
  };

  // 비밀번호 확인 유효성 검사
  const validatePasswordConfirm = async (value, passwordValue = password) => {
    setValidating(prev => ({ ...prev, passwordConfirm: true }));
    setErrors(prev => ({ ...prev, passwordConfirm: '' }));
    setValidStatus(prev => ({ ...prev, passwordConfirm: false }));

    if (!value) {
      setErrors(prev => ({ ...prev, passwordConfirm: '비밀번호 확인을 입력해주세요.' }));
      setValidating(prev => ({ ...prev, passwordConfirm: false }));
      return false;
    }

    if (value !== passwordValue) {
      setErrors(prev => ({ ...prev, passwordConfirm: '비밀번호가 일치하지 않습니다.' }));
      setValidating(prev => ({ ...prev, passwordConfirm: false }));
      return false;
    }

    setValidating(prev => ({ ...prev, passwordConfirm: false }));
    setValidStatus(prev => ({ ...prev, passwordConfirm: true }));
    return true;
  };

  // 닉네임 유효성 검사 (중복 검사 포함)
  const validateNickname = async (value) => {
    setValidating(prev => ({ ...prev, nickname: true }));
    setErrors(prev => ({ ...prev, nickname: '' }));
    setValidStatus(prev => ({ ...prev, nickname: false }));

    if (!value) {
      setErrors(prev => ({ ...prev, nickname: '닉네임을 입력해주세요.' }));
      setValidating(prev => ({ ...prev, nickname: false }));
      return false;
    }

    if (value.length < 2 || value.length > 12) {
      setErrors(prev => ({ ...prev, nickname: '닉네임은 2~12자 사이여야 합니다.' }));
      setValidating(prev => ({ ...prev, nickname: false }));
      return false;
    }

    // 중복 검사
    const checkResult = await checkNicknameAvailability(value);
    if (!checkResult.success || !checkResult.available) {
      setErrors(prev => ({ ...prev, nickname: checkResult.error || '이미 사용 중인 닉네임입니다.' }));
      setValidating(prev => ({ ...prev, nickname: false }));
      return false;
    }

    setValidating(prev => ({ ...prev, nickname: false }));
    setValidStatus(prev => ({ ...prev, nickname: true }));
    return true;
  };

  useEffect(() => {
    if (email) {
      setValidStatus(prev => ({ ...prev, email: false }));
      const timer = setTimeout(() => validateEmail(email), 500);
      return () => clearTimeout(timer);
    } else {
      setValidStatus(prev => ({ ...prev, email: false }));
      setErrors(prev => ({ ...prev, email: '' }));
    }
  }, [email]);

  useEffect(() => {
    if (password) {
      setValidStatus(prev => ({ ...prev, password: false }));
      const timer = setTimeout(() => {
        validatePassword(password).then(() => {
          // 비밀번호가 변경되면 비밀번호 확인도 다시 검증
          if (passwordConfirm) {
            validatePasswordConfirm(passwordConfirm, password);
          }
        });
      }, 500);
      return () => clearTimeout(timer);
    } else {
      setValidStatus(prev => ({ ...prev, password: false }));
      setErrors(prev => ({ ...prev, password: '' }));
      // 비밀번호가 비어있으면 비밀번호 확인도 초기화
      if (passwordConfirm) {
        setValidStatus(prev => ({ ...prev, passwordConfirm: false }));
        setErrors(prev => ({ ...prev, passwordConfirm: '' }));
      }
    }
  }, [password]);

  useEffect(() => {
    if (passwordConfirm) {
      setValidStatus(prev => ({ ...prev, passwordConfirm: false }));
      const timer = setTimeout(() => validatePasswordConfirm(passwordConfirm), 500);
      return () => clearTimeout(timer);
    } else {
      setValidStatus(prev => ({ ...prev, passwordConfirm: false }));
      setErrors(prev => ({ ...prev, passwordConfirm: '' }));
    }
  }, [passwordConfirm]);

  useEffect(() => {
    if (nickname) {
      setValidStatus(prev => ({ ...prev, nickname: false }));
      const timer = setTimeout(() => validateNickname(nickname), 800);
      return () => clearTimeout(timer);
    } else {
      setValidStatus(prev => ({ ...prev, nickname: false }));
      setErrors(prev => ({ ...prev, nickname: '' }));
    }
  }, [nickname]);

  const handleSignUp = async () => {
    const emailValid = await validateEmail(email);
    const passwordValid = await validatePassword(password);
    const passwordConfirmValid = await validatePasswordConfirm(passwordConfirm);
    const nicknameValid = await validateNickname(nickname);

    if (!emailValid || !passwordValid || !passwordConfirmValid || !nicknameValid) {
      return;
    }

    setLoading(true);
    const result = await signUp(email, password, nickname);
    setLoading(false);

    if (result.success) {
      Alert.alert('성공', '회원가입이 완료되었습니다.', [
        { text: '확인', onPress: () => navigation.navigate('Login') },
      ]);
    } else {
      Alert.alert('회원가입 실패', result.error);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.content}>
          <View style={styles.header}>
            <Text style={styles.title}>회원가입</Text>
          </View>

          <View style={styles.form}>
            <View style={styles.inputContainer}>
              <TextInput
                style={[
                  styles.input, 
                  errors.email && styles.inputError,
                  validStatus.email && !errors.email && styles.inputSuccess
                ]}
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
              {!validating.email && validStatus.email && !errors.email && (
                <Text style={styles.successText}>✓ 사용 가능한 이메일입니다</Text>
              )}
              {errors.email ? (
                <Text style={styles.errorText}>{errors.email}</Text>
              ) : null}
            </View>

            <View style={styles.inputContainer}>
              <TextInput
                style={[
                  styles.input, 
                  errors.password && styles.inputError,
                  validStatus.password && !errors.password && styles.inputSuccess
                ]}
                placeholder="비밀번호 (최소 8자)"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                autoCapitalize="none"
              />
              {validating.password && (
                <ActivityIndicator size="small" color={colors.accent.primary} style={styles.validatingIndicator} />
              )}
              {!validating.password && validStatus.password && !errors.password && (
                <Text style={styles.successText}>✓ 사용 가능한 비밀번호입니다</Text>
              )}
              {errors.password ? (
                <Text style={styles.errorText}>{errors.password}</Text>
              ) : null}
            </View>

            <View style={styles.inputContainer}>
              <TextInput
                style={[
                  styles.input, 
                  errors.passwordConfirm && styles.inputError,
                  validStatus.passwordConfirm && !errors.passwordConfirm && styles.inputSuccess
                ]}
                placeholder="비밀번호 확인"
                value={passwordConfirm}
                onChangeText={setPasswordConfirm}
                secureTextEntry
                autoCapitalize="none"
              />
              {validating.passwordConfirm && (
                <ActivityIndicator size="small" color={colors.accent.primary} style={styles.validatingIndicator} />
              )}
              {!validating.passwordConfirm && validStatus.passwordConfirm && !errors.passwordConfirm && (
                <Text style={styles.successText}>✓ 비밀번호가 일치합니다</Text>
              )}
              {errors.passwordConfirm ? (
                <Text style={styles.errorText}>{errors.passwordConfirm}</Text>
              ) : null}
            </View>

            <View style={styles.inputContainer}>
              <TextInput
                style={[
                  styles.input, 
                  errors.nickname && styles.inputError,
                  validStatus.nickname && !errors.nickname && styles.inputSuccess
                ]}
                placeholder="닉네임 (2~12자)"
                value={nickname}
                onChangeText={setNickname}
                maxLength={12}
              />
              {validating.nickname && (
                <ActivityIndicator size="small" color={colors.accent.primary} style={styles.validatingIndicator} />
              )}
              {!validating.nickname && validStatus.nickname && !errors.nickname && (
                <Text style={styles.successText}>✓ 사용 가능한 닉네임입니다</Text>
              )}
              {errors.nickname ? (
                <Text style={styles.errorText}>{errors.nickname}</Text>
              ) : null}
            </View>

            <TouchableOpacity
              style={[styles.button, loading && styles.buttonDisabled]}
              onPress={handleSignUp}
              disabled={loading}
            >
              <Text style={styles.buttonText}>
                {loading ? '가입 중...' : '회원가입'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.linkButton}
              onPress={() => navigation.goBack()}
            >
              <Text style={styles.linkText}>이미 계정이 있으신가요? 로그인</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background.primary,
  },
  scrollContent: {
    flexGrow: 1,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: layout.containerPadding,
    paddingVertical: spacing.xl,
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
  inputSuccess: {
    borderColor: colors.success,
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
  successText: {
    fontSize: 12,
    color: colors.success,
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
