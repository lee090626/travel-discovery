# Glossary

## 장소 (place)

한국관광공사 TourAPI의 관광지·문화시설·여행코스·음식점·행사 하나. `contentid`가 장소 id이고 페이지 주소는 `/places/{id}`이다. 코드에서는 `TravelItem`이다.

## 스냅샷 (snapshot)

`data/kto-snapshot.json`. 빌드는 TourAPI를 직접 부르지 않고 이 파일만 읽는다. `scripts/fetch-travel-data.mjs`가 매일 03:00 KST(GitHub Actions)에 갱신한다.

- `regions`: 지역 코드별 목록 레코드. 목록 API 응답이라 설명(overview)이 없다.
- `details`: 장소 id별 상세 레코드(overview, homepage, tel, 위치).
- 위치: `mapx`/`mapy`(경도/위도)와 법정동 시군구 코드(`lDongRegnCd` + `lDongSignguCd`). 목록과 상세 양쪽에서 받고, 목록 값이 우선이다. 코드에서는 `TravelItem.location`, `TravelItem.sigunguCode`.

## 장소 생명주기

장소의 상태는 어디에도 필드로 저장되지 않는다. 스냅샷의 내용과 빌드 시점의 날짜로 정해진다.

```
목록에 등장 ──▶ 상세 대기 ──▶ 상세 수집됨 ─┬─ 설명 있음 ──▶ 공개
                  ▲                        └─ 설명 없음 ──▶ 숨김
                  └── modifiedtime이 바뀌면 다시 대기
```

| 상태 | 조건 | 결과 |
|---|---|---|
| 상세 대기 | `details`에 없거나 `modifiedtime`이 목록과 다름 | 한 번 실행에 최대 `DETAIL_LIMIT`(기본 900)곳만 수집된다. 이미 받아 둔 상세가 있으면 갱신 전까지 그 내용으로 공개를 유지한다. |
| 공개 | 상세에 설명이 있고 테마를 판정할 수 있음 | 페이지와 사이트맵에 포함된다. |
| 숨김 | 설명이 없음 | 페이지를 만들지 않는다(얇은 페이지는 색인 가치가 없어서). |
| 목록에서 빠짐 | 목록 API 응답에 없음 | 이전 스냅샷에서 유지한다. 목록 API가 매번 다른 범위를 돌려주기 때문이다. 행사도 유지한다. |
| 행사 종료 | 행사(`contenttypeid` 15)이고 종료일이 빌드일 이전 | 페이지는 noindex로 남고 목록과 사이트맵에서 빠진다. 그래서 데이터가 그대로여도 매일 재배포한다. |

행사는 `searchFestival2`로 전국을 한 번에 받는다. 이 API는 `areaCode` 필터에 0건을 돌려주고 `areacode`도 비워 보내므로, 법정동 시도 코드 `lDongRegnCd`를 지역 코드로 바꿔 지역에 넣는다(`LDONG_TO_AREA`, `scripts/fetch-travel-data.mjs`). `/events`는 빌드일(KST) 기준 이번 주말(토·일)에 열리는 행사와 30일 안에 시작하는 행사를 보여 준다. `/events/YYYY-MM`은 빌드일이 속한 달부터 세 달 동안, 그 달에 열리고 아직 끝나지 않은 행사를 지역별로 보여 준다. 행사가 `MIN_LISTED`(2) 미만인 달은 만들지 않는다.

상세 대기와 숨김은 겉보기에 똑같이 페이지가 없다. 어느 쪽인지는 데이터 수집 로그의 `status` 줄로 구분한다.

## 노출 기준

| 대상 | 기준 | 정의 위치 |
|---|---|---|
| 테마 목록 페이지(전국, 지역별) | 장소 2곳 이상 | `MIN_LISTED`, `getListedThemes` (`lib/travel.ts`) |
| 여행지 모음(컬렉션) | 스냅샷에 남은 장소 3곳 이상 | `collections` (`components/pages-ko.tsx`) |

페이지, 내비게이션, 사이트맵, `llms.txt`는 같은 목록을 써서 서로 어긋나지 않게 한다.

