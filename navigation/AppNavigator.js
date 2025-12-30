import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createDrawerNavigator } from '@react-navigation/drawer';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../firebase/config';
import { logout } from '../services/authService';
import { colors, spacing, typography } from '../constants/theme';

// 화면 컴포넌트
import LoginScreen from '../screens/auth/LoginScreen';
import SignUpScreen from '../screens/auth/SignUpScreen';
import HomeScreen from '../screens/home/HomeScreen';
import PostDetailScreen from '../screens/post/PostDetailScreen';
import CreatePostScreen from '../screens/post/CreatePostScreen';
import ProfileScreen from '../screens/profile/ProfileScreen';

const Stack = createNativeStackNavigator();
const Drawer = createDrawerNavigator();

// 커스텀 Drawer Content 컴포넌트
function CustomDrawerContent(props) {
  const { navigation } = props;
  
  const handleLogout = async () => {
    console.log('🚪 handleLogout 함수 호출됨');
    
    // 웹 환경에서는 window.confirm 사용, 모바일에서는 Alert 사용
    const isWeb = typeof window !== 'undefined';
    let shouldLogout = false;
    
    if (isWeb) {
      shouldLogout = window.confirm('정말 로그아웃하시겠습니까?');
      console.log('🚪 window.confirm 결과:', shouldLogout);
    } else {
      // 모바일에서는 Alert 사용
      Alert.alert('로그아웃', '정말 로그아웃하시겠습니까?', [
        { text: '취소', style: 'cancel', onPress: () => console.log('🚪 로그아웃 취소') },
        {
          text: '로그아웃',
          style: 'destructive',
          onPress: () => {
            shouldLogout = true;
            performLogout();
          },
        },
      ]);
      return; // Alert는 비동기이므로 여기서 return
    }
    
    if (!shouldLogout) {
      console.log('🚪 로그아웃 취소됨');
      return;
    }
    
    performLogout();
    
    async function performLogout() {
      try {
        console.log('🚪 로그아웃 실행 시작');
        navigation.closeDrawer();
        
        const result = await logout();
        console.log('🚪 로그아웃 결과:', result);
        
        if (!result.success) {
          const errorMsg = result.error || '로그아웃에 실패했습니다.';
          console.error('❌ 로그아웃 실패:', errorMsg);
          if (isWeb) {
            window.alert('오류: ' + errorMsg);
          } else {
            Alert.alert('오류', errorMsg);
          }
          return;
        }
        
        console.log('✅ 로그아웃 성공 - onAuthStateChanged가 자동으로 처리합니다');
        
        // 로그아웃 성공 확인
        setTimeout(() => {
          const currentUser = auth.currentUser;
          console.log('🚪 로그아웃 후 사용자 확인:', currentUser ? '여전히 로그인됨' : '로그아웃됨');
          if (currentUser) {
            console.warn('⚠️ 로그아웃 후에도 사용자가 남아있음');
            if (isWeb) {
              window.alert('로그아웃이 완료되지 않았습니다. 다시 시도해주세요.');
            } else {
              Alert.alert('알림', '로그아웃이 완료되지 않았습니다. 다시 시도해주세요.');
            }
          } else {
            console.log('✅ 로그아웃 완료 확인');
          }
        }, 1000);
      } catch (error) {
        console.error('❌ 로그아웃 중 예외 발생:', error);
        const errorMsg = `로그아웃 중 오류가 발생했습니다: ${error.message || error}`;
        if (isWeb) {
          window.alert('오류: ' + errorMsg);
        } else {
          Alert.alert('오류', errorMsg);
        }
      }
    }
  };
  
  return (
    <View style={drawerStyles.container}>
      <View style={drawerStyles.header}>
        <Text style={drawerStyles.headerTitle}>Haul</Text>
        <Text style={drawerStyles.headerSubtitle}>패션 하울 커뮤니티</Text>
      </View>
      <View style={drawerStyles.menu}>
        <TouchableOpacity
          style={drawerStyles.menuItem}
          onPress={() => {
            navigation.navigate('HomeTab');
            navigation.closeDrawer();
          }}
        >
          <Text style={drawerStyles.menuItemText}>홈</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={drawerStyles.menuItem}
          onPress={() => {
            navigation.navigate('CreatePostTab');
            navigation.closeDrawer();
          }}
        >
          <Text style={drawerStyles.menuItemText}>글쓰기</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={drawerStyles.menuItem}
          onPress={() => {
            navigation.navigate('ProfileTab');
            navigation.closeDrawer();
          }}
        >
          <Text style={drawerStyles.menuItemText}>프로필</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[drawerStyles.menuItem, drawerStyles.logoutItem]}
          onPress={() => {
            console.log('🚪 로그아웃 버튼 onPress 이벤트 발생');
            handleLogout();
          }}
          activeOpacity={0.7}
        >
          <Text style={[drawerStyles.menuItemText, drawerStyles.logoutText]}>로그아웃</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// 인증이 필요한 메인 Drawer 네비게이터
function MainDrawer() {
  return (
    <Drawer.Navigator
      drawerContent={(props) => <CustomDrawerContent {...props} />}
      screenOptions={{
        headerShown: false,
        drawerStyle: {
          backgroundColor: colors.background.primary,
          width: 280,
        },
        drawerActiveTintColor: colors.accent.primary,
        drawerInactiveTintColor: colors.text.secondary,
      }}
    >
      <Drawer.Screen
        name="HomeTab"
        options={{
          title: '홈',
        }}
      >
        {(props) => <HomeScreen {...props} />}
      </Drawer.Screen>
      <Drawer.Screen
        name="CreatePostTab"
        options={{
          title: '글쓰기',
        }}
      >
        {(props) => <CreatePostScreen {...props} />}
      </Drawer.Screen>
      <Drawer.Screen
        name="ProfileTab"
        options={{
          title: '프로필',
        }}
      >
        {(props) => <ProfileScreen {...props} />}
      </Drawer.Screen>
    </Drawer.Navigator>
  );
}

// 메인 스택 네비게이터
function MainStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen
        name="MainDrawer"
        component={MainDrawer}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="PostDetail"
        component={PostDetailScreen}
        options={{ 
          title: '게시글 상세',
          headerStyle: {
            backgroundColor: colors.background.primary,
          },
          headerTintColor: colors.text.primary,
        }}
      />
    </Stack.Navigator>
  );
}

