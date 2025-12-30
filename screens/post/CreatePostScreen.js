import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
  Image,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { createPost } from '../../services/postService';
import { useNavigation } from '@react-navigation/native';
import { colors, spacing, layout, typography } from '../../constants/theme';

const MAX_IMAGES = 5;

export default function CreatePostScreen({ navigation: drawerNavigation }) {
  const navigation = useNavigation();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [images, setImages] = useState([]);
  const [uploading, setUploading] = useState(false);

  const pickImage = async () => {
    if (images.length >= MAX_IMAGES) {
      Alert.alert('알림', `최대 ${MAX_IMAGES}장까지 첨부할 수 있습니다.`);
      return;
    }

    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('권한 필요', '사진을 선택하려면 권한이 필요합니다.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: false,
      quality: 1,
      allowsMultipleSelection: true,
      selectionLimit: MAX_IMAGES - images.length,
    });

    if (!result.canceled && result.assets) {
      const newImages = result.assets.map((asset) => asset.uri);
      setImages([...images, ...newImages].slice(0, MAX_IMAGES));
    }
  };

  const removeImage = (index) => {
    const newImages = images.filter((_, i) => i !== index);
    setImages(newImages);
  };

  const handleSubmit = async () => {
    console.log('📝 등록 버튼 클릭됨');
    const isWeb = Platform.OS === 'web';
    
    if (!title.trim()) {
      const errorMsg = '제목을 입력해주세요.';
      if (isWeb) {
        window.alert('오류: ' + errorMsg);
      } else {
        Alert.alert('오류', errorMsg);
      }
      return;
    }

    if (!content.trim()) {
      const errorMsg = '내용을 입력해주세요.';
      if (isWeb) {
        window.alert('오류: ' + errorMsg);
      } else {
        Alert.alert('오류', errorMsg);
      }
      return;
    }

    if (images.length === 0) {
      const errorMsg = '최소 1장의 이미지를 첨부해주세요.';
      if (isWeb) {
        window.alert('오류: ' + errorMsg);
      } else {
        Alert.alert('오류', errorMsg);
      }
      return;
    }

    console.log('📝 유효성 검사 통과, 업로드 시작');
    setUploading(true);

    try {
      console.log('📝 글 작성 시작:', { title: title.trim(), contentLength: content.trim().length, imageCount: images.length });
      const result = await createPost(title.trim(), content.trim(), images);
      console.log('📝 글 작성 결과:', result);

      if (result.success) {
        console.log('✅ 글 작성 성공');
        // 입력 필드 초기화
        setTitle('');
        setContent('');
        setImages([]);
        
        // 바로 홈으로 이동
        console.log('📝 홈으로 이동 시도');
        try {
          // MainDrawer의 HomeTab으로 이동
          navigation.navigate('MainDrawer', { screen: 'HomeTab' });
          console.log('✅ 홈으로 이동 성공');
        } catch (navError) {
          console.error('❌ 네비게이션 오류:', navError);
          // 네비게이션 실패해도 성공 메시지는 표시
          const successMsg = '게시글이 등록되었습니다.';
          if (isWeb) {
            window.alert('성공: ' + successMsg);
          } else {
            Alert.alert('성공', successMsg);
          }
        }
      } else {
        console.error('📝 글 작성 실패:', result.error);
        const errorMsg = result.error || '게시글 등록에 실패했습니다.';
        if (isWeb) {
          window.alert('오류: ' + errorMsg);
        } else {
          Alert.alert('오류', errorMsg);
        }
      }
    } catch (error) {
      console.error('📝 글 작성 중 예외 발생:', error);
      const errorMsg = `게시글 등록 중 오류가 발생했습니다: ${error.message || error}`;
      if (isWeb) {
        window.alert('오류: ' + errorMsg);
      } else {
        Alert.alert('오류', errorMsg);
      }
    } finally {
      setUploading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => drawerNavigation?.openDrawer()}
          style={styles.menuButton}
        >
          <Text style={styles.menuIcon}>☰</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>새 하울 작성</Text>
        <TouchableOpacity
          style={[styles.submitButton, uploading && styles.submitButtonDisabled]}
          onPress={handleSubmit}
          disabled={uploading}
        >
          {uploading ? (
            <ActivityIndicator size="small" color={colors.background.card} />
          ) : (
            <Text style={styles.submitButtonText}>등록</Text>
          )}
        </TouchableOpacity>
      </View>

      <ScrollView 
        style={styles.scrollView} 
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.titleSection}>
          <TextInput
            style={styles.titleInput}
            placeholder="제목을 입력하세요..."
            placeholderTextColor={colors.text.secondary}
            value={title}
            onChangeText={setTitle}
            maxLength={100}
          />
          <Text style={styles.charCount}>
            {title.length} / 100
          </Text>
        </View>
        <View style={styles.contentSection}>
          <TextInput
            style={styles.contentInput}
            placeholder="오늘의 하울을 공유해보세요..."
            placeholderTextColor={colors.text.disabled}
            value={content}
            onChangeText={setContent}
            multiline
            textAlignVertical="top"
            maxLength={2000}
          />
          <Text style={styles.charCount}>
            {content.length} / 2000
          </Text>
        </View>

        <View style={styles.imageSection}>
          <TouchableOpacity
            style={[
              styles.addImageButton,
              images.length >= MAX_IMAGES && styles.addImageButtonDisabled,
            ]}
            onPress={pickImage}
            disabled={images.length >= MAX_IMAGES}
          >
            <Text style={styles.addImageButtonText}>
              + 사진 추가 ({images.length}/{MAX_IMAGES})
            </Text>
          </TouchableOpacity>

          {images.length > 0 && (
            <View style={styles.imageGrid}>
              {images.map((uri, index) => (
                <View key={index} style={styles.imageWrapper}>
                  <Image source={{ uri }} style={styles.image} />
                  <TouchableOpacity
                    style={styles.removeImageButton}
                    onPress={() => removeImage(index)}
                  >
                    <Text style={styles.removeImageButtonText}>×</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          )}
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
    flex: 1,
    textAlign: 'center',
  },
  submitButton: {
    backgroundColor: colors.button.primary, // 톤 다운된 눈에 띄는 색상
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: layout.borderRadiusSmall,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: colors.text.primary, // 화이트톤으로 변경
    fontSize: 14,
    fontWeight: '600',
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
  titleSection: {
    marginBottom: spacing.md,
  },
  titleInput: {
    ...typography.h3,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border.main,
    borderRadius: layout.borderRadiusSmall,
    marginBottom: spacing.xs,
    backgroundColor: colors.background.card,
    color: colors.text.primary,
  },
  contentSection: {
    marginBottom: spacing.lg,
  },
  contentInput: {
    minHeight: 200,
    ...typography.body,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border.main,
    borderRadius: layout.borderRadiusSmall,
    marginBottom: spacing.sm,
    backgroundColor: colors.background.card,
    color: colors.text.primary,
  },
  charCount: {
    ...typography.caption,
    color: colors.text.light,
    textAlign: 'right',
  },
  imageSection: {
    marginBottom: spacing.lg,
  },
  addImageButton: {
    borderWidth: 2,
    borderColor: colors.border.main,
    borderStyle: 'dashed',
    borderRadius: layout.borderRadiusSmall,
    padding: spacing.lg,
    alignItems: 'center',
    marginBottom: spacing.md,
    backgroundColor: colors.background.card,
  },
  addImageButtonDisabled: {
    opacity: 0.5,
  },
  addImageButtonText: {
    ...typography.body,
    color: colors.text.secondary,
  },
  imageGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  imageWrapper: {
    width: '30%',
    aspectRatio: 1,
    position: 'relative',
  },
  image: {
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
    backgroundColor: colors.error,
    justifyContent: 'center',
    alignItems: 'center',
  },
  removeImageButtonText: {
    color: colors.background.card,
    fontSize: 18,
    fontWeight: 'bold',
    lineHeight: 20,
  },
});
