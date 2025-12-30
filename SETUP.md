# Firebase 설정 가이드

## 1. Firebase 프로젝트 생성

1. [Firebase Console](https://console.firebase.google.com/) 접속
2. 프로젝트 생성
3. 웹 앱 추가하여 설정 정보 확인

## 2. Authentication 설정

- Authentication > Sign-in method > 이메일/비밀번호 활성화

## 3. Firestore Database 설정

- Firestore Database 생성
- Rules 탭에서 `firestore.rules` 파일 내용 복사하여 배포

## 4. Storage 설정

- Storage 생성
- Rules 탭에서 `storage.rules` 파일 내용 복사하여 배포

## 5. 환경 설정

`firebase/config.js` 파일에 Firebase 설정 정보 입력:

```javascript
const firebaseConfig = {
  apiKey: "...",
  authDomain: "...",
  projectId: "...",
  storageBucket: "...",
  messagingSenderId: "...",
  appId: "..."
};
```

또는 `.env` 파일 생성:

```env
EXPO_PUBLIC_FIREBASE_API_KEY=...
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=...
EXPO_PUBLIC_FIREBASE_PROJECT_ID=...
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=...
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...
EXPO_PUBLIC_FIREBASE_APP_ID=...
```

## 완료

설정 완료 후 `npm start`로 앱을 실행하세요.
