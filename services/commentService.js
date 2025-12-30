import {
  collection,
  addDoc,
  getDocs,
  getDocsFromServer,
  getDoc,
  getDocFromServer,
  query,
  where,
  orderBy,
  updateDoc,
  doc,
  increment,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { getCurrentUser } from './authService';

/**
 * 댓글 작성
 */
export const createComment = async (postId, content, parentCommentId = null) => {
  try {
    const user = getCurrentUser();
    if (!user) throw new Error('User not authenticated');

    // 사용자 정보 가져오기
    const userDoc = await getDoc(doc(db, 'users', user.uid));
    const userData = userDoc.data();
    const authorNickname = userData?.nickname || user.displayName || '익명';

    // depth 계산: 부모 댓글이 있으면 부모의 depth + 1
    let depth = 0;
    if (parentCommentId) {
      const parentCommentDoc = await getDoc(doc(db, 'comments', parentCommentId));
      if (parentCommentDoc.exists()) {
        const parentData = parentCommentDoc.data();
        const parentDepth = parentData.depth || 0;
        
        // 답글에 대한 답글은 불가능 (depth 1까지만 허용)
        if (parentDepth >= 1) {
          return { 
            success: false, 
            error: '답글에 대한 답글은 작성할 수 없습니다.' 
          };
        }
        
        depth = parentDepth + 1;
      } else {
        depth = 1; // 부모를 찾을 수 없으면 기본값
      }
    }

    // 댓글 저장 (parentCommentId가 없으면 필드를 아예 포함하지 않음)
    const commentData = {
      postId,
      authorUid: user.uid,
      authorNickname,
      content,
      depth,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      isDeleted: false,
    };

    // parentCommentId가 있을 때만 추가
    if (parentCommentId) {
      commentData.parentCommentId = parentCommentId;
    }

    await addDoc(collection(db, 'comments'), commentData);

    // 게시글의 댓글 수 증가 (답글 포함 모든 댓글)
    await updateDoc(doc(db, 'posts', postId), {
      commentCount: increment(1),
    });

    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

/**
 * 특정 사용자가 작성한 댓글이 있는 게시글 ID 목록 가져오기
 */
export const getPostIdsWithMyComments = async (authorUid = null) => {
  try {
    const uid = authorUid || getCurrentUser()?.uid;
    if (!uid) {
      return { success: false, error: 'User not authenticated', postIds: [] };
    }

    const q = query(
      collection(db, 'comments'),
      where('authorUid', '==', uid),
      where('isDeleted', '==', false)
    );

    const querySnapshot = await getDocs(q);
    const postIds = new Set();

    querySnapshot.forEach((doc) => {
      const data = doc.data();
      if (data.postId) {
        postIds.add(data.postId);
      }
    });

    return { success: true, postIds: Array.from(postIds) };
  } catch (error) {
    return { success: false, error: error.message, postIds: [] };
  }
};

/**
 * 게시글의 댓글 목록 가져오기
 */
export const getComments = async (postId) => {
  try {
    console.log('📝 댓글 로드 시작:', postId);
    
    // 먼저 postId로만 필터링 (인덱스 문제 방지)
    const q = query(
      collection(db, 'comments'),
      where('postId', '==', postId)
    );

    // 서버에서 직접 가져와서 캐시 문제 방지
    const querySnapshot = await getDocsFromServer(q);
    const comments = [];

    console.log('📝 조회된 댓글 수:', querySnapshot.size);

    querySnapshot.forEach((doc) => {
      const data = doc.data();
      console.log('📝 댓글 데이터:', { id: doc.id, isDeleted: data.isDeleted, hasCreatedAt: !!data.createdAt });
      
      // 삭제된 댓글도 포함 (대댓글의 부모를 찾기 위해)
      const comment = {
        id: doc.id,
        ...data,
        createdAt: data.createdAt?.toDate?.() || (data.createdAt ? new Date(data.createdAt) : new Date()),
      };
      
      // parentCommentId가 없거나 null인 경우 undefined로 설정
      if (!comment.parentCommentId) {
        comment.parentCommentId = null;
      }
      
      comments.push(comment);
    });

    console.log('📝 필터링된 댓글 수:', comments.length);

    // createdAt으로 정렬 (클라이언트 측에서)
    comments.sort((a, b) => {
      const dateA = a.createdAt instanceof Date ? a.createdAt : new Date(a.createdAt || 0);
      const dateB = b.createdAt instanceof Date ? b.createdAt : new Date(b.createdAt || 0);
      return dateA - dateB;
    });

    // 댓글과 대댓글을 트리 구조로 정리
    const commentMap = new Map();
    const rootComments = [];

    // 모든 댓글을 맵에 저장
    comments.forEach((comment) => {
      commentMap.set(comment.id, { ...comment, replies: [] });
    });

    // 트리 구조 생성 (재귀적으로 모든 depth 지원)
    const addToTree = (comment) => {
      const commentWithReplies = commentMap.get(comment.id);
      if (!commentWithReplies) return;

      // parentCommentId가 있으면 부모의 replies에 추가
      if (comment.parentCommentId && comment.parentCommentId !== null && comment.parentCommentId !== '') {
        const parent = commentMap.get(comment.parentCommentId);
        if (parent) {
          // 부모의 replies 배열이 없으면 생성
          if (!parent.replies) {
            parent.replies = [];
          }
          // 대댓글을 부모의 replies에 추가 (부모가 삭제되었어도 추가)
          parent.replies.push(commentWithReplies);
        } else {
          // 부모 댓글을 찾을 수 없는 경우 (부모가 삭제되었거나 존재하지 않음)
          // 대댓글은 삭제된 원댓글 아래에 표시되어야 하므로, 
          // 부모를 찾을 수 없으면 루트 댓글로 처리하지 않고 경고만 출력
          console.warn('부모 댓글을 찾을 수 없음:', comment.parentCommentId, '댓글 ID:', comment.id);
          // 대댓글인 경우 부모를 찾을 수 없어도 루트로 올리지 않음
          // (삭제된 원댓글이 트리에 포함되어 있으면 부모를 찾을 수 있어야 함)
        }
      } else {
        // 댓글인 경우 (parentCommentId가 없거나 null) - 삭제되었어도 루트 댓글로 포함
        rootComments.push(commentWithReplies);
      }
    };

    // 모든 댓글을 트리에 추가
    comments.forEach((comment) => {
      addToTree(comment);
    });

    // 루트 댓글을 createdAt으로 정렬
    rootComments.sort((a, b) => {
      const dateA = a.createdAt instanceof Date ? a.createdAt : new Date(a.createdAt || 0);
      const dateB = b.createdAt instanceof Date ? b.createdAt : new Date(b.createdAt || 0);
      return dateA - dateB;
    });

    // 모든 댓글의 대댓글을 재귀적으로 정렬
    const sortReplies = (comment) => {
      if (comment.replies && comment.replies.length > 0) {
        comment.replies.sort((a, b) => {
          const dateA = a.createdAt instanceof Date ? a.createdAt : new Date(a.createdAt || 0);
          const dateB = b.createdAt instanceof Date ? b.createdAt : new Date(b.createdAt || 0);
          return dateA - dateB;
        });
        // 재귀적으로 모든 depth의 대댓글 정렬
        comment.replies.forEach((reply) => sortReplies(reply));
      }
    };

    rootComments.forEach((comment) => {
      sortReplies(comment);
    });

    // 실제 활성 댓글 수 계산 (원댓글 + 대댓글 모두 포함, 삭제된 댓글 제외)
    let activeCommentCount = 0;
    const countActiveComments = (commentList) => {
      commentList.forEach((comment) => {
        if (comment.isDeleted !== true) {
          activeCommentCount++;
        }
        // 대댓글도 재귀적으로 카운트
        if (comment.replies && comment.replies.length > 0) {
          countActiveComments(comment.replies);
        }
      });
    };
    countActiveComments(rootComments);

    console.log('📝 최종 루트 댓글 수:', rootComments.length);
    console.log('📝 실제 활성 댓글 수:', activeCommentCount);
    return { success: true, comments: rootComments, activeCommentCount };
  } catch (error) {
    return { success: false, error: error.message, comments: [] };
  }
};

/**
 * 댓글 수정
 */
export const updateComment = async (commentId, content) => {
  try {
    const user = getCurrentUser();
    if (!user) throw new Error('User not authenticated');

    await updateDoc(doc(db, 'comments', commentId), {
      content,
      updatedAt: serverTimestamp(),
    });

    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

/**
 * 댓글 삭제 (소프트 삭제)
 * 원댓글 삭제 시 대댓글은 유지 (대댓글은 삭제되지 않음)
 */
export const deleteComment = async (commentId, postId) => {
  try {
    const user = getCurrentUser();
    if (!user) throw new Error('User not authenticated');

    console.log('🗑️ 댓글 삭제 시작, commentId:', commentId, 'postId:', postId);

    const commentDoc = await getDoc(doc(db, 'comments', commentId));
    if (!commentDoc.exists()) {
      return { success: false, error: '댓글을 찾을 수 없습니다.' };
    }

    const commentData = commentDoc.data();
    
    // 작성자 확인
    if (commentData.authorUid !== user.uid) {
      return { success: false, error: '댓글을 삭제할 권한이 없습니다.' };
    }

    // 이미 삭제된 댓글인지 확인
    if (commentData.isDeleted === true) {
      return { success: false, error: '이미 삭제된 댓글입니다.' };
    }

    // 댓글 삭제 (대댓글은 유지)
    await updateDoc(doc(db, 'comments', commentId), {
      isDeleted: true,
      updatedAt: serverTimestamp(),
    });
    console.log('✅ 댓글 삭제 완료');

    // 대댓글 개수 확인 (대댓글은 삭제하지 않음)
    const repliesQuery = query(
      collection(db, 'comments'),
      where('parentCommentId', '==', commentId)
    );
    const repliesSnapshot = await getDocs(repliesQuery);
    let activeRepliesCount = 0;
    repliesSnapshot.forEach((doc) => {
      const data = doc.data();
      if (data.isDeleted !== true) {
        activeRepliesCount++;
      }
    });
    console.log('📝 대댓글 개수:', activeRepliesCount, '(유지됨)');

    // 게시글의 실제 활성 댓글 수 계산 (원댓글 + 대댓글 모두 포함)
    const allCommentsQuery = query(
      collection(db, 'comments'),
      where('postId', '==', postId)
    );
    const allCommentsSnapshot = await getDocs(allCommentsQuery);
    let activeCommentCount = 0;
    allCommentsSnapshot.forEach((doc) => {
      const data = doc.data();
      if (data.isDeleted !== true) {
        activeCommentCount++;
      }
    });
    console.log('📝 실제 활성 댓글 수:', activeCommentCount);

    // 게시글의 댓글 수 업데이트 (실제 활성 댓글 수로 설정)
    await updateDoc(doc(db, 'posts', postId), {
      commentCount: activeCommentCount,
    });
    console.log('✅ 댓글 수 업데이트 완료:', activeCommentCount);

    return { success: true };
  } catch (error) {
    console.error('❌ 댓글 삭제 중 오류:', error);
    return { success: false, error: error.message };
  }
};

