# PACE 프로젝트 리포트

이 문서는 PACE (구 TimeRight) 프로젝트의 기술적 분석, 아키텍처, 코드 품질, 그리고 디자인 마이그레이션 내용을 종합한 리포트입니다.

## 📋 목차
1. [프로젝트 개요 및 분석](#1-프로젝트-개요-및-분석)
2. [시스템 아키텍처](#2-시스템-아키텍처)
3. [코드 품질 분석](#3-코드-품질-분석)
4. [네이티브 앱 검증](#4-네이티브-앱-검증)
5. [디자인 마이그레이션](#5-디자인-마이그레이션)

---

## 1. 프로젝트 개요 및 분석

### 🎯 목표
실시간 대중교통 알림 앱. 버스를 놓치지 않도록 "지금 뛰어!"와 같은 직관적인 행동 지침을 제공합니다.

### 🛠️ 기술 스택
*   **Framework**: React Native + Expo
*   **Language**: TypeScript
*   **State Management**: Zustand
*   **Location**: expo-location (GPS)
*   **Notifications**: expo-notifications
*   **Maps**: react-native-maps (Google Maps / Kakao Maps)

### 🐛 초기 문제점 및 개선
1.  **순환 참조**: `NavigationService`와 `useStore` 간의 순환 참조 해결.
2.  **권한 처리**: 알림/위치 권한 거부 시 UI 피드백 추가.
3.  **배터리 최적화**: 상황(정지/이동/차량)에 따른 적응형 GPS 정확도 조절 구현.
4.  **타입 안정성**: `NodeJS.Timeout` 등 웹 전용 타입을 React Native 호환 타입으로 교체.

---

## 2. 시스템 아키텍처

### 🏗️ 전체 구조

```
[UI Layer] <-> [State Layer (Zustand)] <-> [Business Logic Layer] <-> [Service Layer]
```

### 🧠 핵심 알고리즘

#### 행동 결정 엔진 (Decision Engine)
사용자의 위치, 보행 속도, 버스 도착 시간을 분석하여 행동을 결정합니다.

*   **입력**: 거리, 남은 시간, 신호등 대기 시간
*   **출력**:
    *   `RUN` (30초 미만 여유): 긴급 알림 + 진동
    *   `WALK_FAST` (60초 미만 여유): 경고 알림
    *   `WALK_NORMAL`: 일반 안내

#### GPS 최적화
*   **STOPPED**: 1km/h 미만, 60초 간격 폴링
*   **WALKING**: 1-5km/h, 5초 간격 폴링
*   **RUNNING**: 5-10km/h, 2초 간격 폴링

---

## 3. 코드 품질 분석

### 📊 평가 (85/100)

*   **아키텍처 (95/100)**: Clean Architecture 적용, 관심사 분리 명확.
*   **TypeScript (90/100)**: 엄격한 타입 시스템 적용.
*   **알고리즘 (95/100)**: 명확하고 효율적인 결정 로직.
*   **테스트 (0/100)**: 현재 테스트 코드 부재 (향후 과제).

### ✅ 개선된 점
*   **Linting**: ESLint + Prettier 설정 완료.
*   **에러 처리**: API 실패 시 Mock 데이터 폴백 및 에러 로깅 강화.

---

## 4. 네이티브 앱 검증

### 📱 React Native = Native
PACE는 웹앱이 아닌 **완전한 네이티브 앱**입니다.

*   **증거 1**: `expo-location`은 iOS의 `CoreLocation`, Android의 `LocationManager`를 직접 사용합니다.
*   **증거 2**: 빌드 결과물은 `.ipa` (iOS), `.apk` (Android) 바이너리입니다.
*   **증거 3**: 백그라운드 위치 추적 및 푸시 알림 등 네이티브 전용 기능을 사용합니다.

---

## 5. 디자인 마이그레이션

### 🎨 주요 변경 사항
*   **ActionAlert**: 긴급/경고/정보 상황에 따른 애니메이션 알림 컴포넌트.
*   **OnboardingSpeed**: 사용자 보행 속도 측정 인터랙티브 UI.
*   **NavigationView**: 실시간 경로 안내 및 잠금화면 알림(Live Activity 스타일) 구현.
*   **WeatherService**: OpenWeather API 연동으로 경로 카드에 날씨 정보 표시.

### 🚀 테스트 시나리오
1.  **온보딩**: 앱 최초 실행 시 보행 속도 측정 플로우 확인.
2.  **검색**: 최근 검색 기록 및 즐겨찾기 기능 확인.
3.  **네비게이션**: 경로 선택 후 모의 주행 시 알림 및 진행률 표시 확인.
