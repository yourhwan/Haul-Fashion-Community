# Haul - 패션 하울 커뮤니티

React Native + Expo + Firebase 기반의 패션 하울 커뮤니티 앱입니다.

## 주요 기능

- ✅ 회원가입/로그인/로그아웃 (실시간 이메일/닉네임 중복 검사)
- ✅ 게시글 작성/수정/삭제 (이미지 최대 5장)
- ✅ 댓글/대댓글 작성/삭제
- ✅ 프로필 (내가 작성한 글, 내가 댓글을 작성한 글)
- ✅ 무한 스크롤 게시글 목록

## 기술 스택

- **React Native** + **Expo** (~54.0)
- **Firebase** (Auth, Firestore, Storage)
- **React Navigation** (Drawer, Stack)

## 시작하기

```bash
# 의존성 설치
npm install

# 개발 서버 시작
npm start

# 웹 실행
npm run web
```

## Firebase 설정

1. Firebase Console에서 프로젝트 생성
2. Authentication > 이메일/비밀번호 활성화
3. Firestore Database 생성
4. Storage 생성
5. `firestore.rules`와 `storage.rules` 파일 내용을 Firebase Console에 배포
6. Firebase 설정 정보를 `firebase/config.js`에 입력

## 프로젝트 구조

```
HaulHub/
├── components/          # 재사용 컴포넌트
├── constants/          # 테마, 스타일
├── firebase/           # Firebase 설정
├── navigation/         # 네비게이션
├── screens/            # 화면 컴포넌트
│   ├── auth/          # 로그인/회원가입
│   ├── home/          # 홈
│   ├── post/          # 게시글 작성/상세
│   └── profile/       # 프로필
├── services/           # 비즈니스 로직
└── firestore.rules    # Firestore 보안 규칙
```

## 라이선스

MIT
