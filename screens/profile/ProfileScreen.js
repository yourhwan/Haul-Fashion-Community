import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  StyleSheet, 
  Alert, 
  TextInput,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { logout, updateNickname, getCurrentUser, getUserData, checkNicknameAvailability } from '../../services/authService';
import { getPostsByAuthor, getPostsByIds } from '../../services/postService';
import { getPostIdsWithMyComments } from '../../services/commentService';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { Image as ExpoImage } from 'expo-image';
import { colors, spacing, layout, typography } from '../../constants/theme';

export default function ProfileScreen({ navigation: drawerNavigation }) {
  const user = getCurrentUser();
  const navigation = useNavigation();
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editingNickname, setEditingNickname] = useState(false);
  const [newNickname, setNewNickname] = useState('');
  const [nicknameError, setNicknameError] = useState('');
  const [validatingNickname, setValidatingNickname] = useState(false);
  const [updatingNickname, setUpdatingNickname] = useState(false);
  const [myPosts, setMyPosts] = useState([]);
  const [postsWithMyComments, setPostsWithMyComments] = useState([]);
  const [loadingPosts, setLoadingPosts] = useState(true);

  useEffect(() => {
    loadUserData();
  }, []);

  // 화면이 포커스될 때마다 게시글 목록 새로고침
  useFocusEffect(
    React.useCallback(() => {
      loadMyPosts();
    }, [])
  );

  const loadUserData = async () => {
    if (!user) return;
    try {
      const result = await getUserData(user.uid);
      if (result.success) {
        setUserData(result.data);
        setNewNickname(result.data.nickname || user.displayName || '');
      }
    } catch (error) {
      console.error('Error loading user data:', error);
    } finally {
      setLoading(false);
    }
  };

  const validateNickname = async (value) => {
    setValidatingNickname(true);
    setNicknameError('');

    if (!value) {
      setNicknameError('닉네임을 입력해주세요.');
      setValidatingNickname(false);
      return false;
    }

    if (value.length < 2 || value.length > 12) {
      setNicknameError('닉네임은 2~12자 사이여야 합니다.');
      setValidatingNickname(false);
      return false;
    }

    // 현재 닉네임과 같으면 통과
    if (value === (userData?.nickname || user?.displayName)) {
      setValidatingNickname(false);
      return true;
    }

    // 중복 검사
    const checkResult = await checkNicknameAvailability(value);
    if (!checkResult.success || !checkResult.available) {
      setNicknameError(checkResult.error || '이미 사용 중인 닉네임입니다.');
      setValidatingNickname(false);
      return false;
    }

    setValidatingNickname(false);
    return true;
  };

  useEffect(() => {
    if (editingNickname && newNickname) {
      const timer = setTimeout(() => validateNickname(newNickname), 800);
      return () => clearTimeout(timer);
    }
  }, [newNickname, editingNickname]);

  const handleStartEditNickname = () => {
    setEditingNickname(true);
    setNewNickname(userData?.nickname || user?.displayName || '');
    setNicknameError('');
  };

  const handleCancelEditNickname = () => {
    setEditingNickname(false);
    setNewNickname(userData?.nickname || user?.displayName || '');
    setNicknameError('');
  };

  const handleSaveNickname = async () => {
    const isValid = await validateNickname(newNickname);
    if (!isValid) {
      return;
    }

    setUpdatingNickname(true);
    const result = await updateNickname(newNickname);
    setUpdatingNickname(false);

    if (result.success) {
      await loadUserData();
      setEditingNickname(false);
      Alert.alert('성공', '닉네임이 변경되었습니다.');
    } else {
      Alert.alert('오류', result.error || '닉네임 변경에 실패했습니다.');
    }
  };

  const handleLogout = async () => {
    Alert.alert('로그아웃', '정말 로그아웃하시겠습니까?', [
      { text: '취소', style: 'cancel' },
      {
        text: '로그아웃',
        style: 'destructive',
        onPress: async () => {
          const result = await logout();
          if (!result.success) {
            Alert.alert('오류', result.error);
          }
        },
      },
    ]);
  };

  const loadMyPosts = async () => {
    if (!user) return;
    
    setLoadingPosts(true);
    try {
      // 내가 작성한 글 목록
      const postsResult = await getPostsByAuthor(user.uid);
      if (postsResult.success) {
        setMyPosts(postsResult.posts);
      }

      // 내가 댓글을 작성한 글 목록
      const commentsResult = await getPostIdsWithMyComments(user.uid);
      if (commentsResult.success && commentsResult.postIds.length > 0) {
        const postsResult = await getPostsByIds(commentsResult.postIds);
        if (postsResult.success) {
          setPostsWithMyComments(postsResult.posts);
        }
      }
    } catch (error) {
      console.error('Error loading posts:', error);
    } finally {
      setLoadingPosts(false);
    }
  };

  const handlePostPress = (postId) => {
    navigation.navigate('PostDetail', { postId });
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.accent.primary} />
      </View>
    );
  }

  const displayNickname = userData?.nickname || user?.displayName || '사용자';

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => drawerNavigation?.openDrawer()}
          style={styles.menuButton}
        >
          <Text style={styles.menuIcon}>☰</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>프로필</Text>
        <View style={styles.menuButton} />
      </View>

      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.content}
      >
        <View style={styles.profileSection}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {displayNickname[0]?.toUpperCase() || 'U'}
            </Text>
          </View>
          
          {editingNickname ? (
            <View style={styles.nicknameEditContainer}>
              <View style={styles.nicknameInputContainer}>
                <TextInput
                  style={[styles.nicknameInput, nicknameError && styles.nicknameInputError]}
                  value={newNickname}
                  onChangeText={setNewNickname}
                  maxLength={12}
                  autoFocus
                />
                {validatingNickname && (
                  <ActivityIndicator 
                    size="small" 
                    color={colors.accent.primary} 
                    style={styles.validatingIndicator} 
                  />
                )}
              </View>
              {nicknameError ? (
                <Text style={styles.errorText}>{nicknameError}</Text>
              ) : null}
              <View style={styles.nicknameEditButtons}>
                <TouchableOpacity
                  style={[styles.editButton, styles.cancelButton]}
                  onPress={handleCancelEditNickname}
                >
                  <Text style={styles.cancelButtonText}>취소</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.editButton, styles.saveButton, updatingNickname && styles.buttonDisabled]}
                  onPress={handleSaveNickname}
                  disabled={updatingNickname || !!nicknameError}
                >
                  {updatingNickname ? (
                    <ActivityIndicator size="small" color={colors.background.card} />
                  ) : (
                    <Text style={styles.saveButtonText}>저장</Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <>
              <Text style={styles.nickname}>{displayNickname}</Text>
              <TouchableOpacity
                style={styles.editNicknameButton}
                onPress={handleStartEditNickname}
              >
                <Text style={styles.editNicknameButtonText}>닉네임 변경</Text>
              </TouchableOpacity>
            </>
          )}
          
          <Text style={styles.email}>{user?.email}</Text>
        </View>

        {/* 내가 작성한 글 목록 */}
        <View style={styles.postsSection}>
          <Text style={styles.sectionTitle}>내가 작성한 글</Text>
          {loadingPosts ? (
            <ActivityIndicator size="small" color={colors.accent.primary} style={styles.loadingIndicator} />
          ) : myPosts.length === 0 ? (
            <Text style={styles.emptyText}>작성한 글이 없습니다.</Text>
          ) : (
            <View style={styles.postsList}>
              {myPosts.map((post) => (
                <TouchableOpacity
                  key={post.id}
                  style={styles.postItem}
                  onPress={() => handlePostPress(post.id)}
                >
                  {post.imageUrls && post.imageUrls.length > 0 && (
                    <ExpoImage
                      source={{ uri: post.imageUrls[0] }}
                      style={styles.postThumbnail}
                      contentFit="cover"
                    />
                  )}
                  <View style={styles.postContent}>
                    <Text style={styles.postText} numberOfLines={2}>
                      {post.content}
                    </Text>
                    <Text style={styles.postDate}>
                      {new Date(post.createdAt).toLocaleDateString('ko-KR')}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        {/* 내가 댓글을 작성한 글 목록 */}
        <View style={styles.postsSection}>
          <Text style={styles.sectionTitle}>내가 댓글을 작성한 글</Text>
          {loadingPosts ? (
            <ActivityIndicator size="small" color={colors.accent.primary} style={styles.loadingIndicator} />
          ) : postsWithMyComments.length === 0 ? (
            <Text style={styles.emptyText}>댓글을 작성한 글이 없습니다.</Text>
          ) : (
            <View style={styles.postsList}>
              {postsWithMyComments.map((post) => (
                <TouchableOpacity
                  key={post.id}
                  style={styles.postItem}
                  onPress={() => handlePostPress(post.id)}
                >
                  {post.imageUrls && post.imageUrls.length > 0 && (
                    <ExpoImage
                      source={{ uri: post.imageUrls[0] }}
                      style={styles.postThumbnail}
                      contentFit="cover"
                    />
                  )}
                  <View style={styles.postContent}>
                    <Text style={styles.postText} numberOfLines={2}>
                      {post.content}
                    </Text>
                    <Text style={styles.postDate}>
                      {new Date(post.createdAt).toLocaleDateString('ko-KR')}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background.primary,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: layout.containerPadding,
    paddingVertical: spacing.md,
    backgroundColor: colors.background.card,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.light,
  },
  menuButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuIcon: {
    fontSize: 24,
    color: colors.accent.primary,
  },
  headerTitle: {
    ...typography.h2,
    color: colors.accent.primary,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollView: {
    flex: 1,
  },
  content: {
    paddingHorizontal: layout.containerPadding,
    paddingTop: spacing.xl,
    maxWidth: layout.maxWidth,
    alignSelf: 'center',
    width: '100%',
  },
  profileSection: {
    backgroundColor: colors.background.card,
    padding: spacing.xl,
    borderRadius: layout.borderRadius,
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: colors.gray.medium,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  avatarText: {
    color: colors.background.card,
    fontSize: 40,
    fontWeight: 'bold',
  },
  nickname: {
    ...typography.h2,
    color: colors.text.primary,
    marginBottom: spacing.sm,
  },
  nicknameEditContainer: {
    width: '100%',
    marginBottom: spacing.sm,
  },
  nicknameInputContainer: {
    position: 'relative',
    marginBottom: spacing.xs,
  },
  nicknameInput: {
    borderWidth: 1,
    borderColor: colors.border.main,
    borderRadius: layout.borderRadiusSmall,
    padding: spacing.md,
    fontSize: 20,
    fontWeight: '600',
    textAlign: 'center',
    backgroundColor: colors.background.primary,
    color: colors.text.primary,
  },
  nicknameInputError: {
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
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  nicknameEditButtons: {
    flexDirection: 'row',
    gap: spacing.sm,
    justifyContent: 'center',
  },
  editButton: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: layout.borderRadiusSmall,
  },
  cancelButton: {
    backgroundColor: colors.background.secondary,
    borderWidth: 1,
    borderColor: colors.border.main,
  },
  cancelButtonText: {
    ...typography.bodySmall,
    color: colors.text.secondary,
  },
  saveButton: {
    backgroundColor: colors.gray.medium,
  },
  saveButtonText: {
    ...typography.bodySmall,
    color: colors.background.card,
    fontWeight: '600',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  editNicknameButton: {
    marginBottom: spacing.sm,
  },
  editNicknameButtonText: {
    ...typography.bodySmall,
    color: colors.accent.primary,
    textDecorationLine: 'underline',
  },
  email: {
    ...typography.bodySmall,
    color: colors.text.secondary,
  },
  menuSection: {
    backgroundColor: colors.background.card,
    borderRadius: layout.borderRadius,
    overflow: 'hidden',
  },
  menuItem: {
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.light,
  },
  menuItemText: {
    ...typography.body,
    color: colors.text.primary,
  },
  postsSection: {
    backgroundColor: colors.background.card,
    borderRadius: layout.borderRadius,
    padding: layout.cardPadding,
    marginBottom: spacing.md,
  },
  sectionTitle: {
    ...typography.h3,
    marginBottom: spacing.md,
    color: colors.text.primary,
  },
  loadingIndicator: {
    padding: spacing.lg,
  },
  emptyText: {
    ...typography.bodySmall,
    color: colors.text.secondary,
    textAlign: 'center',
    padding: spacing.lg,
  },
  postsList: {
    gap: spacing.md,
  },
  postItem: {
    flexDirection: 'row',
    padding: spacing.sm,
    borderRadius: layout.borderRadiusSmall,
    backgroundColor: colors.background.primary,
    borderWidth: 1,
    borderColor: colors.border.light,
  },
  postThumbnail: {
    width: 60,
    height: 60,
    borderRadius: layout.borderRadiusSmall,
    marginRight: spacing.md,
  },
  postContent: {
    flex: 1,
    justifyContent: 'center',
  },
  postText: {
    ...typography.bodySmall,
    color: colors.text.primary,
    marginBottom: spacing.xs,
  },
  postDate: {
    ...typography.caption,
    color: colors.text.secondary,
  },
});
