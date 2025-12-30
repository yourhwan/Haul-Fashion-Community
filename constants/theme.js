// 블랙 베이스 + 화이트/그레이 다크 모드 테마 (감각적이고 모던한 느낌)
export const colors = {
  // 블랙/다크 그레이 톤
  black: {
    pure: '#000000',       // 순수 블랙
    darkest: '#0A0A0A',    // 거의 블랙 (메인 배경)
    dark: '#121212',       // 다크 그레이 (보조 배경)
    medium: '#1A1A1A',     // 미디엄 다크
  },
  // 그레이 톤
  gray: {
    darkest: '#1E1E1E',    // 다크 그레이 (카드 배경)
    dark: '#252525',       // 다크 그레이 (보조 카드)
    medium: '#404040',     // 미디엄 그레이 (버튼 배경 - 감각적)
    light: '#525252',      // 라이트 그레이 (보더)
    lighter: '#6B6B6B',    // 더 밝은 그레이
  },
  // 배경색 (블랙 베이스)
  background: {
    primary: '#0A0A0A',    // 메인 배경 (거의 블랙)
    secondary: '#121212',  // 보조 배경 (다크 그레이)
    card: '#1E1E1E',       // 카드 배경 (감각적인 다크 그레이)
  },
  // 텍스트 (화이트/밝은 그레이 - 높은 대비)
  text: {
    primary: '#FFFFFF',    // 순수 화이트 (메인 텍스트 - 최고 가독성)
    secondary: '#E5E5E5',  // 밝은 그레이 (보조 텍스트)
    light: '#CCCCCC',      // 라이트 그레이 (라이트 텍스트)
    disabled: '#888888',   // 비활성 텍스트
  },
  // 액센트 (화이트/은은한 포인트)
  accent: {
    primary: '#FFFFFF',    // 순수 화이트 (메인 액센트)
    secondary: '#E5E5E5',  // 밝은 그레이 (보조 액센트)
    highlight: '#F5F5F5',  // 하이라이트 화이트
    subtle: '#9CA3AF',     // 은은한 그레이 액센트
  },
  // 경계선 (그레이 톤)
  border: {
    light: '#1E1E1E',      // 라이트 보더
    main: '#2A2A2A',       // 메인 보더
    dark: '#404040',       // 다크 보더
  },
  // 상태
  error: '#EF4444',       // 밝은 레드 (에러)
  success: '#10B981',     // 밝은 그린 (성공)
  warning: '#F59E0B',     // 밝은 오렌지 (경고)
  // 버튼 (톤 다운된 눈에 띄는 색상)
  button: {
    primary: '#9D7A5A',   // 따뜻한 브라운 (등록 버튼용 - 다크 모드와 어울림)
    primaryHover: '#B8956A', // 조금 더 밝은 브라운 (호버 효과용)
  },
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const layout = {
  containerPadding: 20,
  maxWidth: 800, // 웹에서 최대 너비 제한
  cardPadding: 16,
  borderRadius: 12,
  borderRadiusSmall: 8,
};

export const typography = {
  h1: {
    fontSize: 32,
    fontWeight: '700',
    color: colors.text.primary,
  },
  h2: {
    fontSize: 24,
    fontWeight: '600',
    color: colors.text.primary,
  },
  h3: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.text.primary,
  },
  body: {
    fontSize: 16,
    lineHeight: 24,
    color: colors.text.primary,
  },
  bodySmall: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.text.primary, // 보조 텍스트도 밝게
  },
  caption: {
    fontSize: 12,
    lineHeight: 16,
    color: colors.text.secondary, // 캡션도 더 밝게
  },
};
