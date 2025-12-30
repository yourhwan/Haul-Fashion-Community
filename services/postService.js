import {
  collection,
  addDoc,
  getDocs,
  getDoc,
  doc,
  setDoc,
  query,
  orderBy,
  limit,
  startAfter,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from '../firebase/config';
import * as ImageManipulator from 'expo-image-manipulator';
import { getCurrentUser } from './authService';

/**
 * 이미지 업로드 (리사이즈 및 압축)
 */
export const uploadImage = async (uri, postId) => {
  try {
    const user = getCurrentUser();
    if (!user) {
      console.error('❌ 사용자가 로그인되어 있지 않습니다.');
      throw new Error('User not authenticated');
    }

    console.log('📤 이미지 업로드 시작:', { userId: user.uid, postId });

    // 이미지 리사이즈 (최대 너비 1200px)
    const manipulatedImage = await ImageManipulator.manipulateAsync(
      uri,
      [{ resize: { width: 1200 } }],
      { compress: 0.8, format: ImageManipulator.SaveFormat.JPEG }
    );

    // Blob으로 변환
    const response = await fetch(manipulatedImage.uri);
    const blob = await response.blob();

    // Storage에 업로드
    const filename = `image_${Date.now()}.jpg`;
    const storagePath = `images/${user.uid}/${postId}/${filename}`;
    const storageRef = ref(storage, storagePath);
    
    console.log('📁 Storage 경로:', storagePath);
    console.log('📦 파일 크기:', (blob.size / 1024 / 1024).toFixed(2), 'MB');
    console.log('📄 파일 타입:', blob.type);
    
    await uploadBytes(storageRef, blob);

    // 다운로드 URL 가져오기
    const downloadURL = await getDownloadURL(storageRef);
    console.log('✅ 이미지 업로드 성공:', downloadURL);
    return { success: true, url: downloadURL };
  } catch (error) {
    console.error('❌ 이미지 업로드 실패:', error);
    
    // 더 자세한 에러 메시지
    let errorMessage = error.message;
    if (error.code === 'storage/unauthorized') {
      errorMessage = 'Storage 업로드 권한이 없습니다. Firebase Console에서 Storage Rules를 확인하세요.';
    } else if (error.code === 'storage/unauthorized' || error.message.includes('403')) {
      errorMessage = 'Storage 업로드가 거부되었습니다. Firebase Console > Storage > Rules에서 보안 규칙을 배포하세요.';
    }
    
    return { success: false, error: errorMessage };
  }
};

/**
 * 게시글 작성
 */
export const createPost = async (title, content, imageUris) => {
  try {
    console.log('📝 createPost 시작:', { title, contentLength: content?.length, imageCount: imageUris?.length });
    
    const user = getCurrentUser();
    if (!user) {
      console.error('❌ 사용자 인증 실패');
      throw new Error('User not authenticated');
    }

    console.log('✅ 사용자 인증 확인:', user.uid);

    // 사용자 정보 가져오기
    const userDoc = await getDoc(doc(db, 'users', user.uid));
    const userData = userDoc.data();
    const authorNickname = userData?.nickname || user.displayName || '익명';
    console.log('✅ 사용자 정보 가져옴:', authorNickname);

    // 게시글 문서 생성 (이미지 URL은 나중에 업데이트)
    const postRef = doc(collection(db, 'posts'));
    const postId = postRef.id;
    console.log('✅ 게시글 ID 생성:', postId);

    // 이미지 업로드
    const imageUrls = [];
    if (imageUris && imageUris.length > 0) {
      console.log('📤 이미지 업로드 시작:', imageUris.length, '개');
      for (let i = 0; i < imageUris.length; i++) {
        const uri = imageUris[i];
        console.log(`📤 이미지 ${i + 1}/${imageUris.length} 업로드 중...`);
        const uploadResult = await uploadImage(uri, postId);
        if (uploadResult.success) {
          imageUrls.push(uploadResult.url);
          console.log(`✅ 이미지 ${i + 1} 업로드 성공`);
        } else {
          console.error(`❌ 이미지 ${i + 1} 업로드 실패:`, uploadResult.error);
          // 이미지 업로드 실패해도 계속 진행 (일부 이미지만 성공해도 게시글은 저장)
        }
      }
      console.log('📤 이미지 업로드 완료:', imageUrls.length, '개 성공');
      
      // 이미지가 하나도 업로드되지 않았으면 에러
      if (imageUrls.length === 0) {
        console.error('❌ 모든 이미지 업로드 실패');
        return { success: false, error: '이미지 업로드에 실패했습니다. 다시 시도해주세요.' };
      }
    } else {
      console.error('❌ 이미지가 없습니다.');
      return { success: false, error: '최소 1장의 이미지가 필요합니다.' };
    }

    // 게시글 저장
    const postData = {
      authorUid: user.uid,
      authorNickname,
      title: title || '',
      content,
      imageUrls,
      commentCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      isDeleted: false,
    };
    
    console.log('💾 게시글 저장 시작:', { title: postData.title, contentLength: postData.content.length, imageCount: postData.imageUrls.length });
    await setDoc(postRef, postData);
    console.log('✅ 게시글 저장 완료');

    return { success: true, postId };
  } catch (error) {
    console.error('❌ createPost 에러:', error);
    return { success: false, error: error.message || '알 수 없는 오류가 발생했습니다.' };
  }
};

/**
 * 게시글 목록 가져오기 (페이지네이션)
 */
export const getPosts = async (lastDoc = null, pageSize = 10) => {
  try {
    let q = query(
      collection(db, 'posts'),
      orderBy('createdAt', 'desc'),
      limit(pageSize)
    );

    if (lastDoc) {
      q = query(q, startAfter(lastDoc));
    }

    const querySnapshot = await getDocs(q);
    const posts = [];
    const lastVisible = querySnapshot.docs[querySnapshot.docs.length - 1];

    querySnapshot.forEach((doc) => {
      const data = doc.data();
      // isDeleted가 없거나 false인 경우만 포함
      if (data.isDeleted !== true) {
        posts.push({
          id: doc.id,
          ...data,
          imageUrls: data.imageUrls || [],
          createdAt: data.createdAt?.toDate?.() || new Date(data.createdAt),
        });
      }
    });

    return {
      success: true,
      posts,
      lastDoc: lastVisible,
      hasMore: querySnapshot.docs.length === pageSize,
    };
  } catch (error) {
    return { success: false, error: error.message, posts: [] };
  }
};

/**
 * 게시글 상세 가져오기
 */
export const getPost = async (postId) => {
  try {
    const postDoc = await getDoc(doc(db, 'posts', postId));
    if (!postDoc.exists()) {
      return { success: false, error: 'Post not found' };
    }

    const data = postDoc.data();
    // isDeleted가 true인 경우 처리
    if (data.isDeleted === true) {
      return { success: false, error: 'Post not found' };
    }
    
    return {
      success: true,
      post: {
        id: postDoc.id,
        ...data,
        imageUrls: data.imageUrls || [],
        createdAt: data.createdAt?.toDate?.() || new Date(data.createdAt),
      },
    };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

/**
 * 게시글 수정
 */
export const updatePost = async (postId, title, content, imageUrls = null, newImageUris = []) => {
  try {
    const user = getCurrentUser();
    if (!user) throw new Error('User not authenticated');

    let finalImageUrls = imageUrls || [];

    // 새 이미지 업로드
    if (newImageUris && newImageUris.length > 0) {
      for (const uri of newImageUris) {
        const uploadResult = await uploadImage(uri, postId);
        if (uploadResult.success) {
          finalImageUrls.push(uploadResult.url);
        }
      }
    }

    const updateData = {
      title: title || '',
      content,
      imageUrls: finalImageUrls,
      updatedAt: serverTimestamp(),
    };

    const postRef = doc(db, 'posts', postId);
    await updateDoc(postRef, updateData);

    return { success: true, imageUrls: finalImageUrls };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

/**
 * 게시글 삭제 (소프트 삭제)
 * 게시글과 함께 해당 게시글의 모든 댓글도 삭제 처리
 */
export const deletePost = async (postId) => {
  try {
    const user = getCurrentUser();
    if (!user) throw new Error('User not authenticated');

    console.log('🗑️ 게시글 삭제 시작, postId:', postId);

    // 1. 게시글 삭제
    const postRef = doc(db, 'posts', postId);
    await updateDoc(postRef, {
      isDeleted: true,
      updatedAt: serverTimestamp(),
    });
    console.log('✅ 게시글 삭제 완료');

    // 2. 해당 게시글의 모든 댓글 삭제
    const commentsQuery = query(
      collection(db, 'comments'),
      where('postId', '==', postId)
    );
    
    const commentsSnapshot = await getDocs(commentsQuery);
    console.log('📝 삭제할 댓글 수:', commentsSnapshot.size);

    // 모든 댓글을 배치로 삭제 처리
    const deletePromises = [];
    commentsSnapshot.forEach((commentDoc) => {
      const commentData = commentDoc.data();
      // 이미 삭제된 댓글이 아니면 삭제 처리
      if (commentData.isDeleted !== true) {
        deletePromises.push(
          updateDoc(doc(db, 'comments', commentDoc.id), {
            isDeleted: true,
            updatedAt: serverTimestamp(),
          })
        );
      }
    });

    // 모든 댓글 삭제 실행
    if (deletePromises.length > 0) {
      await Promise.all(deletePromises);
      console.log('✅ 댓글 삭제 완료:', deletePromises.length, '개');
    } else {
      console.log('ℹ️ 삭제할 댓글이 없습니다.');
    }

    // 3. 게시글의 댓글 수를 0으로 초기화
    await updateDoc(postRef, {
      commentCount: 0,
    });
    console.log('✅ 댓글 수 초기화 완료');

    return { success: true };
  } catch (error) {
    console.error('❌ 게시글 삭제 중 오류:', error);
    return { success: false, error: error.message };
  }
};

/**
 * 특정 사용자가 작성한 게시글 목록 가져오기
 */
export const getPostsByAuthor = async (authorUid) => {
  try {
    // 인덱스 문제를 피하기 위해 authorUid로만 필터링하고 클라이언트에서 필터링
    const q = query(
      collection(db, 'posts'),
      where('authorUid', '==', authorUid),
      orderBy('createdAt', 'desc')
    );

    const querySnapshot = await getDocs(q);
    const posts = [];

    querySnapshot.forEach((doc) => {
      const data = doc.data();
      // isDeleted가 false인 경우만 포함 (클라이언트 측 필터링)
      if (data.isDeleted !== true) {
        posts.push({
          id: doc.id,
          ...data,
          imageUrls: data.imageUrls || [],
          createdAt: data.createdAt?.toDate?.() || new Date(data.createdAt),
        });
      }
    });

    return { success: true, posts };
  } catch (error) {
    // 인덱스 오류인 경우 createdAt 없이 다시 시도
    try {
      const q = query(
        collection(db, 'posts'),
        where('authorUid', '==', authorUid)
      );

      const querySnapshot = await getDocs(q);
      const posts = [];

      querySnapshot.forEach((doc) => {
        const data = doc.data();
        if (data.isDeleted !== true) {
          posts.push({
            id: doc.id,
            ...data,
            imageUrls: data.imageUrls || [],
            createdAt: data.createdAt?.toDate?.() || new Date(data.createdAt),
          });
        }
      });

      // 클라이언트 측에서 정렬
      posts.sort((a, b) => {
        const dateA = a.createdAt instanceof Date ? a.createdAt : new Date(a.createdAt || 0);
        const dateB = b.createdAt instanceof Date ? b.createdAt : new Date(b.createdAt || 0);
        return dateB - dateA;
      });

      return { success: true, posts };
    } catch (retryError) {
      return { success: false, error: retryError.message, posts: [] };
    }
  }
};

/**
 * 여러 게시글 ID로 게시글 목록 가져오기
 */
export const getPostsByIds = async (postIds) => {
  try {
    if (!postIds || postIds.length === 0) {
      return { success: true, posts: [] };
    }

    // 각 문서를 개별적으로 가져오기
    const allPosts = [];
    const promises = postIds.map(async (postId) => {
      try {
        const postDoc = await getDoc(doc(db, 'posts', postId));
        if (postDoc.exists()) {
          const data = postDoc.data();
          // isDeleted가 false인 경우만 포함
          if (data.isDeleted !== true) {
            return {
              id: postDoc.id,
              ...data,
              imageUrls: data.imageUrls || [],
              createdAt: data.createdAt?.toDate?.() || new Date(data.createdAt),
            };
          }
        }
        return null;
      } catch (error) {
        console.error(`Error fetching post ${postId}:`, error);
        return null;
      }
    });

    const results = await Promise.all(promises);
    const validPosts = results.filter(post => post !== null);

    // createdAt으로 정렬
    validPosts.sort((a, b) => {
      const dateA = a.createdAt instanceof Date ? a.createdAt : new Date(a.createdAt || 0);
      const dateB = b.createdAt instanceof Date ? b.createdAt : new Date(b.createdAt || 0);
      return dateB - dateA;
    });

    return { success: true, posts: validPosts };
  } catch (error) {
    return { success: false, error: error.message, posts: [] };
  }
};

