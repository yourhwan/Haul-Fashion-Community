import React, { useState, useEffect, useCallback, useRef, memo } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Image,
  RefreshControl,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { getPosts } from '../../services/postService';
import { Image as ExpoImage } from 'expo-image';
import * as ImageManipulator from 'expo-image-manipulator';
import { colors, spacing, layout, typography } from '../../constants/theme';

export default function HomeScreen({ navigation: drawerNavigation }) {
  const navigation = useNavigation();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [lastDoc, setLastDoc] = useState(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const lastFocusTimeRef = useRef(0); // 마지막 포커스 시간 추적

  const loadPosts = useCallback(async (isRefresh = false) => {
    // 이미 로딩 중이면 중복 요청 방지
    if (isRefresh && refreshing) return;
    if (!isRefresh && loadingMore) return;

    try {
      if (isRefresh) {
        setRefreshing(true);
        setLastDoc(null);
        setHasMore(true);
      } else {
        setLoadingMore(true);
      }

      const result = await getPosts(isRefresh ? null : lastDoc, 10);

      if (result.success) {
        if (isRefresh) {
          // 새로고침 시 중복 제거를 위해 Map 사용
          const uniquePosts = new Map();
          result.posts.forEach(post => {
            if (post.id && !post.isDeleted) {
              uniquePosts.set(post.id, post);
            }
          });
          setPosts(Array.from(uniquePosts.values()));
        } else {
          // 추가 로드 시에도 중복 제거
          setPosts((prev) => {
            const existingIds = new Set(prev.map(p => p.id));
            const newPosts = result.posts.filter(post => 
              post.id && !post.isDeleted && !existingIds.has(post.id)
            );
            return [...prev, ...newPosts];
          });
        }
        setLastDoc(result.lastDoc);
        setHasMore(result.hasMore);
      }
    } catch (error) {
      console.error('Error loading posts:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
      setLoadingMore(false);
    }
  }, [lastDoc, refreshing, loadingMore]);

  useEffect(() => {
    loadPosts(true);
  }, []);

  // 화면에 포커스될 때마다 새로고침 (글 작성 후 돌아올 때)
  useFocusEffect(
    useCallback(() => {
      const now = Date.now();
      // 첫 로딩이 아니고, 현재 새로고침 중이 아니며, 최근 2초 이내에 새로고침하지 않았을 때만 새로고침
      if (!loading && !refreshing && (now - lastFocusTimeRef.current > 2000)) {
        lastFocusTimeRef.current = now;
        loadPosts(true);
      }
    }, [loading, refreshing, loadPosts])
  );

  const handleLoadMore = () => {
    if (!loadingMore && hasMore) {
      loadPosts(false);
    }
  };

  const handleRefresh = () => {
    loadPosts(true);
  };

  const formatDate = (date) => {
    if (!date) return '';
    const now = new Date();
    const diff = now - date;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return '방금 전';
    if (minutes < 60) return `${minutes}분 전`;
    if (hours < 24) return `${hours}시간 전`;
    if (days < 7) return `${days}일 전`;
    return date.toLocaleDateString('ko-KR');
  };

  // 게시글 카드 컴포넌트 (이미지 비율에 따라 contentFit 결정)
  const PostCard = memo(({ item, onPress, formatDate }) => {
    const [imageFit, setImageFit] = useState('cover'); // 기본값은 cover
    const imageFitRef = useRef('cover'); // 이미지 크기 확인 중복 방지

    // imageUrls가 배열이고 유효한 URL이 있는지 확인
    const imageUrls = Array.isArray(item.imageUrls) 
      ? item.imageUrls.filter(url => url && typeof url === 'string' && url.length > 0)
      : [];
    const thumbnail = imageUrls.length > 0 ? imageUrls[0] : null;

    // 이미지 로드 후 비율 확인 (한 번만 실행)
    useEffect(() => {
      if (thumbnail && imageFitRef.current === 'cover') {
        // 이미지 크기 확인 (웹에서는 ExpoImage의 onLoad 이벤트 사용)
        if (Platform.OS === 'web') {
          // 웹에서는 기본값 사용, onLoad에서 처리
          return;
        }
        
        Image.getSize(
          thumbnail,
          (width, height) => {
            if (width && height) {
              const aspectRatio = width / height;
              
              // 16:9 비율에 가까운지 확인 (1.5 ~ 2.0 범위)
              const isCloseTo16_9 = aspectRatio >= 1.5 && aspectRatio <= 2.0;
              
              // 16:9에 가까우면 cover, 그렇지 않으면 contain
              const fit = isCloseTo16_9 ? 'cover' : 'contain';
              setImageFit(fit);
              imageFitRef.current = fit;
            }
          },
          (error) => {
            // 에러 발생 시 contain으로 폴백
            setImageFit('contain');
            imageFitRef.current = 'contain';
          }
        );
      }
    }, [thumbnail]);

    if (item.isDeleted) return null;

    return (
      <TouchableOpacity
        style={styles.postCard}
        onPress={onPress}
      >
        {thumbnail && (
          <View style={styles.postImageContainer}>
            <ExpoImage
              source={{ uri: thumbnail }}
              style={styles.thumbnail}
              contentFit={imageFit}
              transition={200}
              cachePolicy="memory-disk"
              onLoad={(event) => {
                // 웹에서 이미지 비율 확인
                if (Platform.OS === 'web' && imageFitRef.current === 'cover') {
                  const { width, height } = event.source || {};
                  if (width && height) {
                    const aspectRatio = width / height;
                    const isCloseTo16_9 = aspectRatio >= 1.5 && aspectRatio <= 2.0;
                    const fit = isCloseTo16_9 ? 'cover' : 'contain';
                    setImageFit(fit);
                    imageFitRef.current = fit;
                  }
                }
              }}
              onError={(error) => {
                console.error('썸네일 이미지 로드 실패:', thumbnail, error);
                // 에러 발생 시 contain으로 폴백
                setImageFit('contain');
                imageFitRef.current = 'contain';
              }}
            />
            {imageUrls.length > 1 && (
              <View style={styles.imageCountBadge}>
                <View style={styles.imageCountBadgeContent}>
                  <Text style={styles.imageCountIcon}>📷</Text>
                  <Text style={styles.imageCountText}>{imageUrls.length}</Text>
                </View>
              </View>
            )}
          </View>
        )}
        <View style={styles.postContent}>
          {item.title && (
            <Text style={styles.postTitle} numberOfLines={1}>
              {item.title}
            </Text>
          )}
          <Text style={styles.postText} numberOfLines={2}>
            {item.content}
          </Text>
          <View style={styles.postMeta}>
            <Text style={styles.author}>{item.authorNickname || '익명'}</Text>
            <Text style={styles.date}>{formatDate(item.createdAt)}</Text>
            {item.commentCount > 0 && (
              <Text style={styles.commentCount}>
                댓글 {item.commentCount}
              </Text>
            )}
          </View>
        </View>
      </TouchableOpacity>
    );
  }, (prevProps, nextProps) => {
    // props 비교하여 불필요한 리렌더링 방지
    return prevProps.item.id === nextProps.item.id &&
           prevProps.item.title === nextProps.item.title &&
           prevProps.item.content === nextProps.item.content &&
           prevProps.item.commentCount === nextProps.item.commentCount &&
           JSON.stringify(prevProps.item.imageUrls) === JSON.stringify(nextProps.item.imageUrls);
  });

  const renderPost = ({ item }) => {
    // 중복 또는 삭제된 게시글 필터링
    if (!item || !item.id || item.isDeleted) {
      return null;
    }
    
    return (
      <PostCard
        item={item}
        onPress={() => navigation.navigate('PostDetail', { postId: item.id })}
        formatDate={formatDate}
      />
    );
  };

  const renderFooter = () => {
    if (!loadingMore) return null;
    return (
      <View style={styles.footer}>
        <ActivityIndicator size="small" color={colors.accent.primary} />
      </View>
    );
  };

  const renderEmpty = () => {
    if (loading) return null;
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>첫 하울을 공유해보세요!</Text>
      </View>
    );
  };

  if (loading && posts.length === 0) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.accent.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => drawerNavigation?.openDrawer()}
          style={styles.menuButton}
        >
          <Text style={styles.menuIcon}>☰</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Haul</Text>
        <View style={styles.menuButton} />
      </View>
      <FlatList
        data={posts}
        renderItem={renderPost}
        keyExtractor={(item) => item.id}
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.5}
        refreshControl={
          <RefreshControl 
            refreshing={refreshing} 
            onRefresh={handleRefresh}
            tintColor={colors.accent.primary}
          />
        }
        ListFooterComponent={renderFooter}
        ListEmptyComponent={renderEmpty}
        contentContainerStyle={[
          styles.listContent,
          posts.length === 0 && styles.emptyList
        ]}
      />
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
    color: colors.accent.primary, // 화이트 액센트
  },
  headerTitle: {
    ...typography.h2,
    color: colors.accent.primary, // 화이트 액센트
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    paddingHorizontal: layout.containerPadding,
    paddingTop: spacing.md,
    maxWidth: layout.maxWidth,
    alignSelf: 'center',
    width: '100%',
  },
  postCard: {
    backgroundColor: colors.background.card,
    marginBottom: spacing.md,
    borderRadius: layout.borderRadius,
    overflow: 'hidden',
    ...(Platform.OS === 'web' ? {
      boxShadow: '0px 2px 8px rgba(0, 0, 0, 0.3)',
    } : {
      shadowColor: colors.black.pure,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 4,
      elevation: 3,
    }),
  },
  postImageContainer: {
    width: '100%',
    aspectRatio: 16 / 9, // 16:9 비율로 통일
    position: 'relative',
    backgroundColor: colors.background.card,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  thumbnail: {
    width: '100%',
    height: '100%',
    backgroundColor: colors.background.card,
  },
  imageCountBadge: {
    position: 'absolute',
    top: spacing.md,
    right: spacing.md,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    borderRadius: 20,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    ...(Platform.OS === 'web' ? {
      boxShadow: '0px 2px 8px rgba(0, 0, 0, 0.5)',
    } : {
      shadowColor: colors.black.pure,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.3,
      shadowRadius: 4,
      elevation: 5,
    }),
  },
  imageCountBadgeContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs / 2,
  },
  imageCountIcon: {
    fontSize: 14,
    color: colors.text.primary, // 화이트톤으로 변경
  },
  imageCountText: {
    color: colors.text.primary, // 화이트톤으로 변경
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  postContent: {
    padding: layout.cardPadding,
  },
  postTitle: {
    ...typography.h3,
    marginBottom: spacing.sm,
    color: colors.text.primary,
    fontWeight: 'bold',
  },
  postText: {
    ...typography.body,
    marginBottom: spacing.md,
    color: colors.text.primary,
  },
  postMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  author: {
    ...typography.bodySmall,
    fontWeight: '600',
    color: colors.accent.primary, // 화이트 액센트
  },
  date: {
    ...typography.caption,
    color: colors.text.light,
  },
  commentCount: {
    ...typography.caption,
    color: colors.text.secondary,
    marginLeft: 'auto',
  },
  footer: {
    padding: spacing.lg,
    alignItems: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xxl,
  },
  emptyText: {
    ...typography.body,
    color: colors.text.secondary,
    textAlign: 'center',
  },
  emptyList: {
    flexGrow: 1,
  },
});