// 인증 스택 네비게이터
function AuthStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="SignUp" component={SignUpScreen} />
    </Stack.Navigator>
  );
}

// 루트 네비게이터
export default function AppNavigator() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [navigationState, setNavigationState] = useState(null);

  // 웹 환경에서 네비게이션 상태 저장/복원
  useEffect(() => {
    if (typeof window !== 'undefined') {
      // 저장된 네비게이션 상태 복원
      const savedState = sessionStorage.getItem('navigationState');
      if (savedState) {
        try {
          setNavigationState(JSON.parse(savedState));
        } catch (e) {
          console.error('네비게이션 상태 복원 실패:', e);
        }
      }
    }
  }, []);

  useEffect(() => {
    console.log('🔐 AppNavigator: onAuthStateChanged 리스너 등록');
    
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      console.log('🔐 인증 상태 변경:', user ? `로그인됨 (${user.uid})` : '로그아웃됨');
      setUser(user);
      setLoading(false);
    });

    return () => {
      console.log('🔐 AppNavigator: onAuthStateChanged 리스너 해제');
      unsubscribe();
    };
  }, []);

  // 네비게이션 상태 변경 시 저장 (웹 환경)
  const handleStateChange = (state) => {
    if (typeof window !== 'undefined' && state) {
      try {
        sessionStorage.setItem('navigationState', JSON.stringify(state));
      } catch (e) {
        console.error('네비게이션 상태 저장 실패:', e);
      }
    }
  };

  if (loading) {
    return null; // 스플래시 화면은 나중에 추가 가능
  }

  return (
    <NavigationContainer
      initialState={navigationState}
      onStateChange={handleStateChange}
      onReady={() => {
        // 네비게이션 준비 완료 시 로그
        console.log('✅ NavigationContainer 준비 완료');
      }}
    >
      {user ? <MainStack /> : <AuthStack />}
    </NavigationContainer>
  );
}

// Drawer 스타일
const drawerStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background.primary,
  },
  header: {
    padding: spacing.lg,
    paddingTop: spacing.xxl,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.light,
    backgroundColor: colors.background.card,
  },
  headerTitle: {
    ...typography.h1,
    color: colors.accent.primary,
    marginBottom: spacing.xs,
  },
  headerSubtitle: {
    ...typography.bodySmall,
    color: colors.text.secondary,
  },
  menu: {
    paddingTop: spacing.md,
  },
  menuItem: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.light,
  },
  menuItemText: {
    ...typography.body,
    color: colors.text.primary,
  },
  logoutItem: {
    marginTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border.light,
    paddingTop: spacing.md,
  },
  logoutText: {
    color: colors.text.error,
    fontWeight: '600',
  },
});

