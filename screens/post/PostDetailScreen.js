import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Alert,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { Image as ExpoImage } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { getPost, updatePost, deletePost } from '../../services/postService';
import { getComments, createComment, deleteComment } from '../../services/commentService';
import { getCurrentUser, getUserData } from '../../services/authService';
import CommentList from '../../components/CommentList';
import { colors, spacing, layout, typography } from '../../constants/theme';

export default function PostDetailScreen() {
  const route = useRoute();
  const navigation = useNavigation();
  const { postId } = route.params;
  const windowWidth = useWindowDimensions().width;
  const imageWidth = Math.min(windowWidth - (layout.containerPadding * 2), layout.maxWidth);
  const imageScrollViewRef = useRef(null);

  const [post, setPost] = useState(null);
  const [comments, setComments] = useState([]);
  const [activeCommentCount, setActiveCommentCount] = useState(null);
  const [loading, setLoading] = useState(true);
  const [commentText, setCommentText] = useState('');
  const [replyingTo, setReplyingTo] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);
  const [editImageUrls, setEditImageUrls] = useState([]);
  const [newImageUris, setNewImageUris] = useState([]);

  const user = getCurrentUser();

  // 이미지 넘기기 함수
  const scrollToImage = (index) => {
    if (imageScrollViewRef.current && post?.imageUrls) {
      imageScrollViewRef.current.scrollTo({
        x: index * imageWidth,
        animated: true,
      });
      setCurrentImageIndex(index);
    }
  };

  const handlePrevImage = () => {
    if (currentImageIndex > 0) {
      scrollToImage(currentImageIndex - 1);
    }
  };

  const handleNextImage = () => {
    if (post?.imageUrls && currentImageIndex < post.imageUrls.length - 1) {
      scrollToImage(currentImageIndex + 1);
    }
  };

  useEffect(() => {
    loadPost();
    loadComments();
  }, [postId]);

  const loadPost = async () => {
    try {
      const result = await getPost(postId);
      if (result.success) {
        const postData = result.post;
        // 이미지 URL이 배열인지 확인하고 정리
        if (postData.imageUrls && Array.isArray(postData.imageUrls)) {
          postData.imageUrls = postData.imageUrls.filter(url => url && typeof url === 'string' && url.length > 0);
        } else {
          postData.imageUrls = [];
        }
        console.log('📸 게시글 이미지 URLs:', postData.imageUrls);
        setPost(postData);
      } else {
        Alert.alert('오류', '게시글을 불러올 수 없습니다.');
        navigation.goBack();
      }
    } catch (error) {
      console.error('게시글 로드 오류:', error);
      Alert.alert('오류', '게시글을 불러오는 중 오류가 발생했습니다.');
      navigation.goBack();
    } finally {
      setLoading(false);
    }
  };

  const loadComments = async () => {
    try {
      console.log('📝 댓글 로드 시작 - postId:', postId);
      const result = await getComments(postId);
      console.log('📝 댓글 로드 결과:', result);
      
      if (result.success) {
        console.log('📝 로드된 댓글 수:', result.comments.length);
        console.log('📝 실제 활성 댓글 수:', result.activeCommentCount);
        console.log('📝 댓글 데이터:', result.comments);
        setComments(result.comments);
        // activeCommentCount가 0일 때도 제대로 설정되도록 함
        setActiveCommentCount(result.activeCommentCount !== undefined ? result.activeCommentCount : 0);
      } else {
        console.error('📝 댓글 로드 실패:', result.error);
      }
    } catch (error) {
      console.error('Error loading comments:', error);
    }
  };

  const handleSubmitComment = async () => {
    if (!commentText.trim()) return;
    if (!user) {
      Alert.alert('로그인 필요', '댓글을 작성하려면 로그인이 필요합니다.');
      return;
    }

    const commentContent = commentText.trim();
    const parentCommentId = replyingTo;
    
    // 사용자 정보 가져오기
    const userDataResult = await getUserData(user.uid);
    const authorNickname = userDataResult.success 
      ? (userDataResult.data?.nickname || user.displayName || '익명')
      : (user.displayName || '익명');
    
    // 부모 댓글의 depth 계산 및 검증
    let depth = 0;
    if (parentCommentId) {
      const parentComment = comments.find(c => c.id === parentCommentId) ||
                           comments.flatMap(c => c.replies || []).find(r => r.id === parentCommentId);
      if (parentComment) {
        const parentDepth = parentComment.depth || 0;
        
        // 답글에 대한 답글은 불가능 (depth 1까지만 허용)
        if (parentDepth >= 1) {
          Alert.alert('알림', '답글에 대한 답글은 작성할 수 없습니다.');
          setReplyingTo(null);
          return;
        }
        
        depth = parentDepth + 1;
      } else {
        depth = 1;
      }
    }
    
    // 즉시 UI에 추가 (낙관적 업데이트)
    const tempComment = {
      id: `temp_${Date.now()}`,
      postId,
      authorUid: user.uid,
      authorNickname,
      content: commentContent,
      parentCommentId: parentCommentId || null,
      depth,
      createdAt: new Date(),
      isDeleted: false,
      replies: [],
    };

    // 임시 댓글을 UI에 추가
    if (parentCommentId) {
      // 대댓글인 경우
      setComments((prevComments) => {
        const updated = prevComments.map((comment) => {
          if (comment.id === parentCommentId) {
            return {
              ...comment,
              replies: [...(comment.replies || []), tempComment],
            };
          }
          return comment;
        });
        return updated;
      });
    } else {
      // 댓글인 경우
      setComments((prevComments) => [...prevComments, tempComment]);
    }

    // 댓글 수 증가
    if (post) {
      setPost({ ...post, commentCount: (post.commentCount || 0) + 1 });
    }
    setActiveCommentCount((prev) => (prev !== null ? prev + 1 : (post?.commentCount || 0) + 1));

    // 입력 필드 초기화
    setCommentText('');
    setReplyingTo(null);
    setSubmitting(true);

    // 서버에 저장
    const result = await createComment(postId, commentContent, parentCommentId);

    if (result.success) {
      // 서버에서 최신 댓글 목록 다시 로드 (임시 댓글은 자동으로 실제 댓글로 교체됨)
      // getDocsFromServer를 사용하여 캐시를 우회하고 최신 데이터 가져오기
      loadComments();
      // 게시글 정보도 업데이트 (댓글 수 동기화)
      loadPost();
    } else {
      // 실패 시 임시 댓글 제거 및 원래 상태로 복구
      setComments((prevComments) => {
        if (parentCommentId) {
          return prevComments.map((comment) => {
            if (comment.id === parentCommentId) {
              return {
                ...comment,
                replies: comment.replies.filter((reply) => reply.id !== tempComment.id),
              };
            }
            return comment;
          });
        } else {
          return prevComments.filter((comment) => comment.id !== tempComment.id);
        }
      });
      
      if (post) {
        setPost({ ...post, commentCount: Math.max(0, (post.commentCount || 0) - 1) });
      }
      setActiveCommentCount((prev) => (prev !== null ? Math.max(0, prev - 1) : null));
      
      const isWeb = Platform.OS === 'web';
      const errorMsg = result.error || '댓글 작성에 실패했습니다.';
      if (isWeb) {
        window.alert('오류: ' + errorMsg);
      } else {
        Alert.alert('오류', errorMsg);
      }
    }
    
    setSubmitting(false);
  };

  const handleReply = (commentId) => {
    // 답글에 대한 답글인지 확인
    const targetComment = comments.find(c => c.id === commentId) ||
                         comments.flatMap(c => c.replies || []).find(r => r.id === commentId);
    
    if (targetComment) {
      const commentDepth = targetComment.depth || 0;
      
      // depth가 1 이상이면 답글에 대한 답글이므로 불가능
      if (commentDepth >= 1) {
        Alert.alert('알림', '답글에 대한 답글은 작성할 수 없습니다.');
        return;
      }
    }
    
    setReplyingTo(commentId);
  };

  // 댓글 삭제
  const handleDeleteComment = async (commentId) => {
    console.log('🗑️ 댓글 삭제 시작, commentId:', commentId);
    
    // 즉시 UI에서 삭제 표시 (낙관적 업데이트)
    const findAndMarkDeleted = (commentList) => {
      return commentList.map((comment) => {
        if (comment.id === commentId) {
          return { ...comment, isDeleted: true };
        }
        if (comment.replies && comment.replies.length > 0) {
          return {
            ...comment,
            replies: findAndMarkDeleted(comment.replies),
          };
        }
        return comment;
      });
    };
    
    setComments((prevComments) => findAndMarkDeleted(prevComments));
    
    // 댓글 수 즉시 감소
    setActiveCommentCount((prev) => {
      const newCount = prev !== null ? Math.max(0, prev - 1) : null;
      return newCount;
    });
    if (post) {
      setPost({ ...post, commentCount: Math.max(0, (post.commentCount || 0) - 1) });
    }
    
    try {
      const result = await deleteComment(commentId, postId);
      console.log('🗑️ 댓글 삭제 결과:', result);
      
      if (result.success) {
        // 성공 시 서버에서 최신 상태 동기화
        await loadPost();
        await loadComments();
        console.log('✅ 댓글 삭제 성공 및 목록 새로고침');
      } else {
        // 실패 시 원래 상태로 복구
        await loadComments();
        await loadPost();
        
        const isWeb = Platform.OS === 'web';
        const errorMsg = result.error || '댓글 삭제에 실패했습니다.';
        if (isWeb) {
          window.alert('오류: ' + errorMsg);
        } else {
          Alert.alert('오류', errorMsg);
        }
      }
    } catch (error) {
      console.error('❌ 댓글 삭제 중 예외 발생:', error);
      // 에러 발생 시 원래 상태로 복구
      await loadComments();
      await loadPost();
      
      const isWeb = Platform.OS === 'web';
      const errorMsg = `댓글 삭제 중 오류가 발생했습니다: ${error.message || error}`;
      if (isWeb) {
        window.alert('오류: ' + errorMsg);
      } else {
        Alert.alert('오류', errorMsg);
      }
    }
  };

  // 게시글 수정 시작
  const handleStartEdit = () => {
    if (post) {
      setEditTitle(post.title || '');
      setEditContent(post.content);
      setEditImageUrls(post.imageUrls || []);
      setNewImageUris([]);
      setIsEditing(true);
    }
  };

  // 게시글 수정 취소
  const handleCancelEdit = () => {
    setIsEditing(false);
    setEditTitle('');
    setEditContent('');
    setEditImageUrls([]);
    setNewImageUris([]);
  };

  // 게시글 수정 완료
  const handleSaveEdit = async () => {
    if (!editTitle.trim()) {
      Alert.alert('알림', '제목을 입력해주세요.');
      return;
    }

    if (!editContent.trim()) {
      Alert.alert('알림', '내용을 입력해주세요.');
      return;
    }

    setIsUpdating(true);
    try {
      const result = await updatePost(postId, editTitle.trim(), editContent.trim(), editImageUrls, newImageUris);
      if (result.success) {
        setPost({ 
          ...post, 
          title: editTitle.trim(),
          content: editContent.trim(),
          imageUrls: result.imageUrls || editImageUrls
        });
        setIsEditing(false);
        setEditTitle('');
        setEditContent('');
        setEditImageUrls([]);
        setNewImageUris([]);
        Alert.alert('성공', '게시글이 수정되었습니다.');
      } else {
        Alert.alert('오류', result.error || '게시글 수정에 실패했습니다.');
      }
    } catch (error) {
      Alert.alert('오류', '게시글 수정 중 오류가 발생했습니다.');
    } finally {
      setIsUpdating(false);
    }
  };

  // 이미지 선택
  const handlePickImage = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('권한 필요', '이미지를 선택하려면 갤러리 접근 권한이 필요합니다.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsMultipleSelection: true,
        quality: 1,
      });

      if (!result.canceled && result.assets) {
        const newUris = result.assets.map(asset => asset.uri);
        setNewImageUris([...newImageUris, ...newUris]);
      }
    } catch (error) {
      Alert.alert('오류', '이미지 선택 중 오류가 발생했습니다.');
    }
  };

  // 기존 이미지 삭제
  const handleRemoveImage = (index) => {
    const updated = [...editImageUrls];
    updated.splice(index, 1);
    setEditImageUrls(updated);
  };

  // 새로 추가한 이미지 삭제
  const handleRemoveNewImage = (index) => {
    const updated = [...newImageUris];
    updated.splice(index, 1);
    setNewImageUris(updated);
  };

  // 게시글 삭제
  const handleDelete = () => {
    console.log('🗑️ 게시글 삭제 버튼 클릭됨');
    
    // 웹 환경에서는 window.confirm 사용, 모바일에서는 Alert 사용
    const isWeb = typeof window !== 'undefined';
    let shouldDelete = false;
    
    if (isWeb) {
      shouldDelete = window.confirm('정말 이 게시글을 삭제하시겠습니까?');
      console.log('🗑️ window.confirm 결과:', shouldDelete);
    } else {
      // 모바일에서는 Alert 사용
      Alert.alert('게시글 삭제', '정말 이 게시글을 삭제하시겠습니까?', [
        {
          text: '취소',
          style: 'cancel',
          onPress: () => console.log('🗑️ 삭제 취소'),
        },
        {
          text: '삭제',
          style: 'destructive',
          onPress: () => {
            shouldDelete = true;
            performDelete();
          },
        },
      ]);
      return; // Alert는 비동기이므로 여기서 return
    }
    
    if (!shouldDelete) {
      console.log('🗑️ 삭제 취소됨');
      return;
    }
    
    performDelete();
    
    async function performDelete() {
      try {
        console.log('🗑️ 게시글 삭제 실행 시작, postId:', postId);
        const result = await deletePost(postId);
        console.log('🗑️ 게시글 삭제 결과:', result);
        
        if (result.success) {
          console.log('✅ 게시글 삭제 성공');
          
          // 삭제 성공 시 바로 홈으로 이동 (알림 전에 이동)
          console.log('🏠 홈으로 이동 시도');
          
          // 네비게이션 처리 (먼저 이동)
          try {
            // MainDrawer의 HomeTab으로 이동
            navigation.navigate('MainDrawer', {
              screen: 'HomeTab',
            });
            console.log('✅ 홈으로 이동 성공');
          } catch (navError) {
            console.error('❌ 네비게이션 오류:', navError);
            // 네비게이션 실패 시 goBack 시도
            try {
              navigation.goBack();
              console.log('✅ goBack으로 이전 화면으로 이동');
            } catch (goBackError) {
              console.error('❌ goBack도 실패:', goBackError);
              // 최후의 수단: 직접 navigate
              try {
                navigation.navigate('HomeTab');
                console.log('✅ HomeTab으로 직접 이동');
              } catch (finalError) {
                console.error('❌ 모든 네비게이션 시도 실패:', finalError);
              }
            }
          }
          
          // 사용자에게 알림 (이동 후 표시)
          if (isWeb) {
            // 웹에서는 이동 후 알림
            setTimeout(() => {
              window.alert('게시글이 삭제되었습니다.');
            }, 300);
          } else {
            // 모바일에서는 이동 후 알림 (확인 버튼 없이 자동으로 사라짐)
            setTimeout(() => {
              Alert.alert('성공', '게시글이 삭제되었습니다.');
            }, 300);
          }
        } else {
          const errorMsg = result.error || '게시글 삭제에 실패했습니다.';
          console.error('❌ 게시글 삭제 실패:', errorMsg);
          if (isWeb) {
            window.alert('오류: ' + errorMsg);
          } else {
            Alert.alert('오류', errorMsg);
          }
        }
      } catch (error) {
        console.error('❌ 게시글 삭제 중 예외 발생:', error);
        const errorMsg = `게시글 삭제 중 오류가 발생했습니다: ${error.message || error}`;
        if (isWeb) {
          window.alert('오류: ' + errorMsg);
        } else {
          Alert.alert('오류', errorMsg);
        }
      }
    }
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

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.accent.primary} />
      </View>
    );
  }

  if (!post) {
    return null;
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
      >
        {/* 이미지 슬라이더 (수정 모드가 아닐 때) */}
        {!isEditing && post.imageUrls && Array.isArray(post.imageUrls) && post.imageUrls.length > 0 && (
          <View style={styles.imageContainer}>
            <ScrollView
              ref={imageScrollViewRef}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={(e) => {
                const index = Math.round(
                  e.nativeEvent.contentOffset.x / e.nativeEvent.layoutMeasurement.width
                );
                setCurrentImageIndex(index);
              }}
            >
              {post.imageUrls.map((url, index) => {
                if (!url || typeof url !== 'string') return null;
                return (
                  <View 
                    key={`image-wrapper-${index}`} 
                    style={[styles.imageWrapper, { width: imageWidth }]}
                  >
                    <ExpoImage
                      key={`image-${index}-${url.substring(0, 20)}`}
                      source={{ uri: url }}
                      style={styles.image}
                      contentFit="contain"
                      transition={200}
                      onError={(error) => {
                        console.error(`이미지 로드 실패 [${index}]:`, url, error);
                      }}
                    />
                  </View>
                );
              })}
            </ScrollView>
            
            {/* 좌우 버튼 */}
            {post.imageUrls.length > 1 && (
              <>
                {currentImageIndex > 0 && (
                  <TouchableOpacity
                    style={styles.navButton}
                    onPress={handlePrevImage}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.navButtonText}>‹</Text>
                  </TouchableOpacity>
                )}
                {currentImageIndex < post.imageUrls.length - 1 && (
                  <TouchableOpacity
                    style={[styles.navButton, styles.navButtonRight]}
                    onPress={handleNextImage}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.navButtonText}>›</Text>
                  </TouchableOpacity>
                )}
                <View style={styles.imageIndicator}>
                  <Text style={styles.imageIndicatorText}>
                    {currentImageIndex + 1} / {post.imageUrls.length}
                  </Text>
                </View>
              </>
            )}
          </View>
        )}

        {/* 이미지 관리 (수정 모드일 때) */}
        {isEditing && (
          <View style={styles.editImageSection}>
            <TouchableOpacity
              style={[
                styles.addImageButton,
                (editImageUrls.length + newImageUris.length) >= 10 && styles.addImageButtonDisabled,
              ]}
              onPress={handlePickImage}
              disabled={(editImageUrls.length + newImageUris.length) >= 10}
            >
              <Text style={styles.addImageButtonText}>
                + 사진 추가 ({(editImageUrls.length + newImageUris.length)}/10)
              </Text>
            </TouchableOpacity>

            {/* 기존 이미지들 */}
            {editImageUrls.length > 0 && (
              <View style={styles.editImageGrid}>
                {editImageUrls.map((url, index) => (
                  <View key={`existing-${index}`} style={styles.editImageWrapper}>
                    <ExpoImage
                      source={{ uri: url }}
                      style={styles.editImage}
                      contentFit="cover"
                    />
                    <TouchableOpacity
                      style={styles.removeImageButton}
                      onPress={() => handleRemoveImage(index)}
                    >
                      <Text style={styles.removeImageButtonText}>×</Text>
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}

            {/* 새로 추가한 이미지들 */}
            {newImageUris.length > 0 && (
              <View style={styles.editImageGrid}>
                {newImageUris.map((uri, index) => (
                  <View key={`new-${index}`} style={styles.editImageWrapper}>
                    <ExpoImage
                      source={{ uri }}
                      style={styles.editImage}
                      contentFit="cover"
                    />
                    <TouchableOpacity
                      style={styles.removeImageButton}
                      onPress={() => handleRemoveNewImage(index)}
                    >
                      <Text style={styles.removeImageButtonText}>×</Text>
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}

        {/* 게시글 내용 */}
        <View style={styles.content}>
          {isEditing ? (
            <View>
              <TextInput
                style={styles.editTitleInput}
                value={editTitle}
                onChangeText={setEditTitle}
                maxLength={100}
                placeholder="제목을 입력하세요..."
              />
              <TextInput
                style={styles.editInput}
                value={editContent}
                onChangeText={setEditContent}
                multiline
                maxLength={1000}
                placeholder="게시글 내용을 입력하세요..."
              />
              <View style={styles.editActions}>
                <TouchableOpacity
                  style={[styles.editButton, styles.cancelButton]}
                  onPress={handleCancelEdit}
                  disabled={isUpdating}
                >
                  <Text style={styles.cancelButtonText}>취소</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.editButton, styles.saveButton, isUpdating && styles.saveButtonDisabled]}
                  onPress={handleSaveEdit}
                  disabled={isUpdating || !editContent.trim()}
                >
                  <Text style={styles.saveButtonText}>
                    {isUpdating ? '저장 중...' : '저장'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <Text style={styles.postText}>{post.content}</Text>
          )}
          <View style={styles.postMeta}>
            <View style={styles.postMetaLeft}>
              <Text style={styles.author}>{post.authorNickname || '익명'}</Text>
              <Text style={styles.date}>{formatDate(post.createdAt)}</Text>
            </View>
            {/* 작성자 본인인 경우에만 수정/삭제 버튼 표시 */}
            {user && post.authorUid === user.uid && !isEditing && (
              <View style={styles.postActions}>
                <TouchableOpacity
                  style={styles.actionButton}
                  onPress={handleStartEdit}
                >
                  <Text style={styles.actionButtonText}>수정</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionButton, styles.deleteButton]}
                  onPress={() => {
                    console.log('🗑️ 삭제 버튼 onPress 이벤트 발생');
                    handleDelete();
                  }}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.actionButtonText, styles.deleteButtonText]}>삭제</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>

        {/* 댓글 섹션 */}
        <View style={styles.commentsSection}>
          <Text style={styles.commentsTitle}>
            댓글 {activeCommentCount !== null ? activeCommentCount : (post?.commentCount || 0)}
          </Text>
          {comments.length === 0 ? (
            <View style={styles.emptyComments}>
              <Text style={styles.emptyCommentsText}>
                첫 댓글을 남겨보세요!
              </Text>
            </View>
          ) : (
            <CommentList
              comments={comments}
              onReply={handleReply}
              replyingTo={replyingTo}
              onDelete={handleDeleteComment}
            />
          )}
        </View>
        
        {/* 댓글 입력창을 ScrollView 안으로 이동 */}
        {user && (
          <View style={styles.commentInputContainer}>
            {replyingTo && (
              <View style={styles.replyingIndicator}>
                <Text style={styles.replyingText}>답글 작성 중...</Text>
                <TouchableOpacity onPress={() => setReplyingTo(null)}>
                  <Text style={styles.cancelReplyText}>취소</Text>
                </TouchableOpacity>
              </View>
            )}
            <View style={styles.commentInputRow}>
              <TextInput
                style={styles.commentInput}
                placeholder="댓글을 입력하세요..."
                value={commentText}
                onChangeText={setCommentText}
                multiline
                maxLength={500}
              />
              <TouchableOpacity
                style={[
                  styles.submitButton,
                  (!commentText.trim() || submitting) && styles.submitButtonDisabled,
                ]}
                onPress={handleSubmitComment}
                disabled={!commentText.trim() || submitting}
              >
                <Text style={styles.submitButtonText}>
                  {submitting ? '...' : '등록'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background.primary,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: layout.containerPadding,
    paddingTop: spacing.md,
    maxWidth: layout.maxWidth,
    alignSelf: 'center',
    width: '100%',
  },
  imageContainer: {
    width: '100%',
    height: 500, // 고정 높이 설정
    maxHeight: 600, // 최대 높이 제한
    backgroundColor: colors.background.card,
    borderRadius: layout.borderRadius,
    marginBottom: spacing.md,
    position: 'relative',
    overflow: 'hidden',
  },
  imageWrapper: {
    width: '100%',
    height: 500, // 컨테이너와 동일한 높이
    justifyContent: 'center',
    alignItems: 'center',
  },
  image: {
    width: '100%',
    height: '100%',
    maxWidth: '100%',
    maxHeight: '100%',
  },
  navButton: {
    position: 'absolute',
    left: spacing.md,
    top: '50%',
    marginTop: -20,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  navButtonRight: {
    left: 'auto',
    right: spacing.md,
  },
  navButtonText: {
    color: colors.background.card,
    fontSize: 24,
    fontWeight: 'bold',
    lineHeight: 28,
  },
  imageIndicator: {
    position: 'absolute',
    bottom: spacing.md,
    right: spacing.md,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: layout.borderRadiusSmall,
    zIndex: 10,
  },
  imageIndicatorText: {
    color: colors.background.card,
    fontSize: 12,
    fontWeight: '600',
  },
  content: {
    backgroundColor: colors.background.card,
    padding: layout.cardPadding,
    borderRadius: layout.borderRadius,
    marginBottom: spacing.md,
  },
  postText: {
    ...typography.body,
    marginBottom: spacing.md,
    color: colors.text.primary,
  },
  postMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
  },
  postMetaLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  postActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  actionButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: layout.borderRadiusSmall,
    backgroundColor: colors.gray.medium,
  },
  actionButtonText: {
    ...typography.caption,
    color: colors.text.primary, // 밝은 텍스트 색상으로 변경
    fontWeight: '600',
  },
  deleteButton: {
    backgroundColor: colors.text.error + '20',
  },
  deleteButtonText: {
    color: colors.text.error,
  },
  editTitleInput: {
    ...typography.h3,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border.main,
    borderRadius: layout.borderRadiusSmall,
    marginBottom: spacing.md,
    backgroundColor: colors.background.primary,
    color: colors.text.primary,
  },
  editInput: {
    ...typography.body,
    minHeight: 150,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border.main,
    borderRadius: layout.borderRadiusSmall,
    marginBottom: spacing.md,
    backgroundColor: colors.background.primary,
    color: colors.text.primary,
    textAlignVertical: 'top',
  },
  editActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.sm,
  },
  editButton: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: layout.borderRadiusSmall,
  },
  cancelButton: {
    backgroundColor: colors.border.light,
  },
  cancelButtonText: {
    ...typography.bodySmall,
    color: colors.text.secondary,
    fontWeight: '600',
  },
  saveButton: {
    backgroundColor: colors.gray.medium,
  },
  saveButtonDisabled: {
    opacity: 0.6,
  },
  saveButtonText: {
    ...typography.bodySmall,
    color: colors.background.card,
    fontWeight: '600',
  },
  author: {
    ...typography.bodySmall,
    fontWeight: '600',
    color: colors.accent.primary,
  },
  date: {
    ...typography.caption,
    color: colors.text.light,
  },
  commentsSection: {
    backgroundColor: colors.background.card,
    padding: layout.cardPadding,
    borderTopLeftRadius: layout.borderRadius,
    borderTopRightRadius: layout.borderRadius,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    marginBottom: 0,
    paddingBottom: spacing.lg,
  },
  commentsTitle: {
    ...typography.h3,
    marginBottom: spacing.md,
    color: colors.text.primary,
  },
  emptyComments: {
    padding: spacing.xl,
    alignItems: 'center',
  },
  emptyCommentsText: {
    ...typography.bodySmall,
    color: colors.text.secondary,
  },
  commentInputContainer: {
    backgroundColor: colors.background.card,
    padding: layout.cardPadding,
    paddingTop: spacing.lg,
    paddingBottom: spacing.lg,
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0,
    borderBottomLeftRadius: layout.borderRadius,
    borderBottomRightRadius: layout.borderRadius,
    marginTop: 0,
    marginBottom: spacing.md,
  },
  replyingIndicator: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: spacing.sm,
    marginBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.light,
  },
  replyingText: {
    ...typography.caption,
    color: colors.text.secondary,
  },
  cancelReplyText: {
    ...typography.caption,
    color: colors.accent.primary,
    fontWeight: '600',
  },
  commentInputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
  },
  commentInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border.main,
    borderRadius: 20,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    fontSize: 14,
    minHeight: 80,
    maxHeight: 150,
    backgroundColor: colors.background.primary,
    color: colors.text.primary,
  },
  submitButton: {
    backgroundColor: colors.button.primary, // 톤 다운된 눈에 띄는 색상
    borderRadius: 20,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  submitButtonDisabled: {
    opacity: 0.5,
  },
  submitButtonText: {
    color: colors.text.primary, // 화이트톤으로 변경
    fontSize: 14,
    fontWeight: '600',
  },
  editImageSection: {
    backgroundColor: colors.background.card,
    padding: layout.cardPadding,
    borderRadius: layout.borderRadius,
    marginBottom: spacing.md,
  },
  addImageButton: {
    borderWidth: 2,
    borderColor: colors.border.main,
    borderStyle: 'dashed',
    borderRadius: layout.borderRadiusSmall,
    padding: spacing.lg,
    alignItems: 'center',
    marginBottom: spacing.md,
    backgroundColor: colors.background.primary,
  },
  addImageButtonDisabled: {
    opacity: 0.5,
  },
  addImageButtonText: {
    ...typography.body,
    color: colors.text.secondary,
  },
  editImageGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    marginTop: spacing.sm,
  },
  editImageWrapper: {
    width: '30%',
    aspectRatio: 1,
    position: 'relative',
    borderRadius: layout.borderRadiusSmall,
    overflow: 'hidden',
  },
  editImage: {
    width: '100%',
    height: '100%',
    borderRadius: layout.borderRadiusSmall,
  },
  removeImageButton: {
    position: 'absolute',
    top: -spacing.xs,
    right: -spacing.xs,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.text.error,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  removeImageButtonText: {
    color: colors.background.card,
    fontSize: 18,
    fontWeight: 'bold',
    lineHeight: 20,
  },
});
