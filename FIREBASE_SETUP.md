# Firebase 연동 상세 가이드

이 문서는 HaulHub 프로젝트를 Firebase와 연동하는 방법을 단계별로 상세히 설명합니다.

## 목차
1. [Firebase 프로젝트 생성](#1-firebase-프로젝트-생성)
2. [Authentication 설정](#2-authentication-설정)
3. [Firestore Database 설정](#3-firestore-database-설정)
4. [Storage 설정](#4-storage-설정)
5. [웹 앱 등록 및 설정 정보 가져오기](#5-웹-앱-등록-및-설정-정보-가져오기)
6. [환경 변수 설정](#6-환경-변수-설정)
7. [보안 규칙 배포](#7-보안-규칙-배포)
8. [연동 테스트](#8-연동-테스트)
9. [문제 해결](#9-문제-해결)

---

## 1. Firebase 프로젝트 생성

### 1.1 Firebase Console 접속
1. 웹 브라우저에서 [Firebase Console](https://console.firebase.google.com/) 접속
2. Google 계정으로 로그인

### 1.2 새 프로젝트 추가
1. "프로젝트 추가" 또는 "Add project" 버튼 클릭
2. 프로젝트 이름 입력 (예: `HaulHub` 또는 `haulhub-dev`)
3. "계속" 또는 "Continue" 클릭

### 1.3 Google Analytics 설정 (선택사항)
- Google Analytics 사용 여부 선택
- 사용하지 않으려면 "이 프로젝트에 Google Analytics 사용 설정 안 함" 선택
- "프로젝트 만들기" 클릭

### 1.4 프로젝트 생성 완료
- 프로젝트 생성이 완료되면 "계속" 클릭하여 Firebase Console로 이동

---

## 2. Authentication 설정

### 2.1 Authentication 활성화
1. Firebase Console 왼쪽 메뉴에서 **"Authentication"** 클릭
2. "시작하기" 또는 "Get started" 버튼 클릭

### 2.2 이메일/비밀번호 인증 활성화
1. "Sign-in method" 탭 클릭
2. "이메일/비밀번호" 또는 "Email/Password" 클릭
3. 첫 번째 토글(이메일/비밀번호)을 **ON**으로 설정
4. 두 번째 토글(이메일 링크)은 선택사항 (필요시 ON)
5. "저장" 또는 "Save" 클릭

### 2.3 인증 도메인 확인 (웹용)
1. "Settings" 탭 클릭
2. "승인된 도메인" 섹션에서 다음 도메인들이 자동으로 추가되어 있는지 확인:
   - `localhost` (개발용)
   - 프로젝트의 기본 도메인

---

## 3. Firestore Database 설정

### 3.1 Firestore Database 생성
1. Firebase Console 왼쪽 메뉴에서 **"Firestore Database"** 클릭
2. "데이터베이스 만들기" 또는 "Create database" 클릭

### 3.2 보안 규칙 모드 선택

#### 개발 단계 (테스트 모드)
- **"테스트 모드에서 시작"** 선택
- ⚠️ **주의**: 30일 후 자동으로 만료되며, 모든 읽기/쓰기가 거부됩니다
- 개발 중에만 사용하고, 프로덕션에서는 보안 규칙을 반드시 설정하세요

#### 프로덕션 (권장)
- **"프로덕션 모드에서 시작"** 선택
- 이후 [보안 규칙 배포](#7-보안-규칙-배포) 단계에서 규칙을 설정합니다

### 3.3 위치 선택
1. 데이터베이스 위치 선택
   - **권장**: 가장 가까운 리전 선택 (예: `asia-northeast3` - 서울)
   - 위치는 나중에 변경할 수 없으므로 신중하게 선택하세요
2. "사용 설정" 또는 "Enable" 클릭

### 3.4 데이터베이스 생성 완료
- 데이터베이스 생성이 완료되면 Firestore Console로 이동됩니다

---

## 4. Storage 설정

### 4.1 Storage 활성화
1. Firebase Console 왼쪽 메뉴에서 **"Storage"** 클릭
2. "시작하기" 또는 "Get started" 버튼 클릭

### 4.2 보안 규칙 모드 선택
- Firestore와 동일하게 선택 (개발 중이면 테스트 모드, 프로덕션은 프로덕션 모드)

### 4.3 위치 선택
1. Storage 위치 선택
   - **권장**: Firestore와 동일한 리전 선택
2. "완료" 또는 "Done" 클릭

---

## 5. 웹 앱 등록 및 설정 정보 가져오기

### 5.1 웹 앱 추가
1. Firebase Console 홈에서 **웹 아이콘(`</>`) 클릭**
2. 앱 닉네임 입력 (예: `HaulHub Web`)
3. "Firebase Hosting도 설정" 체크박스는 선택하지 않아도 됩니다
4. "앱 등록" 또는 "Register app" 클릭

### 5.2 Firebase 설정 정보 복사
다음과 같은 설정 정보가 표시됩니다:

```javascript
const firebaseConfig = {
  apiKey: "AIzaSyXXXXXXXXXXXXXXXXXXXXXXXXXXXXX",
  authDomain: "your-project.firebaseapp.com",
  projectId: "your-project-id",
  storageBucket: "your-project.appspot.com",
  messagingSenderId: "123456789012",
  appId: "1:123456789012:web:abcdef1234567890"
};
```

**중요**: 이 정보를 복사해두세요. 다음 단계에서 사용합니다.

### 5.3 SDK 추가 (선택사항)
- "다음" 또는 "Continue to console" 클릭하여 완료
- Firebase SDK는 이미 프로젝트에 설치되어 있으므로 추가 작업 불필요

---

## 6. 환경 변수 설정

### 6.1 .env 파일 생성
프로젝트 루트 디렉토리(`/Users/yunhwan/HaulHub/`)에 `.env` 파일을 생성합니다.

### 6.2 환경 변수 입력
`.env` 파일에 다음 내용을 입력하세요. 위에서 복사한 Firebase 설정 정보를 사용합니다:

```env
EXPO_PUBLIC_FIREBASE_API_KEY=AIzaSyXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
EXPO_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=123456789012
EXPO_PUBLIC_FIREBASE_APP_ID=1:123456789012:web:abcdef1234567890
```

### 6.3 .env 파일 보안 확인
- `.env` 파일은 `.gitignore`에 포함되어 있어 Git에 커밋되지 않습니다
- 공개 저장소에 업로드하지 마세요

### 6.4 대안: config.js 직접 수정
환경 변수를 사용하지 않으려면 `firebase/config.js` 파일을 직접 수정할 수 있습니다:

```javascript
const firebaseConfig = {
  apiKey: "AIzaSyXXXXXXXXXXXXXXXXXXXXXXXXXXXXX",
  authDomain: "your-project.firebaseapp.com",
  projectId: "your-project-id",
  storageBucket: "your-project.appspot.com",
  messagingSenderId: "123456789012",
  appId: "1:123456789012:web:abcdef1234567890"
};
```

⚠️ **주의**: 이 방법은 보안상 권장되지 않습니다. 프로덕션에서는 반드시 환경 변수를 사용하세요.

---

## 7. 보안 규칙 배포

### 7.1 Firestore Security Rules 배포

1. Firebase Console에서 **"Firestore Database"** > **"Rules"** 탭 클릭
2. 프로젝트의 `firestore.rules` 파일 내용을 복사
3. Rules 편집기에 붙여넣기
4. "게시" 또는 "Publish" 버튼 클릭

**현재 Firestore Rules 요약:**
- `users`: 모든 사용자 읽기 가능, 본인만 생성/수정/삭제
- `posts`: 삭제되지 않은 게시글은 모두 읽기 가능, 로그인한 사용자만 생성, 작성자만 수정
- `comments`: 삭제되지 않은 댓글은 모두 읽기 가능, 로그인한 사용자만 생성, 작성자만 수정

### 7.2 Storage Security Rules 배포

1. Firebase Console에서 **"Storage"** > **"Rules"** 탭 클릭
2. 프로젝트의 `storage.rules` 파일 내용을 복사
3. Rules 편집기에 붙여넣기
4. "게시" 또는 "Publish" 버튼 클릭

**현재 Storage Rules 요약:**
- `images/{userId}/{postId}/{filename}`: 모든 사용자 읽기 가능, 본인만 업로드/삭제
- 파일 크기 제한: 10MB
- 이미지 파일만 업로드 가능

---

## 8. 연동 테스트

### 8.1 개발 서버 시작

#### 기본 실행
```bash
npm start
```

#### 웹에서 실행
웹에서 실행하기 전에 필요한 의존성을 먼저 설치해야 합니다:

```bash
npx expo install react-dom react-native-web
```

설치 후 웹에서 실행:
```bash
npm run web
```

⚠️ **참고**: 웹 실행 시 `react-dom`과 `react-native-web`이 필요합니다. 오류가 발생하면 위 명령어로 설치하세요.

### 8.2 인증 테스트
1. 앱에서 회원가입 시도
2. Firebase Console > Authentication > Users에서 사용자가 생성되었는지 확인
3. Firestore Database > Data에서 `users` 컬렉션에 사용자 정보가 저장되었는지 확인

### 8.3 Firestore 테스트
1. 게시글 작성 시도
2. Firestore Database > Data에서 `posts` 컬렉션에 게시글이 생성되었는지 확인
3. 게시글 목록이 정상적으로 표시되는지 확인

### 8.4 Storage 테스트
1. 이미지가 포함된 게시글 작성
2. Firebase Console > Storage에서 이미지가 업로드되었는지 확인
3. 게시글 상세 화면에서 이미지가 정상적으로 표시되는지 확인

### 8.5 댓글 테스트
1. 게시글에 댓글 작성
2. Firestore Database > Data에서 `comments` 컬렉션에 댓글이 생성되었는지 확인
3. 대댓글 작성 테스트

---

## 9. 문제 해결

### 9.1 인증 오류

**문제**: "Firebase: Error (auth/configuration-not-found)"
- **원인**: Firebase 설정 정보가 올바르지 않음
- **해결**: 
  1. `.env` 파일의 값이 올바른지 확인
  2. `firebase/config.js`에서 환경 변수가 제대로 로드되는지 확인
  3. 앱을 재시작 (`npm start`)

**문제**: "Firebase: Error (auth/email-already-in-use)"
- **원인**: 이미 등록된 이메일
- **해결**: 다른 이메일 사용 또는 Firebase Console에서 기존 사용자 삭제

**문제**: "Firebase: Error (auth/weak-password)"
- **원인**: 비밀번호가 너무 짧음 (최소 6자)
- **해결**: 6자 이상의 비밀번호 사용

### 9.2 Firestore 오류

**문제**: "Missing or insufficient permissions"
- **원인**: Firestore Security Rules가 올바르게 배포되지 않음
- **해결**:
  1. Firebase Console > Firestore Database > Rules에서 규칙 확인
  2. "게시" 버튼을 클릭하여 규칙 배포
  3. 테스트 모드인 경우 30일 제한 확인

**문제**: "The query requires an index"
- **원인**: 복합 쿼리를 위한 인덱스가 없음
- **해결**:
  1. 오류 메시지에 표시된 링크 클릭
  2. Firebase Console에서 인덱스 자동 생성
  3. 또는 Firestore Console > Indexes에서 수동 생성:
     - Collection: `comments`
     - Fields: `postId` (Ascending), `isDeleted` (Ascending), `createdAt` (Ascending)

### 9.3 Storage 오류

**문제**: "User does not have permission to access this object"
- **원인**: Storage Security Rules가 올바르게 배포되지 않음
- **해결**:
  1. Firebase Console > Storage > Rules에서 규칙 확인
  2. "게시" 버튼을 클릭하여 규칙 배포

**문제**: "File size exceeds the maximum allowed size"
- **원인**: 파일 크기가 10MB를 초과함
- **해결**: 더 작은 이미지 사용 또는 이미지 압축

### 9.4 환경 변수 오류

**문제**: 환경 변수가 로드되지 않음
- **원인**: Expo에서 환경 변수를 인식하지 못함
- **해결**:
  1. `.env` 파일이 프로젝트 루트에 있는지 확인
  2. 환경 변수 이름이 `EXPO_PUBLIC_`로 시작하는지 확인
  3. 앱을 완전히 재시작 (개발 서버 종료 후 다시 시작)

### 9.5 네트워크 오류

**문제**: "Network request failed"
- **원인**: 인터넷 연결 문제 또는 Firebase 서비스 중단
- **해결**:
  1. 인터넷 연결 확인
  2. [Firebase Status](https://status.firebase.google.com/) 확인
  3. 방화벽이나 프록시 설정 확인

---

## 10. 추가 설정 (선택사항)

### 10.1 Firestore 인덱스 생성
댓글 조회 성능 향상을 위해 인덱스를 생성할 수 있습니다:

1. Firebase Console > Firestore Database > Indexes
2. "인덱스 만들기" 클릭
3. 다음 설정 입력:
   - Collection ID: `comments`
   - Fields:
     - `postId` (Ascending)
     - `isDeleted` (Ascending)
     - `createdAt` (Ascending)
4. "만들기" 클릭

### 10.2 Storage 파일 크기 제한 변경
`storage.rules` 파일에서 파일 크기 제한을 변경할 수 있습니다:

```javascript
// 현재: 10MB
request.resource.size < 10 * 1024 * 1024

// 예: 5MB로 변경
request.resource.size < 5 * 1024 * 1024
```

변경 후 Firebase Console에서 Rules를 다시 배포하세요.

### 10.3 다중 환경 설정
개발/스테이징/프로덕션 환경을 분리하려면:

1. `.env.development`, `.env.staging`, `.env.production` 파일 생성
2. 각각 다른 Firebase 프로젝트 설정 정보 입력
3. 실행 시 환경에 맞는 파일 사용

---

## 11. 보안 체크리스트

연동 완료 후 다음 사항을 확인하세요:

- [ ] `.env` 파일이 `.gitignore`에 포함되어 있는지 확인
- [ ] Firestore Security Rules가 프로덕션 모드로 배포되었는지 확인
- [ ] Storage Security Rules가 프로덕션 모드로 배포되었는지 확인
- [ ] 테스트 모드가 만료되지 않았는지 확인 (30일 제한)
- [ ] Firebase Console에서 사용하지 않는 앱이나 서비스가 활성화되어 있지 않은지 확인
- [ ] API 키가 공개 저장소에 노출되지 않았는지 확인

---

## 12. 참고 자료

- [Firebase 공식 문서](https://firebase.google.com/docs)
- [Firestore 보안 규칙 가이드](https://firebase.google.com/docs/firestore/security/get-started)
- [Storage 보안 규칙 가이드](https://firebase.google.com/docs/storage/security)
- [Expo 환경 변수 가이드](https://docs.expo.dev/guides/environment-variables/)

---

## 도움이 필요하신가요?

문제가 지속되면 다음을 확인하세요:
1. Firebase Console에서 서비스가 모두 활성화되어 있는지
2. 설정 정보가 정확한지
3. 보안 규칙이 올바르게 배포되었는지
4. 네트워크 연결 상태