## 페이지 목록 (page registry)

사이트의 모든 화면은 `Page` 하나(`components/page.tsx`)이고, `components/pages-ko.tsx`의 `koreanPages`와 `components/pages-en.tsx`의 `englishPages`에 모인다. 주소, 메타데이터, 사이트맵, 구조화 데이터가 모두 여기서 나온다. 라우트 파일은 언어마다 하나(`[[...path]]/page.tsx`)뿐이라, 새 페이지는 이 목록에 더한다. 지역 이름과 제휴 주소는 `data/regions.json`에 둔다.

목록이 휴대폰 첫 화면에서 바로 보여야 한다. 그래서 제목 아래(`lead`)에는 한두 줄만 두고, 긴 설명(`about`)은 목록 아래에 둔다. 장소 페이지에서 바로 이어지는 일(길찾기, 전화, 홈페이지, 근처, 숙소 광고)은 `placePage`의 버튼 줄에 모은다. 검색창의 바로 가기는 `suggestions`(`/suggest.json`)에서 나온다.

매일 갱신이 끝나면 `scripts/notify-indexnow.mjs`가 배포 전후의 사이트맵을 비교해 바뀐 주소만 IndexNow(네이버, Bing 등)에 알린다. 사이트 주소를 바꾸면 `.github/workflows/refresh-travel-data.yml`의 `SITE_URL`도 바꾼다.

## 여행지 모음 (collection)

직접 고른 장소 묶음. 소개 글(`intro`)과 팁(`tip`)을 직접 써서 이 사이트만의 내용을 담는다. 정의는 `data/collections.json`.

## 영문판 (English edition)

`/en` 아래 페이지. 한국어 장소를 전부 번역하지 않고, 영문 제목과 설명이 둘 다 있는 장소만 페이지로 만든다. 정의는 `lib/en-travel.ts`.

- `data/kto-snapshot-en.json`: TourAPI 영문 서비스(EngService2) 수집본. `scripts/fetch-english-data.mjs`가 매일 갱신하며, 실패하면 이전 파일을 그대로 둔다. 최대 3,000곳(배포 파일 수 한도 때문), 한국어 짝이 없는 장소는 지역마다 최대 200곳(목록 페이지 크기 때문).
- `data/en-curated.json`: 한국어 스냅샷의 사실만 직접 옮긴 소수. 수집본에 같은 장소가 있으면 수집본이 우선한다. 행사는 `eventStart`가 한국어 스냅샷의 시작일과 다르면(다음 회차로 바뀌면) 글을 빼고 noindex로 남긴다.
- 짝: 영문 제목의 괄호 속 한국어 이름과 좌표(3km 이내)로 한국어 장소와 잇는다. 짝이 있으면 날짜·사진·위치는 한국어 스냅샷 값을 쓴다. 짝이 없는 장소의 주소는 `/en/places/e{영문 contentid}`이고, 나중에 짝을 찾아도 바뀌지 않는다(`pageId`).

| 상태 | 조건 | 결과 |
|---|---|---|
| 색인 | 주소가 있고 설명이 120자 이상이며 끝나지 않음 | 목록, 사이트맵, hreflang에 포함 |
| noindex | 끝난 행사, 주소가 없거나 설명이 짧은 장소 | 페이지는 남고 목록, 사이트맵, hreflang에서 빠짐 |
| 없음 | 영문 제목이나 설명이 없음 | 페이지를 만들지 않음 |
| 지역·테마 목록 | 색인되는 장소 3곳 이상 | 미만이면 만들지 않음 |

## 영문판 제휴 링크

`lib/affiliate.ts`의 `englishOffers`가 페이지마다 최대 두 개를 고른다. 제휴 승인 뒤 빌드 환경변수만 넣으면 된다: `AFFILIATE_AGODA`, `AFFILIATE_TRIPCOM`, `AFFILIATE_KLOOK`(형식은 파일 주석), `EN_TOURS_PARTNER=klook`, `EN_AFFILIATES=off`. 클릭 기록은 `components/widgets.tsx`의 `AffiliateOfferLink` 한 곳에서 내보낸다.
