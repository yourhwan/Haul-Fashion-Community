import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  fetchSignInMethodsForEmail,
} from 'firebase/auth';
import { doc, setDoc, getDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { auth, db } from '../firebase/config';

/**
 * 회원가입
 */
export const signUp = async (email, password, nickname, profileImageUrl = null) => {
  try {
    // Firebase Auth로 사용자 생성
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;

    // 프로필 업데이트 (닉네임)
    await updateProfile(user, {
      displayName: nickname,
    });

    // Firestore에 사용자 정보 저장
    await setDoc(doc(db, 'users', user.uid), {
      email,
      nickname,
      profileImageUrl,
      createdAt: new Date().toISOString(),
    });

    return { success: true, user };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

/**
 * 로그인
 */
export const signIn = async (email, password) => {
  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    return { success: true, user: userCredential.user };
  } catch (error) {
    // Firebase 에러 코드에 따른 한국어 메시지 변환
    let errorMessage = '로그인에 실패했습니다.';
    let errorField = 'general'; // 'email', 'password', 'general'
    
    switch (error.code) {
      case 'auth/user-not-found':
        errorMessage = '존재하지 않는 회원입니다.';
        errorField = 'email';
        break;
      case 'auth/wrong-password':
        errorMessage = '올바르지 않은 이메일 또는 비밀번호입니다.';
        errorField = 'password';
        break;
      case 'auth/invalid-credential':
        // 최신 Firebase에서는 invalid-credential로 통합됨
        // 이메일 존재 여부를 확인하기 어려우므로 비밀번호 필드에 표시
        errorMessage = '올바르지 않은 이메일 또는 비밀번호입니다.';
        errorField = 'password';
        break;
      case 'auth/invalid-email':
        errorMessage = '올바르지 않은 이메일 형식입니다.';
        errorField = 'email';
        break;
      case 'auth/user-disabled':
        errorMessage = '비활성화된 계정입니다. 관리자에게 문의하세요.';
        errorField = 'general';
        break;
      case 'auth/too-many-requests':
        errorMessage = '너무 많은 로그인 시도가 있었습니다. 잠시 후 다시 시도해주세요.';
        errorField = 'general';
        break;
      case 'auth/network-request-failed':
        errorMessage = '네트워크 연결을 확인해주세요.';
        errorField = 'general';
        break;
      default:
        // 기타 에러는 원본 메시지 사용 (개발 중 디버깅용)
        errorMessage = error.message || '로그인에 실패했습니다.';
        errorField = 'general';
    }
    
    return { success: false, error: errorMessage, errorField };
  }
};

/**
 * 로그아웃
 */
export const logout = async () => {
  try {
    console.log('🚪 로그아웃 시작');
    const currentUser = auth.currentUser;
    if (currentUser) {
      console.log('🚪 현재 사용자:', currentUser.uid);
    } else {
      console.log('⚠️ 로그인된 사용자가 없습니다.');
    }
    
    await signOut(auth);
    console.log('✅ 로그아웃 성공');
    
    // 로그아웃 후 사용자 상태 확인
    const userAfterLogout = auth.currentUser;
    console.log('🚪 로그아웃 후 사용자 상태:', userAfterLogout ? '여전히 로그인됨' : '로그아웃됨');
    
    return { success: true };
  } catch (error) {
    console.error('❌ 로그아웃 실패:', error);
    return { success: false, error: error.message || '로그아웃에 실패했습니다.' };
  }
};

/**
 * 현재 사용자 정보 가져오기
 */
export const getCurrentUser = () => {
  return auth.currentUser;
};

/**
 * Firestore에서 사용자 정보 가져오기
 */
export const getUserData = async (uid) => {
  try {
    const userDoc = await getDoc(doc(db, 'users', uid));
    if (userDoc.exists()) {
      return { success: true, data: userDoc.data() };
    }
    return { success: false, error: 'User not found' };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

/**
 * 이메일 중복 검사
 */
export const checkEmailAvailability = async (email) => {
  try {
    if (!email || email.trim().length === 0) {
      return { success: false, available: false, error: '이메일을 입력해주세요.' };
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return { success: false, available: false, error: '올바른 이메일 형식이 아닙니다.' };
    }

    const trimmedEmail = email.trim();

    // 1. Firebase Auth에서 이메일 사용 가능 여부 확인
    let authAvailable = true;
    try {
      const signInMethods = await fetchSignInMethodsForEmail(auth, trimmedEmail);
      authAvailable = signInMethods.length === 0;
    } catch (authError) {
      console.error('Firebase Auth 이메일 확인 오류:', authError);
      // authError가 발생해도 Firestore에서 확인하므로 계속 진행
    }

    // 2. Firestore users 컬렉션에서 이메일 중복 확인
    let firestoreAvailable = true;
    try {
      const q = query(
        collection(db, 'users'),
        where('email', '==', trimmedEmail)
      );
      const querySnapshot = await getDocs(q);
      firestoreAvailable = querySnapshot.empty;
    } catch (firestoreError) {
      console.error('Firestore 이메일 확인 오류:', firestoreError);
      // Firestore 오류가 발생하면 Auth 결과만 사용
    }

    // 둘 중 하나라도 사용 중이면 사용 불가능
    const isAvailable = authAvailable && firestoreAvailable;
    
    return { 
      success: true, 
      available: isAvailable,
      error: isAvailable ? null : '이미 사용 중인 이메일입니다.'
    };
  } catch (error) {
    console.error('이메일 중복 검사 오류:', error);
    
    // 네트워크 오류
    if (error.code === 'auth/network-request-failed' || error.code === 'unavailable') {
      return { success: false, available: false, error: '네트워크 연결을 확인해주세요.' };
    }
    
    // 잘못된 이메일 형식
    if (error.code === 'auth/invalid-email') {
      return { success: false, available: false, error: '올바른 이메일 형식이 아닙니다.' };
    }
    
    // 기타 오류는 사용 불가능한 것으로 처리 (안전한 처리)
    return { success: false, available: false, error: '이메일 확인 중 오류가 발생했습니다. 다시 시도해주세요.' };
  }
};

/**
 * 닉네임 중복 검사
 */
export const checkNicknameAvailability = async (nickname) => {
  try {
    if (!nickname || nickname.trim().length < 2) {
      return { success: false, available: false, error: '닉네임은 2자 이상이어야 합니다.' };
    }

    const q = query(
      collection(db, 'users'),
      where('nickname', '==', nickname.trim())
    );
    const querySnapshot = await getDocs(q);
    
    return { 
      success: true, 
      available: querySnapshot.empty,
      error: querySnapshot.empty ? null : '이미 사용 중인 닉네임입니다.'
    };
  } catch (error) {
    return { success: false, available: false, error: error.message };
  }
};

/**
 * 닉네임 변경
 */
export const updateNickname = async (newNickname) => {
  try {
    const user = getCurrentUser();
    if (!user) {
      return { success: false, error: 'User not authenticated' };
    }

    // 중복 검사
    const checkResult = await checkNicknameAvailability(newNickname);
    if (!checkResult.success || !checkResult.available) {
      return { 
        success: false, 
        error: checkResult.error || '닉네임을 사용할 수 없습니다.' 
      };
    }

    const trimmedNickname = newNickname.trim();

    // Firebase Auth 프로필 업데이트
    await updateProfile(user, {
      displayName: trimmedNickname,
    });

    // Firestore 업데이트
    await setDoc(
      doc(db, 'users', user.uid),
      { nickname: trimmedNickname },
      { merge: true }
    );

    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

