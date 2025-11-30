# PACE API 가이드

이 문서는 PACE 프로젝트에서 사용하는 주요 API들의 설정 방법, 사용 가이드, 그리고 선정 배경을 다룹니다.

## 📋 목차
1. [API 선정 배경 (비교 분석)](#1-api-선정-배경-비교-분석)
2. [Google Maps API 설정](#2-google-maps-api-설정)
3. [ODsay API 설정](#3-odsay-api-설정)

---

## 1. API 선정 배경 (비교 분석)

### 🎯 핵심 결론: ODsay API + 공공데이터 API 조합

*   **대중교통 경로 검색**: ODsay API (전국 지원, 무료 1,000 호출/일)
*   **실시간 도착정보**: 공공데이터 API (서울/경기/인천 무료)
*   **지도 표시**: Google Maps SDK (React Native 호환성 우수)

### 🔍 검증 결과 요약

| API | 대중교통 경로 | 실시간 도착 | 가격 | 비고 |
| :--- | :--- | :--- | :--- | :--- |
| **ODsay** | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ | 무료 (1k/일) | **최종 선택** |
| **카카오모빌리티** | ❌ | ❌ | - | 자동차 전용 |
| **네이버 클라우드** | ❌ | ❌ | - | 자동차 전용 |
| **TMAP** | ⭐⭐⭐⭐☆ | ❌ | 무료 (10건/일) | 무료 한도 부족 |
| **공공데이터** | ❌ | ⭐⭐⭐⭐⭐ | 무료 (무제한) | 실시간 정보 보완용 |

### 💰 비용 효율성
*   **Phase 1 (MVP)**: ODsay Free Tier + 공공데이터 = **$0**
*   **Phase 2 (성장기)**: ODsay Pro ($99/월)로 DAU 25,000명까지 커버 가능

---

## 2. Google Maps API 설정

### 🗺️ 설정 단계

1.  **Google Cloud Console 접속**: [console.cloud.google.com](https://console.cloud.google.com)
2.  **프로젝트 생성**: `PACE` (구 TimeRight)
3.  **API 활성화**:
    *   Maps SDK for iOS
    *   Maps SDK for Android
4.  **API 키 생성**: "사용자 인증 정보" → "API 키"

### 📱 앱 적용

`.env` 파일에 키를 추가합니다:

```bash
EXPO_PUBLIC_GOOGLE_MAPS_API_KEY=YOUR_GOOGLE_MAPS_API_KEY_HERE
```

`app.json` (또는 `app.config.ts`) 설정:

```json
{
  "expo": {
    "ios": {
      "config": {
        "googleMapsApiKey": "YOUR_API_KEY_HERE"
      }
    },
    "android": {
      "config": {
        "googleMaps": {
          "apiKey": "YOUR_API_KEY_HERE"
        }
      }
    }
  }
}
```

---

## 3. ODsay API 설정

### 📝 설정 단계

1.  **ODsay Lab 회원가입**: [lab.odsay.com](https://lab.odsay.com/)
2.  **API 키 신청**: 마이페이지 → API 키 발급 (Basic 플랜 선택)
3.  **키 확인**: 승인 후 마이페이지에서 확인

### 🔑 앱 적용

`.env` 파일에 키를 추가합니다:

```bash
EXPO_PUBLIC_ODSAY_API_KEY=your_odsay_api_key_here
```

### 🚀 주요 엔드포인트

**대중교통 경로 검색**
```
GET https://api.odsay.com/v1/api/searchPubTransPath
Params: apiKey, SX, SY, EX, EY, SearchType
```

**버스 노선 정보**
```
GET https://api.odsay.com/v1/api/busLaneInfo
Params: apiKey, busID
```

### ⚠️ 주의사항
*   무료 플랜은 일일 1,000회 호출 제한이 있습니다.
*   앱 내에 캐싱 로직(`TransitAPIService`)이 구현되어 있어 실제 호출 수를 줄입니다.
