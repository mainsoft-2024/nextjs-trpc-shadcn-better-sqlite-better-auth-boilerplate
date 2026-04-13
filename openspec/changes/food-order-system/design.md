## Context

React Router v7 + Vite + Drizzle ORM + SQLite 기반 프로젝트. 기존에 user/session/account 인증 스키마와 todo 테이블이 존재. shadcn/ui 컴포넌트 라이브러리 사용 중. 식당/카페 매장 내 테이블 주문 대리 시스템을 신규 구축한다.

## Goals / Non-Goals

**Goals:**
- 관리자가 메뉴(이미지 포함)와 테이블을 관리할 수 있는 어드민 화면
- 고객이 테이블별 URL로 접근하여 메뉴를 보고 주문을 제출하는 화면 (인증 불필요)
- 관리자/주방이 실시간으로 주문을 확인하고 상태를 변경하는 대시보드
- 모바일 우선 반응형 디자인 (고객 화면)

**Non-Goals:**
- 온라인 결제 연동 (결제는 카운터에서 처리)
- 재고 관리
- 고객 계정/회원가입
- 다국어 지원

## Decisions

### 1. DB 스키마 (Drizzle + SQLite)
기존 schema.ts에 4개 테이블 추가:
- `menu_categories`: id, name, sortOrder
- `menu_items`: id, categoryId, name, description, price, imagePath, isAvailable, sortOrder
- `tables`: id, name(테이블 번호/이름), accessCode(고유 접근 코드)
- `orders`: id, tableId, status(pending/preparing/ready/completed/cancelled), totalAmount, createdAt
- `order_items`: id, orderId, menuItemId, quantity, unitPrice, note

**Rationale**: SQLite 단일 파일 DB로 별도 서버 불필요. 소규모 매장에 적합.

### 2. 이미지 업로드
public/uploads/menu/ 디렉토리에 저장. multer 같은 미들웨어 대신 React Router action에서 FormData 처리.

**Rationale**: 외부 스토리지(S3 등) 없이 단순하게 시작. 소규모 매장(10~30 메뉴)이므로 충분.

### 3. 고객 접근 방식
URL 패턴: `/order/:tableCode` — tableCode는 테이블별 고유 코드(UUID 단축). 인증 없이 접근 가능.

**Rationale**: QR코드에 URL을 담으면 고객이 스캔만으로 바로 메뉴판에 접근 가능.

### 4. 실시간 주문 업데이트
주문 대시보드에서 polling(5초 간격)으로 새 주문 확인.

**Rationale**: SSE/WebSocket 대비 구현 단순. 소규모 매장이면 polling으로 충분.

### 5. 라우트 구조
- `/admin/menu` — 메뉴 관리 (CRUD)
- `/admin/tables` — 테이블 관리
- `/admin/orders` — 주문 대시보드
- `/order/:tableCode` — 고객 메뉴판 + 장바구니 + 주문 제출

관리자 라우트는 기존 인증(better-auth) 활용. 고객 라우트는 인증 불필요.

## Risks / Trade-offs

- [Polling 지연] → 5초 간격이면 주문 후 최대 5초 대기. 실사용 시 문제되면 SSE로 전환 가능.
- [이미지 로컬 저장] → 서버 이전 시 이미지도 함께 이동 필요. 매장 1곳이면 문제 없음.
- [SQLite 동시성] → WAL 모드 사용 중이므로 소규모 동시 접속에 충분. 대규모 확장 시 PostgreSQL 전환 고려.