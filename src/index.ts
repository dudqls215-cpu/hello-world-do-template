// @ts-nocheck
// 픽셀 RPG 방 서버 v13 — Cloudflare Workers + Durable Objects (무료 플랜)
// (v25, 12-21 렉 줄이기) ?b=1 로 들어온 게임에게 소식을 0.05초씩 묶어 배열로 보냄(걷기 상태는 최신 것만) · hi 에 bt:1 · 몬스터 상태 묶음 이벤트 'mm'(숫자 168개·1400자까지) · 마을(train-2) 정원 24 [임시]
// (v20) 크리스마스 산타 처치: 로비 { t: "xsk" } → 서버 전체 경험치 +50% 1시간, 모두에게 { t: "xsk", u: 끝 시각, n: 잡은 사람 } · hi 에 xsb
// (v26, 12-22) 골렘·세계수 리젠: 처치 5분 뒤 확정
// (v38) 로비 { t: "mc" } → { t: "mc", m: { 맵: 사람 수 }, n: 접속한 사람 수 } — 개발자 전용 '탐험가' 지도 창. 맵은 자기소개 "me" 의 w 에서 기억
// (v23) 로비 { t: "oc" } → { t: "oc", n: 지금 접속한 플레이어 수 } (게임은 개발자 계정만 보여 줌)
// (v22) 몬스터 죽은 시각 기억 → 들어온 사람에게 { t:"mst" } 표, 방이 비어도 5분 기억
// (v21) 지역 맵 몬스터 체력·처치를 서버가 센다: 이벤트 mr·md·mhs → { t:"ms" } (아래 mobMsg·mobHit)
// (v18) v5.00 공유 보스: GET /api/boss/<지역> · POST /api/boss/<지역>/defeat {generation} — 고대 골렘(MapleBelfry)·오염된 세계수(BlightHollow). 방 'boss5' 하나가 모두의 상태를 가짐
// (v32, 12-28 사용자 "NPC한테 말을 걸어서 소환") 공유 보스를 사람이 부름: POST /api/boss/<지역>/summon → { ok, state }. 쓰러진 뒤 5분이 지나야 됨. GET ?v=2(새 게임)는 때가 돼도 저절로 나오지 않고 { ready, wait(남은 ms) } 를 알려 줌.
//      ?v=2 없이 묻는 옛 게임(새로고침 전)에게는 예전처럼 저절로 나타남.
// (v30, 12-27 사용자) 월드 보스가 더 자주: 베일리아 하루 1번 → 6시간 칸(한국 03·09·15·21시) · 에르딘 6시간 → 3시간 칸(한국 0시부터 3시간마다). 게임 v6.13 의 WBSLOT · FBSLOT 과 같은 값이라야 처치가 기록된다 → 둘을 같이 올릴 것
// (v36, 12-31 사용자 "생활직업은 랭킹에 안들어가게") 전투력 순위에 생활직업을 안 받고, 이미 들어간 줄도 안 보여 줌
// (v35, 12-30 사용자 "저장기록으로 채우고 접속할때마다 갱신 · 전투력순위표가 다 보이고 본인 순위도") POST /pow/list {id?,tok?} 순위표 모두 + 내 순위 · /pow/old, /pow/seed 는 개발자 계정만: 옛 저장을 읽고, 게임이 계산한 전투력을 넣음
// (v34, 12-30 사용자 "시상대는 서버 전투력 순위 1,2,3위 캐릭터를 올려줘") 전투력 순위: POST /pow/top {} (로그인 없이) · /pow/put {id,tok,p 전투력,n 이름,c 캐릭터 칸,s 모습} — 로그인 계정만.
//      → { ok, now, top: [[이름, 전투력, 모습]] 많아야 3 }. 계정마다 가장 센 캐릭터 하나. 같은 캐릭터가 다시 알리면 낮아져도 새 값. 개발자 계정(BD_DEV)은 안 넣음 (12-30 사용자: 순위표에 개발자 계정 캐릭터는 들어가면 안 됨)
//      모습 s = { c 직업, a 서 있는 동작, z 크기, l: { 알림 이름: 숫자들 } } = 게임이 같은 방 사람에게 보내는 모습 알림 그대로. 서버는 모양만 검사한다
// (v31, 12-28 사용자) 마을 눈사람 기부: POST /snow/state {id,tok} · /snow/give {id,tok,op,c,n,a} — 로그인 계정만. 거래소처럼 눈송이를 먼저 빼고 op 를 적어 저장한 뒤에만 받고, 같은 op 는 다시 세지 않는다.
//      → { ok, c: 받은 개수(남은 목표까지만), now, to, goals, tot, st: 단계, mine, rank, win: 10단계를 채운 순간의 내 순위(1~3) 또는 0, top: [[이름, 그림, 개수, 나 1|0]] }
//      단계는 로비가 모두에게 { t:"snw", st, to, n: 단계를 올린 사람 } 으로 알리고 hi 에 snw: [단계, 끝나는 시각]
// (v29) 거래소: POST /market/list {v} → { ok, v, now, l: [[번호, 물건, 남은 개수, 개당 가격, 끝나는 시각, 내 것 1|0]] } (v 가 같으면 same:1) · /market/mine → { ok, live, log }
//      /market/sell {op,it,c,p} · buy {op,n,c,p} · cancel {op,n} · claim {op,u} — 로그인 계정만. op = 요청 번호(같은 번호를 다시 보내면 다시 하지 않고 처음 답을 그대로 준다).
//      (v33) 젬 가격: 요청에 w:2 를 붙이는 새 게임만. sell·buy 의 z:1 = 가격이 젬, 목록 줄 끝(7번째) = 젬이면 1, claim 답의 z = 받는 젬. w 가 없는 옛 게임에는 젬 매물과 젬 거래를 아예 안 보내고(젬 가격을 골드로 읽으므로) 사지도 못한다.
//      물건·골드는 계정 저장(게임)에 있어서, 게임이 먼저 가방에서 빼고 op 를 적어 저장한 뒤에만 받는다(저장에 op 가 없으면 e:'save') → 끊겨도 복사·분실이 없다.
// (v13) 의뢰 게시판 글·댓글: POST /board/list · get · post · cmt · del. 쓰기·지우기는 로그인 계정만(열쇠를 계정 방에서 확인). 개발자 계정(pixelia)은 모든 글·댓글을 지울 수 있다.
// (v14) POST /wbregen {id, tok}: 개발자 계정만 여제 처치 기록을 지우고 로비에 { t: "wbz" } — 모두 바로 다시 입장 가능
// (v16) 탑 11~40층(방 번호 20~42)도 접속되게: train-1 … train-99 받음 (전엔 train-19까지라 얼음·사막·요정·해안·용암 층은 늘 혼자)
// (v15) 월드 보스 '에르딘' 처치 기록도 서버 전체(로비 fbx {s: 3시간 칸} → fbk1 저장·모두에게 알림, hi에 fbk) · /wbregen {b:"fb"} 이면 에르딘 리젠({ t: "fbz" })
// (v12) 로비: 월드 보스 '타락한 여제' 처치 칸 wbx {d: 6시간 칸} (서버 전체, 한국 03·09·15·21시에 다시 열림)
// (v11) 월드 보스 채널 wb-1…9: 보스 체력(부위 4·핵)·분노 재생·기여도 순위를 서버가 센다. 시간표(12:30·20:30 한국 시간 [임시]) 동안만 열린다, 30분. 로비에 소환 10분 전·시작 알림.
//      같은 때 남은 일 정리: 로비 장소 이름에 숫자 허용(ice5-1 등), 레벨 표시 999까지, 아레나(1:1) 레이드 방.
// (v10) 관리자: https://<서버 주소>/admin 을 열면 관리자 화면. 관리자 키(Cloudflare 비밀 값 ADMIN_KEY)를 넣고
//      · 아이디 목록 보기 (아이디 · 마지막 저장 시각 · 로그인된 기기 수)
//      · 임시 비밀번호 발급 — 비밀번호를 잊은 플레이어용. 그 계정에 로그인돼 있던 기기는 모두 로그아웃되고, 캐릭터 저장은 그대로 남는다.
//      관리자 키를 5번 틀리면 관리자 기능 전체가 10분 쉰다. ADMIN_KEY 가 없거나 12자보다 짧으면 관리자 기능은 꺼져 있다.
//      게임이 읽는 버전 표시(첫 화면의 "(v9)", 접속 인사말의 v: 9)는 그대로 둔다 — 게임은 바뀐 것이 없다.
// (v24, 12-19 사용자) 추천인: 계정마다 고유 코드 6자(방 'refs' 하나가 모두 기억). 계정 생성 때 { ref: 코드 } 를 넣으면 그 코드 주인에게 1명이 더해진다.
//      POST /acct/ref {id,tok} → { ok, c: 내 코드, n: 내 코드를 넣고 만든 계정 수, by: 1|0 (나도 추천인 코드를 넣고 만들었나) }. 없는 코드면 계정 생성이 e:'ref' 로 실패.
// (v9) 계정: POST https://<서버 주소>/acct/signup · login · load · save · logout (본문은 JSON 글). 아이디(영문 소문자·숫자 4~12자)와 비밀번호(4~32자).
//      비밀번호는 저장하지 않는다 — 소금(salt)을 섞어 여러 번 해시한 값만 둔다. 로그인하면 열쇠(tok)를 주고, 그 뒤로는 열쇠로 저장을 읽고 쓴다(기기 5대까지).
//      저장은 글 한 덩어리(6만 자까지)와 판 번호(rev). 내가 아는 판 번호가 서버와 다르면(다른 기기가 먼저 저장) 덮어쓰지 않고 서버의 것을 돌려준다.
// (v37, 12-31 사용자) 비밀번호 변경: POST /acct/pw {id,tok,pw: 지금 비밀번호,np: 새 비밀번호} → { ok } · 틀리면 e:'wrong'(다섯 번이면 1분 쉼 e:'wait'). 바꾼 기기 말고는 모두 로그아웃된다.
// (v27, 12-23 사용자) 출석·주간 플레이타임: POST /acct/att {id,tok,op} → { ok, n: 도장 수(누적), st: 1|0 (오늘 찍었나), d: 오늘(KST 날짜 번호), wk: 주 번호(월요일 0시 KST), ms: 이번 주 플레이 초, c: 받은 칸(비트), left: 자정까지 초 }
//      op: "get" 읽기 · "stamp" 오늘 도장 · "ping" { s: 지난번 뒤로 조작한 초 } · "claim" { k: 0~3 } 주간 칸 받기. 날짜·시간은 모두 서버 시계라 기기 날짜를 바꿔도 소용없다.
//      계정은 방과 다른 Durable Object(acct-<아이디 첫 글자>)의 저장소에 둔다 — 방 이름(ROOMS)을 바꿔도 계정은 남는다.
// 훈련장 방 하나가 Durable Object 하나다. 접속한 사람이 보낸 "내 상태"(위치·방향·직업·동작)를 같은 방의 다른 사람에게 전달만 한다.
// 상태 말고 "작은 사건"(예: 적이 공격을 시작함, 허수아비가 맞음)도 전달한다: 이름 하나 + 숫자 몇 개. 무슨 뜻인지는 게임이 정하고, 서버는 모양만 검사한다.
// (v4) 닉네임: 방 안에서 "내 이름과 번호"를 알리면 기억했다가 새로 온 사람에게도 알려 준다.
// (v4) 로비: 방과 따로, 모든 사람이 한 곳(lobby)에 접속해 "나는 누구이고 어디 있다"를 알린다. 친구가 지금 접속해 있는지, 어디 있는지 묻고,
//      번호를 아는 사람에게 짧은 쪽지(친구 신청·파티 신청·파티 체력)를 보낸다. 로비도 같은 Durable Object 종류를 쓰므로 Cloudflare 설정은 그대로다.
// (v5) 유령 정리: 앱을 갑자기 끄면 연결이 끊긴 것을 서버가 모를 수 있다. 접속마다 '마지막으로 소식이 온 때'를 기억하고(메시지 + 자동 응답한 "p"),
//      방은 30초·로비는 70초 동안 소식이 없는 연결을 닫고 방 사람들에게 나갔다고 알린다. 새 사람이 들어올 때와 메시지가 올 때(5초에 한 번) 확인한다.
// (v6) 채팅: { t: "c", s: 글 } — 40자까지, 한 사람이 0.8초에 하나. 같은 방 사람들에게 { t: "c", id, s } 로 전달만 한다(기억하지 않는다).
// (v6) 방 위치: 방(Durable Object)은 처음 만들어질 때 자리가 정해지고 옮겨지지 않는다. https://<서버 주소>/where 를 열면 방이 있는 데이터센터(colo)가 보인다.
// (v6.1) 'apac'로 지정했더니 싱가포르(SIN)에 생겼다. 지정을 빼고 이름을 "v7-"로 바꿔 다시 만든다: 지정이 없으면 방은 처음 부른 곳 근처에 생긴다.
//      서버를 올린 뒤 한국에서 https://<서버 주소>/where?all 을 열면 방 1~9와 로비를 모두 한국 근처에 만들고 위치를 보여 준다.
// (v6.2) 지정 없이도 싱가포르였다. 2026년 6월에 생긴 'apac-ne'(동북아시아) 지정으로 "v8-" 방을 새로 만든다.
// (v8) 레이드 대기실: 준비 { t: "rr", v } · 방 사람들 { t: "rm" } → { t: "rm", id, b, l: [[코드, 이름, 직업, 레벨, 준비, 방장]] } · 출발 { t: "rs" } → 모두에게 { t: "rg", id, b } · 못 들어감 { t: "rf" }. 방 10개(train-10: 3층).
// (v7) 보스 레이드 방: wss://<서버 주소>/ws/raid-<번호> 는 누구나 만들 수 있는 4인 방. 로비가 열린 레이드 방 목록을 알려 준다
//      (방장: { t: "rc", id, b } · 참여: { t: "rj", id } · 나감: { t: "rx" } · 목록: { t: "rl", b } → { t: "rl", b, l: [[id, 방장 이름, 인원]] }).
//      작은 일(e)에 붙는 숫자를 6개에서 12개까지로 늘림.
// (v6.3) 상태 메시지에 높이 y(0~400)를 같이 전한다: 8방향 대쉬로 공중에 떠 있는 모습이 다른 사람 화면에도 보이게.
// 주소: wss://<서버 주소>/ws/train-1 … train-9 · wss://<서버 주소>/ws/lobby   ·   https://<서버 주소>/ 를 열면 "ok" 가 보인다.
import { DurableObject } from "cloudflare:workers";

const RAID_CAP = 4; // (v7) 보스 레이드 방의 인원
const RAID = /^[a-z0-9]{4,8}$/; // (v7) 레이드 방 번호
const CAP = 12;
const TOWN_CAP = 24; // (v25, 12-21 사용자 "마을맵은 최대인원 늘릴 수 없어?") [임시] 마을(train-2) 인원 — 방이 하나뿐이라 넘치면 혼자가 됨 // 방 하나에 들어갈 수 있는 사람 수. 꽉 차면 닫힘 코드 4001 로 돌려보내고, 게임이 다음 방을 찾는다
const LOBBY_CAP = 400; // 로비에 동시에 접속할 수 있는 사람 수
// (v11) 월드 보스: wss://<서버 주소>/ws/wb-1 … wb-9 (채널마다 보스 하나, 12명). 보스 체력은 서버가 센다. 아래 [임시] 값은 여기서만 바꾸면 된다
const WB_SLOT = 6 * 3600e3, FB_SLOT = 3 * 3600e3; // (v30) 베일리아(wbx) · 에르딘(fbx) 출현 칸 길이. 한국 시간 03·09·15·21시 / 0·3·6…21시에 새 칸이 시작된다
const WB_TIMES = [[12, 30], [20, 30]]; // [임시] 소환 시각(한국 시간 시·분)
const WB_LEN = 30 * 60000; // 제한 시간 30분 (12-10 사용자)
const WB_NOTE = 10 * 60000; // [임시] 소환 10분 전에 로비 모두에게 알림
const WB_PART = [8000000, 8000000, 8000000, 8000000]; // [임시] 부위 체력: 0 왼팔 방패 · 1 오른팔 대검 · 2 촛대 왕관 · 3 등 사슬
const WB_CORE = 40000000; // [임시] 핵(본체) 체력 — 부위가 하나라도 살아 있으면 피해 0
const WB_RAGE = 0.3; // [임시] 핵 체력이 이 비율 아래면 분노
const WB_REGEN = 20000; // [임시] 분노 중 이만큼(ms)마다 부서진 부위 하나가 체력 절반으로 되살아남
const WB_HITMAX = 3000000; // [임시] 메시지 하나의 최대 피해 (이보다 크면 잘라 셈)
const WB_CAPX = 16; // 이미 싸운 사람(피해 기록 있음)이 죽고 다시 들어올 때는 12명이 차 있어도 여기까지 받아 준다
const MAX_LEN = 160; // 받는 메시지의 최대 길이(글자)
const MM_MAX = 168; // (v25) 몬스터 묶음 숫자 수
const VFX_LEN = 1400; // (v19) 이펙트 묶음 { t: "v" } 만 이 길이까지 (숫자 160개)
const STALE = 30000; // (v5) 방: 이만큼(ms) 소식이 없으면 유령으로 보고 닫는다 (게임은 6초마다 상태를 다시 보낸다)
const LOBBY_STALE = 70000; // (v5) 로비: 게임이 25초마다 "p" 를 보낸다
const MOB_KEEP = 300000; // (v22) [임시] 방이 빈 뒤 몬스터 기록을 기억하는 시간(ms)
const BATCH_MS = 50; // (v25, 12-21 렉) [임시] 묶어 보내는 간격(ms): ?b=1 로 들어온 게임에게는 이 시간 동안 모인 소식을 배열 하나로 보낸다
const MAX_RATE = 30; // 한 사람이 1초에 보낼 수 있는 메시지 수. 넘는 것은 버린다
const CHAT_MAX = 40; // (v6) 채팅 글자 수
const CHAT_GAP = 800; // (v6) 한 사람의 채팅 사이 최소 간격(ms)
const ROOMS = "v8-"; // (v6.2) 방 이름 앞에 붙는 말: 바꾸면 방이 새로 만들어진다 (v6-: apac 지정 → 싱가포르, v7-: 지정 없이 → 역시 싱가포르)
const PLACE = "apac-ne"; // (v6.2) 새 방을 둘 곳: 동북아시아(일본·한국). 2026년 6월에 생긴 좁은 지정 — 최선을 다할 뿐 보장은 아니다
// (v40, 1-2 사용자 "아레나 580~600ms 지연 … 더 줄일수는없나?") 아레나 방(raid-[aq]…)은 결투마다 새로 생긴다. KT 는 입구가 미국 서부(LAX)로 잡혀 동북아시아 방까지 태평양을 한 번 더 건넌다
//      → 처음 들어온 사람의 입구가 미국 서부면 방도 거기에 둔다. 다른 통신사와 만나도 지금보다 늦어지지 않는다. 나머지는 그대로 동북아시아
const ARENA = /^raid-[aq][a-z0-9]{7}$/, WEST = new Set(["LAX", "SJC", "SEA", "PDX", "SAN", "SMF"]);
const placeOf = (room, colo) => (ARENA.test(room) && WEST.has(colo) ? "wnam" : PLACE);
const CLASS = /^[a-z]{2}$/; // 직업 이름은 영문 소문자 두 글자면 받는다. 어떤 직업이 있는지는 게임이 안다 — 직업이 늘어도 서버를 바꿀 필요가 없다
const CODE = /^[a-z0-9]{8}$/; // (v4) 사람 번호: 게임이 기기마다 한 번 만든 영문 소문자·숫자 8자
const NAME = /^[가-힣a-zA-Z0-9]{1,12}$/; // (v4) 닉네임: 한글·영문·숫자 12자까지
const MAPNO = /^([A-Za-z0-9_]{1,24})-[1-9]$/; // (v38) 맵별 인원을 셀 때만: 지역 맵 이름은 대문자가 있고 길어서 WHERE 에 안 맞음
const WHERE = /^[a-z0-9]{1,8}-[1-9]$/; // (v4) 어디 있는지: 장소 이름-방 번호 (예: lab-3)
const ACCT_ID = /^[a-z0-9]{4,12}$/; // (v9) 계정 아이디
const OLD_SAVE = '"pixelrpg.chars.v2":"'; // (v17) 옛 캐릭터 저장이 들어 있는 표시 (값이 글자일 때만)
const REF_CH = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // (v24) 추천인 코드 글자 (헷갈리는 I O 0 1 뺌)
const REF_RE = /^[A-Z0-9]{6}$/; // (v24) 추천인 코드 모양
const ACCT_MAX = 60000; // (v9) 저장 한 덩어리의 최대 길이(글자)
// (v13) 의뢰 게시판 [임시] 값
const PW_MAX = 9999999, PW_KEEP = 3000, PW_GAP = 20000; // (v34) 전투력 순위: 가장 큰 값 · 보관하는 사람 수 · 한 계정이 다시 쓰는 간격(ms) [임시]
const PW_OLD = 8, PW_SEED = 40; // (v35) 옛 저장을 한 번에 읽는 계정 수 · 한 번에 채우는 사람 수 [임시]
const PW_SAVE = "pixelrpg.chars.v5", PW_NICK = "pixelrpg.nick"; // (v35) 저장 덩어리 안의 캐릭터 · 닉네임 칸 (게임 SAVE2 · NICKK 와 같게)
const PW_KEYS = ["look", "st", "sq", "sqs", "gq", "jb", "tt", "csa"]; // 모습 알림 이름
function powLook(s) { // 모습: 정해진 이름과 숫자만 남김. 모양이 틀리면 null
	if (!s || typeof s !== "object" || typeof s.c !== "string" || !/^[a-z0-9]{1,8}$/.test(s.c) || typeof s.a !== "string" || !/^[A-Za-z0-9_]{1,16}$/.test(s.a) || !(s.z >= 0.2 && s.z <= 6) || !s.l || typeof s.l !== "object") return null;
	const l = {};
	for (const k of PW_KEYS) {
		const v = s.l[k];
		if (v === undefined) continue;
		if (!Array.isArray(v) || v.length > 40 || !v.every((n) => typeof n === "number" && Number.isFinite(n) && Math.abs(n) <= 1e7)) return null;
		l[k] = v;
	}
	return { c: s.c, a: s.a, z: Math.round(s.z * 100) / 100, l };
}
const PW_LIFE = 26; // (v36) 모습의 jb 첫 칸 = 생활직업 (게임 JOB5.list 순서 +1. 게임 시험 ranking.mjs 가 맞는지 봄)
const pwLife = (s) => s.c === "gd" || (s.l.jb || [])[0] === PW_LIFE; // (v36, 12-31 사용자 "생활직업은 랭킹에 안들어가게") 생활직업이거나 생활직업 모습이 섞인 줄
const BD_DEV = "pixelia"; // 개발자 계정 아이디 (게임 DEV.id 와 같게)
const BD_KEEP = 200; // 보관하는 글 수 (넘으면 오래된 글부터 지움)
const BD_TI = 24, BD_TX = 300, BD_CM = 100, BD_CMN = 50; // 제목·본문·댓글 글자 수, 글 하나의 댓글 수
const BD_GAP_P = 60000, BD_GAP_C = 10000; // 쿨타임(ms): 글 · 댓글 (계정마다)
const BD_OWN_DEL = true; // 글쓴이가 자기 글·댓글을 지울 수 있나
const BD_BAD = ["씨발", "시발", "ㅅㅂ", "ㅆㅂ", "병신", "ㅂㅅ", "좆", "개새끼", "니애미", "fuck", "shit"]; // [임시] 가리는 말(최소)
// (v29, 12-26 사용자) 거래소 [임시] 값 — 게임 client/src/game/town/market-rules.js 의 MKV 와 같게
const MK_FEE = 5, MK_CAP = 6, MK_LIFE = 86400000, MK_MAXP = 9999999, MK_STACK = 99, MK_ALL = 3000, MK_LOG = 30, MK_OPS = 40; // 수수료 % · 계정마다 판매 중 · 판매 시간 · 개당 최고가 · 한 번에 최대 개수 · 전체 매물 · 거래 내역 · 기억하는 요청 수
const MK_MAXZ = 99999; // (v33) 젬으로 팔 때 개당 최고가 [임시]
const MK_OP = /^[a-z0-9]{12,24}$/, MK_IT = /^[a-z0-9_]{1,40}$/;
// (v31, 12-28 사용자) 마을 눈사람 [임시] 값: 단계마다 필요한 마을 누적 눈송이 · 끝나는 시각(1월 7일 24시 KST) · 한 번에 최대 개수. 게임은 이 숫자를 받아서 보여 줌
const SN_GOAL = [500, 1500, 3500, 7000, 10000, 15000, 20000, 27000, 35000, 50000], SN_TO = Date.UTC(2026, 11, 31, 10), SN_MAX = 9999, SN_OPS = 12;
// (v39, 12-31 사용자) 새해 마을 축복: POST /ny/state {id,tok} · /ny/give {id,tok,op,c,n,a} — 복주머니를 교환하거나 기부한 만큼 기여도. 게임이 먼저 쓰고 나중에 알리므로 돌려주는 일이 없음(다 차도 순위는 계속 셈). 같은 op 는 한 번만
//      단계는 로비가 모두에게 { t:"ny", st, to, n: 단계를 올린 사람 } 으로 알리고 hi 에 ny: [단계, 끝나는 시각]
const NY_GOAL = [500, 1500, 3500, 7000, 10000, 15000, 20000, 27000, 35000, 50000], NY_FROM = Date.UTC(2026, 11, 31, 15), NY_TO = Date.UTC(2027, 0, 21, 15), NY_LATE = 864e5, NY_MAX = 9999, NY_OPS = 12; // NY_LATE = 끝나기 전에 쓴 것이 늦게 닿아도 받아 주는 시간
const nyStage = (t) => NY_GOAL.filter((g) => t >= g).length;
const snStage = (t) => SN_GOAL.filter((g) => t >= g).length;
const ADMIN_FAILS = 5; // (v10) 관리자 키를 이만큼 틀리면
const ADMIN_LOCK = 600000; // (v10) 이만큼(ms) 관리자 기능을 쉰다
const TEMP_CH = "abcdefghjkmnpqrstuvwxyz23456789"; // (v10) 임시 비밀번호 글자 (헷갈리는 i l o 0 1 뺌)
const ACCT_ITER = 2000; // (v9) 비밀번호 해시 반복 수 (무료 플랜의 요청당 계산 시간 안에서)
const CORS = { "content-type": "application/json; charset=utf-8", "access-control-allow-origin": "*", "access-control-allow-methods": "POST, OPTIONS", "access-control-allow-headers": "content-type", "cache-control": "no-store" };
const J = (o, status) => new Response(JSON.stringify(o), { status: status || 200, headers: CORS });
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
const rand = (n) => hex(crypto.getRandomValues(new Uint8Array(n)));
async function sha(t) {
	return hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)));
}
async function pwHash(pw, salt) {
	const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveBits"]);
	return hex(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: new TextEncoder().encode(salt), iterations: ACCT_ITER }, key, 256));
}
// (v10) 임시 비밀번호 8자
function tempPw() {
	let out = "";
	while (out.length < 8) {
		for (const b of crypto.getRandomValues(new Uint8Array(16))) {
			if (b < 248 && out.length < 8) out += TEMP_CH[b % TEMP_CH.length]; // 248 = 31×8: 고르게 나오게
		}
	}
	return out;
}
const NOTE = /^[a-z0-9,]{0,60}$/; // (v4) 쪽지에 붙는 짧은 글(파티원 번호 목록 등)

// 받은 상태를 검사해서 깨끗한 값만 남긴다. 이상하면 null (전달하지 않음)
function clean(m) {
	if (!m || typeof m !== "object" || m.t !== "s") return null;
	const x = Number(m.x), q = Number(m.q);
	if (!Number.isFinite(x) || !Number.isFinite(q)) return null;
	if (typeof m.c !== "string" || !CLASS.test(m.c)) return null;
	if (typeof m.a !== "string" || !/^[a-z0-9]{1,12}$/.test(m.a)) return null;
	const o = { x: Math.round(Math.max(0, Math.min(640, x)) * 10) / 10, f: m.f < 0 ? -1 : 1, c: m.c, a: m.a, q: Math.max(0, Math.min(65535, Math.floor(q))), g: m.g ? 1 : 0 };
	const y = Number(m.y); // (v6.3) 높이: 공중 대쉬(위·아래·대각선)를 다른 사람 화면에도
	if (m.y !== undefined && Number.isFinite(y)) o.y = Math.round(Math.max(0, Math.min(400, y)));
	return o;
}

// 숫자 목록: 6개 이하, 각각 ±100000 안, 소수 한 자리. 이상하면 null
function nums(v, max = 12) {
	if (!Array.isArray(v) || v.length > max) return null;
	const out = [];
	for (const n of v) {
		if (typeof n !== "number" || !Number.isFinite(n)) return null;
		out.push(Math.round(Math.max(-100000, Math.min(100000, n)) * 10) / 10);
	}
	return out;
}

// 작은 사건: { t: "e", k: 이름(영문 소문자 1~6자), v: 숫자 6개 이하 }. 이상하면 null (전달하지 않음)
function cleanEvent(m) {
	if (!m || typeof m !== "object" || m.t !== "e") return null;
	if (typeof m.k !== "string" || !/^[a-z]{1,6}$/.test(m.k)) return null;
	const v = nums(m.v, m.k === "mm" ? MM_MAX : 12); // (v25) 'mm': 몬스터 여러 마리 상태 묶음(7개씩 24마리까지)
	return v ? { k: m.k, v } : null;
}

// (v19) 보이기만 하는 이펙트 묶음: { t: "v", v: 숫자 160개 이하 } — 받은 쪽은 그림만 그린다(피해 없음). 1초 30개 한도는 다른 메시지와 같이
function cleanVfx(m) {
	if (!m || typeof m !== "object" || m.t !== "v" || !Array.isArray(m.v) || m.v.length < 1 || m.v.length > 160) return null;
	const out = [];
	for (const n of m.v) {
		if (typeof n !== "number" || !Number.isFinite(n)) return null;
		out.push(Math.round(Math.max(-100000, Math.min(100000, n)) * 10) / 10);
	}
	return out;
}

// (v6) 채팅: 글자만 남기고(제어 문자 없앰, 공백 하나로) 1~40자면 그 글, 아니면 null
function cleanChat(m) {
	if (!m || typeof m !== "object" || m.t !== "c" || typeof m.s !== "string") return null;
	const s = m.s.replace(/[\u0000-\u001f\u007f\u2028\u2029]/g, "").replace(/\s+/g, " ").trim();
	const n = [...s].length;
	return n >= 1 && n <= CHAT_MAX ? s : null;
}

// (v4) 방 안에서 내 이름: { t: "n", u: 번호, n: 닉네임 }. 이상하면 null
function cleanName(m) {
	if (!m || typeof m !== "object" || m.t !== "n") return null;
	if (typeof m.u !== "string" || !CODE.test(m.u) || typeof m.n !== "string" || !NAME.test(m.n)) return null;
	return { u: m.u, n: m.n };
}

// (v11) 월드 보스 시간표: 지금 싸우는 중이면 { T: 시작 시각, on: 1 }, 아니면 { T: 다음 시작 시각, on: 0 } (ms, 한국 시간 = UTC+9)
function wbWin(now) {
	const k = new Date(now + 9 * 3600000);
	const list = [];
	for (const dd of [-1, 0, 1]) for (const [h, mi] of WB_TIMES) list.push(Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate() + dd, h - 9, mi));
	list.sort((a, b) => a - b);
	for (const T of list) if (now >= T && now < T + WB_LEN) return { T, on: 1 };
	for (const T of list) if (T > now) return { T, on: 0 };
	return { T: list[list.length - 1], on: 0 };
}

// (v11) 기여도 등급 [임시]: 이겼을 때 1등 또는 전체 피해의 15% 이상 S · 7% A · 2% B · 조금이라도 때렸으면 C. 실패면 모두 F
function wbGrade(win, rank, share) {
	if (!win) return "F";
	if (rank === 1 || share >= 0.15) return "S";
	if (share >= 0.07) return "A";
	if (share >= 0.02) return "B";
	return "C";
}

// (v13) 게시판 글: 제어 문자 없애고, 줄바꿈은 3줄까지(본문만), 가리는 말은 *** . 길이 넘거나 비면 null
function bdText(v, max, lines) {
	if (typeof v !== "string") return null;
	let t = v.replace(/\r\n?/g, "\n").replace(/[\u0000-\u0009\u000b-\u001f\u007f\u2028\u2029]/g, "");
	t = lines ? t.split("\n").map((x) => x.replace(/[ \t]+/g, " ").trim()).join("\n").replace(/\n{3,}/g, "\n\n").trim() : t.replace(/\s+/g, " ").trim();
	const n = [...t].length;
	if (n < 1 || n > max) return null;
	for (const w of BD_BAD) t = t.split(w).join("*".repeat(Math.min(3, [...w].length)));
	return t;
}

export class MyDurableObject extends DurableObject {
	constructor(ctx, env) {
		super(ctx, env);
		// 살아 있는지 묻는 "p" 에는 방을 깨우지 않고 "o" 로 답하게 한다. 이 기능이 없는 환경이면 아래 webSocketMessage 가 직접 답한다
		try {
			this.ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("p", "o"));
		} catch (e) {
			// not available here: answered by hand below
		}
	}

	// (v18) v5.00 공유 보스 방(boss5) — 바깥에서는 못 부르고 export default 가 { op: "get"|"defeat", area, gen } 로 부른다.
	//   (v26, 12-22 사용자 "골렘·세계수도 5분") 쓰러진 뒤 5분이면 반드시 다시 나타남 (예전: 10~30분마다 30%). 저장 "b5:<보스>" = { g 회차, a 살아 있음, d 다시 나타날 시각 }
	//   요청이 올 때 시각만 견줌(알람 안 씀 — 방 알람은 다른 일에 씀). 한 방 안이라 한 번만 생김.
	async boss5(request) {
		const B5 = { MapleBelfry: "golem", BlightHollow: "fwt" }, BACK = 300000;
		let o; try { o = await request.json(); } catch (e) { return J({ error: "body" }, 400); }
		const id = B5[o.area]; if (!id) return J({ error: "area" }, 404);
		const now = Date.now(); let st = (await this.ctx.storage.get("b5:" + id)) || { g: 0, a: 0, d: now + BACK }, ch = !st.v;
		st.v = 1;
		if (!st.a && !(st.d <= now + BACK)) { st.d = now + BACK; ch = true; } // 예전 방식으로 길게 잡힌 예약은 5분으로 줄임
		let ok = false; // (v32) 새 게임은 부를 때만(summon), 옛 게임(op "get")은 예전처럼 저절로
		if (!st.a && st.d <= now && (o.op === "get" || o.op === "summon")) { st.g++; st.a = 1; st.d = null; ch = true; ok = o.op === "summon"; }
		if (o.op === "defeat") { if (st.a && st.g === o.gen) { st.a = 0; st.d = now + BACK; ok = true; ch = true; } }
		if (ch) await this.ctx.storage.put("b5:" + id, st);
		const pub = { world: "live", area: o.area, id, alive: !!st.a, generation: st.g, x: 960, y: 240, summon: true, ready: !st.a && st.d <= now, wait: st.a ? 0 : Math.max(0, st.d - now) };
		return J(o.op === "defeat" || o.op === "summon" ? { ok, state: pub } : pub);
	}

	// (v10) 관리자 — 바깥에서는 부를 수 없고, 아래 export default 가 키를 확인한 뒤에만 부른다
	//   /admin-gate  (관리자 문지기 방) 키 확인 + 틀린 횟수 세기
	//   /admin-list  (계정 방) 이 방에 있는 아이디들
	//   /admin-reset (계정 방) 임시 비밀번호로 바꾸고 로그인된 기기 모두 로그아웃
	async admin(request, path) {
		let m = null;
		try {
			m = JSON.parse(await request.text());
		} catch (e) {
			m = null;
		}
		if (!m || typeof m !== "object") return J({ ok: 0, e: "bad" });
		const st = this.ctx.storage, now = Date.now();
		if (path === "/admin-gate") {
			const want = this.env && typeof this.env.ADMIN_KEY === "string" ? this.env.ADMIN_KEY : "";
			if (want.length < 12) return J({ ok: 0, e: "off" });
			const g = (await st.get("gate")) || { fail: 0, lock: 0 };
			if (g.lock > now) return J({ ok: 0, e: "wait", s: Math.ceil((g.lock - now) / 1000) });
			if (typeof m.key !== "string" || m.key.length > 200 || (await sha(m.key)) !== (await sha(want))) {
				g.fail = (g.fail || 0) + 1;
				if (g.fail >= ADMIN_FAILS) {
					g.fail = 0;
					g.lock = now + ADMIN_LOCK;
				}
				await st.put("gate", g);
				return J({ ok: 0, e: "key", left: g.lock > now ? 0 : ADMIN_FAILS - g.fail });
			}
			if (g.fail) await st.put("gate", { fail: 0, lock: 0 });
			return J({ ok: 1 });
		}
		if (path === "/admin-list") {
			const l = [];
			for (const [k, u] of await st.list({ prefix: "u:", limit: 1000 })) l.push([k.slice(2), u.at || 0, (u.toks || []).length]);
			return J({ ok: 1, l });
		}
		if (path === "/admin-reset") {
			if (typeof m.id !== "string" || !ACCT_ID.test(m.id)) return J({ ok: 0, e: "id" });
			const key = "u:" + m.id, u = await st.get(key);
			if (!u) return J({ ok: 0, e: "none" });
			const pw = tempPw();
			u.salt = rand(16);
			u.h = await pwHash(pw, u.salt);
			u.toks = []; // 로그인돼 있던 기기 모두 로그아웃 (그 기기의 저장은 'auth' 로 거절된다)
			u.fail = 0;
			u.lock = 0;
			await st.put(key, u);
			return J({ ok: 1, pw, at: u.at || 0 });
		}
		return J({ ok: 0, e: "bad" });
	}

	// 새 접속. 방이 차 있으면 4001 로 닫는다. 아니면 번호를 주고, 지금 방에 있는 사람들의 마지막 상태(와 이름)를 알려 준다
	// (v13) 의뢰 게시판 방(board) — 바깥에서는 못 부르고, export default 가 계정 열쇠를 확인한 뒤 { op, id, dev, ... } 로 부른다
	//   저장: "bp:<번호>" = { n, id, nk, dv, ti, tx, at, c: [{ n, id, nk, dv, tx, at }] } · "bseq" 다음 번호 · 쿨타임은 메모리(방이 잠들면 풀림)
	async bdLoad() {
		if (this.bd) return this.bd;
		const m = await this.ctx.storage.list({ prefix: "bp:" });
		this.bd = [...m.values()].sort((a, b) => b.n - a.n);
		this.bseq = (await this.ctx.storage.get("bseq")) || 0;
		this.bgap = new Map();
		return this.bd;
	}
	async board(request) {
		let m = null;
		try {
			m = JSON.parse(await request.text());
		} catch (e) {
			return J({ ok: 0, e: "bad" });
		}
		const L = await this.bdLoad(), st = this.ctx.storage, now = Date.now();
		const sum = (p) => ({ n: p.n, nk: p.nk, dv: p.dv ? 1 : 0, ti: p.ti, at: p.at, cn: p.c.length, mine: p.id === m.id ? 1 : 0 });
		const full = (p) => ({ n: p.n, nk: p.nk, dv: p.dv ? 1 : 0, ti: p.ti, tx: p.tx, at: p.at, mine: p.id === m.id ? 1 : 0, c: p.c.map((c) => ({ n: c.n, nk: c.nk, dv: c.dv ? 1 : 0, tx: c.tx, at: c.at, mine: c.id === m.id ? 1 : 0 })) });
		const find = (n) => L.find((p) => p.n === Math.floor(Number(n)));
		if (m.op === "list") return J({ ok: 1, l: L.map(sum), dev: m.dev ? 1 : 0 });
		if (m.op === "get") {
			const p = find(m.n);
			return p ? J({ ok: 1, p: full(p), dev: m.dev ? 1 : 0 }) : J({ ok: 0, e: "gone" });
		}
		if (m.op === "post" || m.op === "cmt") {
			const gk = m.op + ":" + m.id, gap = m.op === "post" ? BD_GAP_P : BD_GAP_C, last = this.bgap.get(gk) || 0;
			if (!m.dev && now - last < gap) return J({ ok: 0, e: "wait", s: Math.ceil((gap - (now - last)) / 1000) });
			if (m.op === "post") {
				const ti = bdText(m.ti, BD_TI, false), tx = bdText(m.tx, BD_TX, true);
				if (!ti || !tx) return J({ ok: 0, e: "len" });
				const p = { n: ++this.bseq, id: m.id, nk: m.nk, dv: m.dev ? 1 : 0, ti, tx, at: now, c: [] };
				L.unshift(p);
				await st.put("bseq", this.bseq);
				await st.put("bp:" + p.n, p);
				while (L.length > BD_KEEP) await st.delete("bp:" + L.pop().n);
				this.bgap.set(gk, now);
				return J({ ok: 1, n: p.n });
			}
			const p = find(m.n);
			if (!p) return J({ ok: 0, e: "gone" });
			if (p.c.length >= BD_CMN) return J({ ok: 0, e: "full" });
			const tx = bdText(m.tx, BD_CM, false);
			if (!tx) return J({ ok: 0, e: "len" });
			p.c.push({ n: (p.c.reduce((a, c) => Math.max(a, c.n), 0) || 0) + 1, id: m.id, nk: m.nk, dv: m.dev ? 1 : 0, tx, at: now });
			await st.put("bp:" + p.n, p);
			this.bgap.set(gk, now);
			return J({ ok: 1, p: full(p) });
		}
		if (m.op === "del") {
			const p = find(m.n);
			if (!p) return J({ ok: 0, e: "gone" });
			if (m.c) { // 댓글 하나
				const i = p.c.findIndex((c) => c.n === Math.floor(Number(m.c)));
				if (i < 0) return J({ ok: 0, e: "gone" });
				if (!m.dev && !(BD_OWN_DEL && p.c[i].id === m.id)) return J({ ok: 0, e: "perm" });
				p.c.splice(i, 1);
				await st.put("bp:" + p.n, p);
				return J({ ok: 1, p: full(p) });
			}
			if (!m.dev && !(BD_OWN_DEL && p.id === m.id)) return J({ ok: 0, e: "perm" });
			L.splice(L.indexOf(p), 1);
			await st.delete("bp:" + p.n);
			return J({ ok: 1 });
		}
		return J({ ok: 0, e: "bad" });
	}

	// (v29) 거래소 방(market) — 바깥에서는 못 부르고, export default 가 계정 열쇠를 확인한 뒤 { op, id, k, ... } 로 부른다
	//   저장: "ml:<번호>" = { n, id 판매자, it, c 남은 개수, p 개당 가격, at, end, z: 1 이면 가격이 젬 } · "mu:<아이디>" = { log: [{ u, n, it, c, p, s: 2 정산 대기|3 끝남, k: sale|buy|cancel, at }], ops: [[op, 답]] } · "mseq"
	async mkLoad() {
		if (this.mk) return this.mk;
		const m = await this.ctx.storage.list({ prefix: "ml:" });
		this.mseq = (await this.ctx.storage.get("mseq")) || 0;
		this.mkv = Date.now(); // 매물이 바뀔 때마다 +1 (방이 다시 깨어나도 예전 값과 안 겹치게 시각부터)
		return (this.mk = new Map([...m.values()].map((l) => [l.n, l])));
	}
	// (v31) 마을 눈사람 방(snow): "sn:T" = { tot, at: [단계마다 채운 시각], win: [10단계 때 1~3위 아이디] } · "su:<아이디>" = { c 기부 합, n 이름, a 그림, t 마지막 기부 시각, ops: [[op, 받은 개수]] }
	async snow(request) {
		let m = null;
		try {
			m = JSON.parse(await request.text());
		} catch (e) {
			return J({ ok: 0, e: "bad" });
		}
		return this.ctx.blockConcurrencyWhile(() => this.snowOp(m));
	}
	async snowOp(m) {
		const st = this.ctx.storage, now = Date.now();
		if (!this.sn) this.sn = { T: (await st.get("sn:T")) || { tot: 0, at: [], win: [] }, P: new Map([...(await st.list({ prefix: "su:" }))].map(([k, v]) => [k.slice(3), v])) };
		const { T, P } = this.sn, cap = SN_GOAL[SN_GOAL.length - 1];
		const order = () => [...P].filter(([, u]) => u.c > 0).sort((a, b) => b[1].c - a[1].c || a[1].t - b[1].t); // 같으면 먼저 채운 사람이 위
		const pub = (o) => {
			const L = order(), i = L.findIndex(([id]) => id === m.id);
			return J({ ...o, now, to: SN_TO, goals: SN_GOAL, tot: T.tot, st: snStage(T.tot), mine: i < 0 ? 0 : L[i][1].c, rank: i + 1, win: T.win.indexOf(m.id) + 1, top: L.slice(0, 3).map(([id, u]) => [u.n, u.a, u.c, id === m.id ? 1 : 0]) });
		};
		let up = "";
		if (m.k === "give") {
			const u = P.get(m.id) || { c: 0, n: "", a: "", t: 0, ops: [] }, old = u.ops.find((o) => o[0] === m.op);
			if (old) return pub({ ok: 1, c: old[1] });
			if (!m.has) return J({ ok: 0, e: "save" });
			if (!Number.isSafeInteger(m.c) || m.c < 1 || m.c > SN_MAX) return J({ ok: 0, e: "bad" });
			if (now >= SN_TO) return pub({ ok: 0, e: "end" });
			const c = Math.min(m.c, cap - T.tot);
			if (c < 1) return pub({ ok: 0, e: "full" });
			const was = snStage(T.tot), U = { c: u.c + c, n: NAME.test(m.n) ? m.n : u.n || "모험가", a: /^[a-z0-9_]{1,24}$/.test(m.a) ? m.a : u.a, t: now, ops: [[m.op, c], ...u.ops].slice(0, SN_OPS) }, N = { tot: T.tot + c, at: T.at.slice(), win: T.win };
			for (let i = was; i < snStage(N.tot); i++) N.at[i] = now;
			P.set(m.id, U);
			if (N.tot >= cap && !N.win.length) N.win = order().slice(0, 3).map(([id]) => id); // 10단계를 채운 순간의 순위로 정함
			try {
				await st.put({ "sn:T": N, ["su:" + m.id]: U }); // 한꺼번에
			} catch (e) {
				this.sn = null; // 저장이 안 됐으면 다음에 저장된 것부터 다시 읽음
				throw e;
			}
			Object.assign(T, N);
			if (snStage(T.tot) > was) up = U.n;
			await this.snowTell(up);
			return pub({ ok: 1, c });
		}
		await this.snowTell("");
		return pub({ ok: 1 });
	}
	// (v39) 새해 마을 축복 방(ny27): "ny:T" = { tot, at: [단계마다 채운 시각] } · "nu:<아이디>" = { c 기여도, n 이름, a 그림, t 마지막 시각, ops: [[op, 받은 개수]] }
	async ny(request) {
		let m = null;
		try {
			m = JSON.parse(await request.text());
		} catch (e) {
			return J({ ok: 0, e: "bad" });
		}
		return this.ctx.blockConcurrencyWhile(() => this.nyOp(m));
	}
	async nyOp(m) {
		const st = this.ctx.storage, now = Date.now();
		if (!this.nyd) this.nyd = { T: (await st.get("ny:T")) || { tot: 0, at: [] }, P: new Map([...(await st.list({ prefix: "nu:" }))].map(([k, v]) => [k.slice(3), v])) };
		const { T, P } = this.nyd;
		const pub = (o) => {
			const L = [...P].filter(([, u]) => u.c > 0).sort((a, b) => b[1].c - a[1].c || a[1].t - b[1].t), i = L.findIndex(([id]) => id === m.id); // 같으면 먼저 채운 사람이 위
			return J({ ...o, now, to: NY_TO, goals: NY_GOAL, tot: T.tot, st: nyStage(T.tot), mine: i < 0 ? 0 : L[i][1].c, rank: i + 1, top: L.slice(0, 3).map(([id, u]) => [u.n, u.a, u.c, id === m.id ? 1 : 0]) });
		};
		if (m.k !== "give") {
			await this.nyTell("");
			return pub({ ok: 1 });
		}
		const u = P.get(m.id) || { c: 0, n: "", a: "", t: 0, ops: [] }, old = u.ops.find((o) => o[0] === m.op);
		if (old) return pub({ ok: 1, c: old[1] });
		if (!m.has) return J({ ok: 0, e: "save" });
		if (!Number.isSafeInteger(m.c) || m.c < 1 || m.c > NY_MAX) return J({ ok: 0, e: "bad" });
		if (now < NY_FROM || now >= NY_TO + NY_LATE) return pub({ ok: 0, e: "end" });
		const was = nyStage(T.tot), U = { c: u.c + m.c, n: NAME.test(m.n) ? m.n : u.n || "모험가", a: /^[a-z0-9_]{1,24}$/.test(m.a) ? m.a : u.a, t: now, ops: [[m.op, m.c], ...u.ops].slice(0, NY_OPS) }, N = { tot: T.tot + m.c, at: T.at.slice() };
		for (let i = was; i < nyStage(N.tot); i++) N.at[i] = now;
		P.set(m.id, U);
		try {
			await st.put({ "ny:T": N, ["nu:" + m.id]: U }); // 한꺼번에
		} catch (e) {
			this.nyd = null; // 저장이 안 됐으면 다음에 저장된 것부터 다시 읽음
			throw e;
		}
		Object.assign(T, N);
		await this.nyTell(nyStage(T.tot) > was ? U.n : "");
		return pub({ ok: 1, c: m.c });
	}
	async nyTell(n) { // 로비가 아는 단계가 다르면 알림 (못 닿으면 다음 요청 때 다시)
		const s = nyStage(this.nyd.T.tot);
		if (this.nyTold === s) return;
		try {
			const ns = this.env.MY_DURABLE_OBJECT;
			await ns.get(ns.idFromName(ROOMS + "lobby"), { locationHint: PLACE }).fetch(new Request("https://room/ny-tell", { method: "POST", body: JSON.stringify({ st: s, n }) }));
			this.nyTold = s;
		} catch (e) {
			// next time
		}
	}
	async nyHear(request) { // 로비: 단계를 기억하고 바뀌었으면 모두에게
		const m = await request.json();
		if (this.nyw === undefined) this.nyw = (await this.ctx.storage.get("nyw1")) || 0;
		if (this.nyw !== m.st) {
			this.nyw = m.st;
			await this.ctx.storage.put("nyw1", m.st);
			this.tell(0, JSON.stringify({ t: "ny", st: m.st, to: NY_TO, n: m.n }));
		}
		return J({ ok: 1 });
	}
	// (v34) 전투력 순위 방(pow): "pw:<아이디>" = { p 전투력, n 이름, c 캐릭터 칸, s 모습, t 시각 }. PW_KEEP 명까지만 보관
	async pow(request) {
		let m = null;
		try {
			m = JSON.parse(await request.text());
		} catch (e) {
			return J({ ok: 0, e: "bad" });
		}
		return this.ctx.blockConcurrencyWhile(() => this.powOp(m));
	}
	// (v35, 12-30 사용자 "저장기록으로 채우고") 계정 방: 옛 저장에서 캐릭터와 닉네임만 꺼냄(비밀번호·열쇠는 안 나감). 바깥에서는 못 부름 — /pow/old 가 개발자 계정을 확인한 뒤에만 부른다
	async powOld(request) {
		const m = await request.json(), l = [];
		let at = typeof m.at === "string" ? m.at : "", n = 0;
		for (const [k, u] of await this.ctx.storage.list({ prefix: "u:", limit: PW_OLD, ...(at ? { startAfter: at } : {}) })) {
			at = k;
			n++;
			const id = k.slice(2);
			if (id === BD_DEV || typeof u.data !== "string") continue;
			try {
				const d = JSON.parse(u.data);
				if (typeof d[PW_SAVE] === "string") l.push([id, d[PW_SAVE], typeof d[PW_NICK] === "string" ? d[PW_NICK] : ""]);
			} catch (e) {
				/* 깨진 저장은 건너뜀 */
			}
		}
		return J({ ok: 1, l, at: n < PW_OLD ? "" : at });
	}
	async powOp(m) {
		const st = this.ctx.storage, now = Date.now();
		if (!this.pwr) this.pwr = new Map([...(await st.list({ prefix: "pw:" }))].map(([k, v]) => [k.slice(3), v]).filter(([, v]) => !pwLife(v.s))); // 옛 생활직업 줄은 없는 셈 침: 다시 접속하거나 채우면 전투 캐릭터로 새로 적힘
		const P = this.pwr, order = () => [...P].sort((a, b) => b[1].p - a[1].p || a[1].t - b[1].t); // 같으면 먼저 오른 사람이 위
		const pub = (o) => J({ ...o, now, top: order().slice(0, 3).map(([, u]) => [u.n, u.p, u.s]) });
		const day = Math.floor((now + KST) / DAY);
		if (m.k === "list") { // (v35) 순위표: 모두 [이름, 전투력, 캐릭터, 레벨, 기본 직업, 전직, 차수, 어제 전투력(없으면 0)] + 물어본 사람이 몇 번째인지(-1 없음)
			const L = order();
			return pub({ ok: 1, l: L.map(([, u]) => [u.n, u.p, u.s.c, (u.s.l.st || [])[0] || 1, ...[0, 1, 2].map((q) => (u.s.l.jb || [])[q] || 0), u.d === day ? u.b || 0 : u.p]), me: m.id ? L.findIndex(([id]) => id === m.id) : -1 });
		}
		if (m.k === "seed") { // (v35) 옛 저장으로 채움: 직접 알린 적 있는 사람은 건드리지 않음 (o = 옛 저장에서 온 줄)
			let n = 0;
			for (const q of m.l) {
				const s = q && powLook(q.s), u = q && P.get(q.id);
				if (!s || pwLife(s) || typeof q.id !== "string" || !ACCT_ID.test(q.id) || q.id === BD_DEV || (u && !u.o) || !Number.isSafeInteger(q.p) || q.p < 1 || q.p > PW_MAX || typeof q.n !== "string" || !NAME.test(q.n) || !Number.isSafeInteger(q.c) || q.c < 0 || q.c > 99) continue;
				const N = { p: q.p, n: q.n, c: q.c, s, t: 0, o: 1 };
				await st.put("pw:" + q.id, N);
				P.set(q.id, N);
				n++;
			}
			await this.powTrim(P, order);
			return pub({ ok: 1, n });
		}
		if (m.k !== "put") return pub({ ok: 1 });
		if (m.id === BD_DEV) return pub({ ok: 1, dev: 1 });
		const s = powLook(m.s), u = P.get(m.id);
		if (!s || pwLife(s) || !Number.isSafeInteger(m.p) || m.p < 1 || m.p > PW_MAX || !NAME.test(m.n) || !Number.isSafeInteger(m.c) || m.c < 0 || m.c > 99) return J({ ok: 0, e: "bad" });
		if (u && (now - u.t < PW_GAP || (u.c !== m.c && u.p >= m.p))) return pub({ ok: 1, same: 1 });
		const N = { p: m.p, n: m.n, c: m.c, s, t: now, d: day, b: !u ? 0 : u.d === day ? u.b || 0 : u.p }; // d · b = 오늘 처음 알리기 전(어제)의 전투력: 순위 변동에 씀
		await st.put("pw:" + m.id, N);
		P.set(m.id, N);
		await this.powTrim(P, order);
		return pub({ ok: 1 });
	}
	async powTrim(P, order) {
		if (P.size <= PW_KEEP) return;
		for (const [id] of order().slice(PW_KEEP)) {
			await this.ctx.storage.delete("pw:" + id);
			P.delete(id);
		}
	}
	async snowTell(n) { // 로비가 아는 단계가 다르면 알림 (못 닿으면 다음 요청 때 다시)
		const s = snStage(this.sn.T.tot);
		if (this.snTold === s) return;
		try {
			const ns = this.env.MY_DURABLE_OBJECT;
			await ns.get(ns.idFromName(ROOMS + "lobby"), { locationHint: PLACE }).fetch(new Request("https://room/snow-tell", { method: "POST", body: JSON.stringify({ st: s, n }) }));
			this.snTold = s;
		} catch (e) {
			// next time
		}
	}
	async snowHear(request) { // 로비: 단계를 기억하고 바뀌었으면 모두에게
		const m = await request.json();
		if (this.snw === undefined) this.snw = (await this.ctx.storage.get("snw1")) || 0;
		if (this.snw !== m.st) {
			this.snw = m.st;
			await this.ctx.storage.put("snw1", m.st);
			this.tell(0, JSON.stringify({ t: "snw", st: m.st, to: SN_TO, n: m.n }));
		}
		return J({ ok: 1 });
	}
	async market(request) {
		let m = null;
		try {
			m = JSON.parse(await request.text());
		} catch (e) {
			return J({ ok: 0, e: "bad" });
		}
		return this.ctx.blockConcurrencyWhile(() => this.marketOp(m)); // 한 번에 하나씩: 같은 물건을 둘이 동시에 못 산다
	}
	async marketOp(m) {
		const L = await this.mkLoad(), st = this.ctx.storage, now = Date.now(), int = (v) => (Number.isSafeInteger(v) ? v : -1);
		const zok = m.w === 2, z = zok && m.z === 1 ? 1 : 0, seen = (x) => zok || !x.z; // (v33) 젬 가격을 아는 게임인가 · 이 거래가 젬인가
		if (m.k === "list") {
			if (m.v === this.mkv) return J({ ok: 1, v: this.mkv, now, same: 1, z: 1 });
			return J({ ok: 1, v: this.mkv, now, z: 1, l: [...L.values()].filter((l) => l.end > now && seen(l)).sort((a, b) => b.n - a.n).map((l) => [l.n, l.it, l.c, l.p, l.end, l.id === m.id ? 1 : 0, l.z ? 1 : 0]) });
		}
		const key = "mu:" + m.id, U = (await st.get(key)) || { log: [], ops: [] };
		if (m.k === "mine") return J({ ok: 1, now, live: [...L.values()].filter((l) => l.id === m.id && seen(l)).sort((a, b) => b.n - a.n).map((l) => ({ n: l.n, it: l.it, c: l.c, p: l.p, end: l.end, z: l.z })), log: U.log.filter(seen) });
		const old = U.ops.find((o) => o[0] === m.op);
		if (old) return J(old[1]);
		if (!m.has) return J({ ok: 0, e: "save" });
		const put = {}, del = [];
		const note = (r) => { this.mseq++; put.mseq = this.mseq; U.log.unshift({ u: this.mseq, at: now, ...r }); };
		let r = { ok: 0, e: "bad" };
		if (m.k === "sell") {
			const c = int(m.c), p = int(m.p);
			if (typeof m.it !== "string" || !MK_IT.test(m.it) || c < 1 || c > MK_STACK || p < 1 || p > (z ? MK_MAXZ : MK_MAXP)) r = { ok: 0, e: "bad" };
			else if ([...L.values()].filter((l) => l.id === m.id).length >= MK_CAP) r = { ok: 0, e: "cap" };
			else if ([...L.values()].filter((l) => l.end > now).length >= MK_ALL) r = { ok: 0, e: "full" };
			else {
				const l = { n: ++this.mseq, id: m.id, it: m.it, c, p, at: now, end: now + MK_LIFE, ...(z ? { z } : {}) };
				put.mseq = this.mseq;
				put["ml:" + l.n] = l;
				L.set(l.n, l);
				r = { ok: 1, n: l.n };
			}
		} else if (m.k === "buy") {
			const l = L.get(int(m.n)), c = int(m.c);
			if (!l || l.end <= now) r = { ok: 0, e: "gone" };
			else if (l.id === m.id) r = { ok: 0, e: "own" };
			else if (c < 1 || m.p !== l.p || z !== (l.z || 0)) r = { ok: 0, e: "bad" };
			else if (c > l.c) r = { ok: 0, e: "less" };
			else {
				l.c -= c;
				if (l.c) put["ml:" + l.n] = l;
				else { L.delete(l.n); del.push("ml:" + l.n); }
				const sk = "mu:" + l.id, V = (await st.get(sk)) || { log: [], ops: [] };
				const w = V.log.find((x) => x.k === "sale" && x.s === 2 && x.n === l.n); // 같은 매물이 나눠 팔리면 한 줄로 모은다
				if (w) { w.c += c; w.at = now; } else V.log.unshift({ u: ++this.mseq, at: now, n: l.n, it: l.it, c, p: l.p, z: l.z, s: 2, k: "sale" });
				this.mkTrim(V);
				put[sk] = V;
				note({ n: l.n, it: l.it, c, p: l.p, z: l.z, s: 3, k: "buy" });
				r = { ok: 1, it: l.it, c, g: 0 };
			}
		} else if (m.k === "cancel") {
			const l = L.get(int(m.n));
			if (!l || l.id !== m.id) r = { ok: 0, e: "gone" };
			else {
				L.delete(l.n);
				del.push("ml:" + l.n);
				note({ n: l.n, it: l.it, c: l.c, p: l.p, z: l.z, s: 3, k: "cancel" });
				r = { ok: 1, it: l.it, c: l.c, g: 0 };
			}
		} else if (m.k === "claim") {
			const got = [0, 0], max = [int(m.max), int(m.maxz)]; // [골드, 젬] · max: 게임이 더 들 수 있는 양 (한도를 넘으면 다음에)
			for (const x of U.log) {
				const j = x.z ? 1 : 0, sum = x.c * x.p;
				if (x.s !== 2 || !seen(x) || (m.u && x.u !== m.u) || got[j] + sum > max[j]) continue;
				got[j] += sum - Math.floor((sum * MK_FEE) / 100);
				x.s = 3;
			}
			r = got[0] || got[1] ? { ok: 1, g: got[0], ...(got[1] ? { z: got[1] } : {}) } : { ok: 0, e: "none" };
		}
		if (Object.keys(put).length > 0 || del.length) this.mkv++;
		U.ops = [[m.op, r], ...U.ops].slice(0, MK_OPS);
		this.mkTrim(U);
		put[key] = U;
		await st.transaction(async (t) => { // 매물 · 판매자 · 구매자를 한꺼번에
			await t.put(put);
			if (del.length) await t.delete(del);
		});
		return J(r);
	}
	mkTrim(U) { // 내역은 최근 것만. 아직 안 받은 정산(s 2)은 지우지 않는다
		let k = 0;
		U.log = U.log.filter((x) => x.s === 2 || ++k <= MK_LOG);
	}

	// (v24) 추천인 방(refs) — 바깥에서는 못 부르고 계정 방이 { op: "use"|"me", id, c } 로 부른다
	//   c:<코드> → 아이디 · i:<아이디> → { c: 내 코드, n: [내 코드로 만든 계정들], by: 나를 추천한 아이디 }
	async refs(request) {
		let m = null;
		try { m = JSON.parse((await request.text()).slice(0, 500)); } catch (e) { return J({ ok: 0, e: "bad" }); }
		if (!m || typeof m.id !== "string" || !ACCT_ID.test(m.id)) return J({ ok: 0, e: "id" });
		const st = this.ctx.storage, me = async (id) => {
			let r = (await st.get("i:" + id)) || { c: "", n: [], by: "" };
			if (!r.c) {
				for (let k = 0; k < 20 && !r.c; k++) {
					const b = crypto.getRandomValues(new Uint8Array(6)), c = [...b].map((x) => REF_CH[x % REF_CH.length]).join("");
					if (!(await st.get("c:" + c))) { r.c = c; await st.put("c:" + c, id); }
				}
				await st.put("i:" + id, r);
			}
			return r;
		};
		if (m.op === "use") {
			const c = String(m.c || "").toUpperCase();
			if (!REF_RE.test(c)) return J({ ok: 0, e: "ref" });
			const owner = await st.get("c:" + c);
			if (!owner || owner === m.id) return J({ ok: 0, e: "ref" });
			const o = await me(owner);
			if (!o.n.includes(m.id)) o.n.push(m.id);
			await st.put("i:" + owner, o);
			const r = await me(m.id);
			r.by = owner;
			await st.put("i:" + m.id, r);
			return J({ ok: 1 });
		}
		if (m.op === "me") { const r = await me(m.id); return J({ ok: 1, c: r.c, n: r.n.length, by: r.by ? 1 : 0 }); }
		return J({ ok: 0, e: "bad" });
	}
	refCall(body) { const ns = this.env.MY_DURABLE_OBJECT; return ns.get(ns.idFromName("refs"), { locationHint: PLACE }).fetch(new Request("https://room/refs", { method: "POST", body: JSON.stringify(body) })).then((r) => r.json()); }

	// (v27) 출석·주간 플레이타임 — acct() 가 열쇠를 확인한 뒤에만 부른다
	async att(m, now) {
		const st = this.ctx.storage, key = "at:" + m.id, day = Math.floor((now + KST) / DAY), wk = Math.floor((day - 4) / 7); // 1970-01-05 = 월요일
		const a = (await st.get(key)) || { n: 0, d: -1, wk, ms: 0, c: 0, lt: 0 };
		if (a.wk !== wk) { a.wk = wk; a.ms = 0; a.c = 0; }
		let e = "";
		if (m.op === "stamp") {
			if (a.d >= day) e = "done"; else { a.d = day; a.n++; }
		} else if (m.op === "ping") {
			const s = Math.max(0, Math.floor(Number(m.s)) || 0), max = a.lt ? Math.min(ATT_PING, Math.floor((now - a.lt) / 1000)) : 60; // 기기를 여러 대 켜도 실제 흐른 시간보다 많이 쌓이지 않는다
			a.ms = Math.min(7 * 86400, a.ms + Math.min(s, Math.max(0, max)));
			a.lt = now;
		} else if (m.op === "claim") {
			const k = Number(m.k);
			if (!Number.isInteger(k) || k < 0 || k >= ATT_NEED.length) e = "bad"; else if (a.c & (1 << k)) e = "done"; else if (a.ms < ATT_NEED[k]) e = "time"; else a.c |= 1 << k;
		} else if (m.op !== "get") e = "bad";
		if (!e && m.op !== "get") await st.put(key, a);
		return J({ ok: e ? 0 : 1, ...(e ? { e } : {}), n: a.n, st: a.d >= day ? 1 : 0, d: day, wk: a.wk, ms: a.ms, c: a.c, left: Math.ceil(((day + 1) * DAY - now - KST) / 1000) });
	}

	// (v28, 12-23 사용자) 방문·단계 집계 — 방 하나(stats). 아이디·이름·IP는 받지도 저장하지도 않는다.
	//   방문자 = 기기(브라우저)에서 만든 무작위 번호. "v:<번호>" = { f: 처음 온 날, m: 지나온 단계(비트), p: 1 휴대폰, d: { 날(KST): 플레이 초 }, t: 마지막 시간 보고 }
	async stats(request) {
		let m = null;
		try {
			m = JSON.parse((await request.text()).slice(0, 500));
		} catch (e) {
			m = null;
		}
		if (!m || typeof m !== "object") return J({ ok: 0, e: "bad" });
		const st = this.ctx.storage, now = Date.now(), day = Math.floor((now + KST) / DAY);
		if (m.op === "sum") return J({ ok: 1, day, ...statSum([...(await st.list({ prefix: "v:" })).values()], day) });
		if (typeof m.v !== "string" || !STAT_ID.test(m.v)) return J({ ok: 0, e: "bad" });
		const key = "v:" + m.v;
		let u = await st.get(key);
		if (!u) {
			const c = (await st.get("cnt")) || { d: day, n: 0 }; // 하루에 새로 받는 방문자 수 한도 (장난 막기)
			if (c.d !== day) {
				c.d = day;
				c.n = 0;
				for (const [k, o] of await st.list({ prefix: "v:" })) if (Math.max(...Object.keys(o.d).map(Number)) < day - STAT_KEEP) await st.delete(k);
			}
			if (++c.n > STAT_NEW) return J({ ok: 0, e: "full" });
			await st.put("cnt", c);
			u = { f: day, m: 0, p: m.p ? 1 : 0, d: {}, t: 0 };
		}
		const s = Math.max(0, Math.floor(Number(m.s)) || 0), max = u.t ? Math.min(180, Math.ceil((now - u.t) / 1000) + 5) : 90;
		u.m |= Math.max(0, Math.floor(Number(m.m)) || 0) & STAT_MASK;
		u.d[day] = Math.min(86400, (u.d[day] || 0) + Math.min(s, max));
		if (s) u.t = now;
		await st.put(key, u);
		return J({ ok: 1 });
	}

	// (v9) 계정: 만들기 · 로그인 · 읽기 · 저장 · 로그아웃
	async acct(request, path) {
		let m = null;
		try {
			m = JSON.parse((await request.text()).slice(0, ACCT_MAX + 2000));
		} catch (e) {
			return J({ ok: 0, e: "bad" });
		}
		if (!m || typeof m !== "object" || typeof m.id !== "string" || !ACCT_ID.test(m.id)) return J({ ok: 0, e: "id" });
		const st = this.ctx.storage, key = "u:" + m.id, now = Date.now();
		let u = await st.get(key);
		if (path === "/acct/signup") {
			if (typeof m.pw !== "string" || m.pw.length < 4 || m.pw.length > 32) return J({ ok: 0, e: "pw" });
			if (u) return J({ ok: 0, e: "taken" });
			if (typeof m.ref === "string" && m.ref) { // (v24) 추천인 코드
				let r = null;
				try { r = await this.refCall({ op: "use", id: m.id, c: m.ref }); } catch (e) { return J({ ok: 0, e: "server" }); }
				if (!r || !r.ok) return J({ ok: 0, e: "ref" });
			}
			const salt = rand(16), tok = rand(24);
			u = { salt, h: await pwHash(m.pw, salt), toks: [await sha(tok)], rev: 0, data: null, at: now, fail: 0, lock: 0 };
			await st.put(key, u);
			return J({ ok: 1, tok, rev: 0, data: null });
		}
		if (path === "/acct/login") {
			if (!u) return J({ ok: 0, e: "wrong" });
			if (u.lock > now) return J({ ok: 0, e: "wait", s: Math.ceil((u.lock - now) / 1000) });
			if (typeof m.pw !== "string" || m.pw.length > 32 || (await pwHash(m.pw, u.salt)) !== u.h) {
				u.fail = (u.fail || 0) + 1;
				if (u.fail >= 5) {
					u.fail = 0;
					u.lock = now + 60000; // 다섯 번 틀리면 1분 쉰다
				}
				await st.put(key, u);
				return J({ ok: 0, e: "wrong" });
			}
			const tok = rand(24);
			u.fail = 0;
			u.toks = [...u.toks, await sha(tok)].slice(-5);
			await st.put(key, u);
			return J({ ok: 1, tok, rev: u.rev, data: u.data });
		}
		if (!u || typeof m.tok !== "string" || !u.toks.includes(await sha(m.tok))) return J({ ok: 0, e: "auth" });
		if (path === "/acct/load") return J({ ok: 1, rev: u.rev, data: u.data });
		if (path === "/acct/ref") { try { return J(await this.refCall({ op: "me", id: m.id })); } catch (e) { return J({ ok: 0, e: "server" }); } } // (v24)
		if (path === "/acct/att") return this.att(m, now); // (v27)
		if (path === "/acct/who") return J({ ok: 1, has: typeof m.op === "string" && MK_OP.test(m.op) && typeof u.data === "string" && u.data.includes(m.op) ? 1 : 0 }); // (v13) 열쇠 확인만 — 바깥에서는 못 부름(아래 export default 가 /board/ 에서만 부른다)
		if (path === "/acct/save") {
			if (typeof m.data !== "string" || m.data.length > ACCT_MAX) return J({ ok: 0, e: "big" });
			if (u.data !== null && Math.floor(Number(m.rev)) !== u.rev) return J({ ok: 0, e: "conflict", rev: u.rev, data: u.data });
			// (v17, 12-12 사용자 '서버 초기화') 게임 v4.22부터 캐릭터 저장 이름이 chars.v2 → chars.v3. 옛 캐릭터가 든 저장이 새 저장으로 처음 바뀔 때 옛 것을 한 번 따로 남겨 둔다(되돌리기용, 지우지 않음)
			if (typeof u.data === "string" && u.data.includes(OLD_SAVE) && !m.data.includes(OLD_SAVE) && !(await st.get("old1:" + m.id))) await st.put("old1:" + m.id, { data: u.data, rev: u.rev, at: now });
			u.data = m.data;
			u.rev = (u.rev || 0) + 1;
			u.at = now;
			await st.put(key, u);
			return J({ ok: 1, rev: u.rev });
		}
		if (path === "/acct/pw") { // (v37, 12-31 사용자) 비밀번호 변경: 지금 비밀번호가 맞을 때만. 이 기기만 로그인된 채로 두고 다른 기기는 로그아웃
			if (u.lock > now) return J({ ok: 0, e: "wait", s: Math.ceil((u.lock - now) / 1000) });
			if (typeof m.np !== "string" || m.np.length < 4 || m.np.length > 32) return J({ ok: 0, e: "pw" });
			const was = u.h, h = await sha(m.tok), good = typeof m.pw === "string" && m.pw.length <= 32 && (await pwHash(m.pw, u.salt)) === was, salt = rand(16), nh = await pwHash(m.np, salt);
			u = await st.get(key); // 해시를 셈하는 동안 온 저장을 옛 것으로 덮지 않게 다시 읽는다
			if (!u || !u.toks.includes(h)) return J({ ok: 0, e: "auth" });
			if (!good || u.h !== was) {
				u.fail = (u.fail || 0) + 1;
				if (u.fail >= 5) {
					u.fail = 0;
					u.lock = now + 60000; // 로그인과 같이 다섯 번 틀리면 1분 쉰다
				}
				await st.put(key, u);
				return J({ ok: 0, e: "wrong" });
			}
			u.salt = salt;
			u.h = nh;
			u.toks = [h];
			u.fail = 0;
			await st.put(key, u);
			return J({ ok: 1 });
		}
		if (path === "/acct/logout") {
			const h = await sha(m.tok);
			u.toks = u.toks.filter((t) => t !== h);
			await st.put(key, u);
			return J({ ok: 1 });
		}
		return J({ ok: 0, e: "bad" });
	}

	async fetch(request) {
		if (new URL(request.url).pathname.startsWith("/acct/")) return this.acct(request, new URL(request.url).pathname);
		if (new URL(request.url).pathname.startsWith("/admin-")) return this.admin(request, new URL(request.url).pathname); // (v10)
		if (new URL(request.url).pathname === "/board-op") return this.board(request); // (v13)
		if (new URL(request.url).pathname === "/market-op") return this.market(request); // (v29) 거래소
		if (new URL(request.url).pathname === "/snow-op") return this.snow(request); // (v31) 마을 눈사람
		if (new URL(request.url).pathname === "/pow-op") return this.pow(request); // (v34) 전투력 순위
		if (new URL(request.url).pathname === "/pow-old") return this.powOld(request); // (v35) 옛 저장 읽기 (안에서만)
		if (new URL(request.url).pathname === "/ny-op") return this.ny(request); // (v39) 새해 마을 축복
		if (new URL(request.url).pathname === "/ny-tell") return this.nyHear(request);
		if (new URL(request.url).pathname === "/snow-tell") return this.snowHear(request);
		if (new URL(request.url).pathname === "/boss5") return this.boss5(request); // (v18)
		if (new URL(request.url).pathname === "/refs") return this.refs(request); // (v24) 추천인
		if (new URL(request.url).pathname === "/stats") return this.stats(request); // (v28) 방문·단계 집계
		if (new URL(request.url).pathname === "/wb-reset") { // (v14, 12-11 사용자) 개발자 계정이 여제를 다시 리젠 — 바깥에서는 못 부름(아래 /wbregen 이 개발자 확인 뒤 로비 방에만 부른다)
			if (new URL(request.url).searchParams.get("b") === "fb") { // (v15) 에르딘
				this.fbk = 0;
				await this.ctx.storage.put("fbk1", 0);
				this.tell(0, JSON.stringify({ t: "fbz" }));
				return J({ ok: 1 });
			}
			this.wbk = 0;
			await this.ctx.storage.put("wbk3", 0);
			this.tell(0, JSON.stringify({ t: "wbz" }));
			return J({ ok: 1 });
		}
		if (new URL(request.url).pathname === "/where") { // (v6) 이 방이 있는 데이터센터
			let colo = "?";
			try {
				const t = await (await fetch("https://cloudflare.com/cdn-cgi/trace")).text();
				colo = (/colo=([A-Z]+)/.exec(t) || [])[1] || "?";
			} catch (e) {
				// no way out from here
			}
			return new Response("room colo=" + colo, { status: 200, headers: { "content-type": "text/plain; charset=utf-8" } });
		}
		const url0 = new URL(request.url), path = url0.pathname, lobby = path === "/ws/lobby", raid = path.startsWith("/ws/raid-"), wb = path.startsWith("/ws/wb-");
		const pair = new WebSocketPair();
		const client = pair[0], server = pair[1];
		this.sweep(true); // (v5) 들어오기 전에 유령부터 정리 — 새 사람이 받는 명단에 유령이 없게
		const here = this.ctx.getWebSockets().filter((o) => !this.gone.has(o));
		const wu = wb && CODE.test(url0.searchParams.get("u") || "") ? url0.searchParams.get("u") : null; // (v11) 월드 보스: 내 번호(다시 들어올 때 자리 보장)
		if (wb) {
			await this.wbLoad();
			if (!this.kind) { this.kind = "wb"; await this.ctx.storage.put("kind", "wb"); }
		}
		if (lobby && !this.kind) { this.kind = "lobby"; await this.ctx.storage.put("kind", "lobby"); await this.wbNoteAlarm(); }
		const back = wb && wu && this.wb && this.wb.d[wu] && here.length < WB_CAPX; // (v11) 이미 싸운 사람은 꽉 차도 들어온다
		const cap = lobby ? LOBBY_CAP : raid ? RAID_CAP : path === "/ws/train-2" ? TOWN_CAP : CAP;
		if (here.length >= cap && !back) {
			server.accept();
			server.close(4001, "full");
			return new Response(null, { status: 101, webSocket: client });
		}
		this.ctx.acceptWebSocket(server); // 쉬는 동안에는 요금이 붙지 않는 방식(Hibernation)
		const id = 1 + Math.floor(Math.random() * 2147483646);
		server.serializeAttachment({ id, b: url0.searchParams.get("b") === "1" && !lobby ? 1 : 0, s: null, w: 0, n: 0, lobby, wb: wb ? 1 : 0, u: wu, nm: null, c: null, l: 0, at: null, lt: Date.now() });
		if (lobby) {
			const ww = wbWin(Date.now());
			if (this.wbk === undefined) this.wbk = (await this.ctx.storage.get("wbk3")) || 0; // (v12) 오늘 여제가 잡혔나 · (v12.1, 12-10 사용자 "다시 리젠") 저장 이름 wbk → wbk2 → wbk3(20:30) 로 바꿔 그 전 처치 기록을 비움
			if (this.fbk === undefined) this.fbk = (await this.ctx.storage.get("fbk1")) || 0; // (v15) 에르딘을 잡은 3시간 칸 번호
			if (this.xsb === undefined) this.xsb = (await this.ctx.storage.get("xsb1")) || null; // (v20) 산타 버프 [끝 시각, 잡은 사람]
			if (this.snw === undefined) this.snw = (await this.ctx.storage.get("snw1")) || 0; // (v31) 마을 눈사람 단계
			if (this.nyw === undefined) this.nyw = (await this.ctx.storage.get("nyw1")) || 0; // (v39) 새해 마을 축복 단계
			server.send(JSON.stringify({ t: "hi", id, lobby: 1, snw: [this.snw, SN_TO], ny: [this.nyw, NY_TO], v: 9, wb: [ww.T, ww.on, WB_LEN], wbk: this.wbk, fbk: this.fbk, xsb: this.xsb ? [this.xsb[0], this.xsb[1]] : null })); // (v11) 월드 보스 시간: [시작 시각, 지금 하는 중?, 길이] · (v12) wbk: 여제를 잡은 6시간 칸 번호
			return new Response(null, { status: 101, webSocket: client });
		}
		const who = [];
		for (const ws of here) {
			const a = ws.deserializeAttachment();
			if (a && a.s && !a.lobby) who.push(a.u ? [a.id, a.s, a.nm, a.u] : [a.id, a.s]);
		}
		server.send(JSON.stringify({ t: "hi", id, cap, who, v: 9, mob: 1, bt: 1 })); // (v25) bt: 몬스터 묶음 'mm' 받음 // (v21) mob: 서버가 몬스터 체력·처치를 센다
		if (this.mobs) { // (v22) 들어온 사람에게 몬스터 표: [번호, 체력, 죽은 지 몇 ms(살아 있으면 -1)]
			const now = Date.now();
			if (this.mobsEmpty && now - this.mobsEmpty > MOB_KEEP) this.mobs = null;
			else if (this.mobs.size) server.send(JSON.stringify({ t: "mst", l: [...this.mobs].map(([n, e]) => [n, Math.round(e.hp), e.d ? Math.min(3600000, now - (e.at || now)) : -1]) }));
		}
		this.mobsEmpty = 0;
		if (wb) { this.wbTick(); try { server.send(this.wbState()); } catch (e) { /* closing */ } const r = this.wbResultFor(wu); if (r) try { server.send(r); } catch (e) { /* closing */ } }
		return new Response(null, { status: 101, webSocket: client });
	}

	// 누군가의 상태나 사건이 왔다: 검사하고, (상태는) 기억해 두고, 같은 방의 다른 사람들에게 전달
	async webSocketMessage(ws, message) {
		if (typeof message !== "string" || message.length > (message.startsWith('{"t":"v"') || message.startsWith('{"t":"e","k":"mm"') ? VFX_LEN : MAX_LEN)) return;
		const at = ws.deserializeAttachment();
		if (!at) return;
		at.lt = Date.now(); // (v5) 마지막으로 소식이 온 때
		if (message === "p") {
			ws.serializeAttachment(at);
			try {
				ws.send("o");
			} catch (e) {
				// closing
			}
			this.sweep(false);
			return;
		}
		const sec = Math.floor(Date.now() / 1000);
		if (at.w !== sec) {
			at.w = sec;
			at.n = 0;
		}
		at.n++;
		let m = null;
		if (at.n <= MAX_RATE) {
			try {
				m = JSON.parse(message);
			} catch (e) {
				m = null;
			}
		}
		this.sweep(false);
		if (at.lobby) {
			this.lobbyMessage(ws, at, m);
			return;
		}
		if (at.wb && m && typeof m === "object" && m.t === "wh") { // (v11) 월드 보스 피해
			await this.wbLoad();
			this.wbHit(ws, at, m);
			return;
		}
		const ch = cleanChat(m);
		if (ch) { // (v6) 채팅: 너무 잦으면 버린다
			const now = Date.now();
			if (now - (at.ct || 0) < CHAT_GAP) {
				ws.serializeAttachment(at);
				return;
			}
			at.ct = now;
			ws.serializeAttachment(at);
			this.tell(at.id, JSON.stringify({ t: "c", id: at.id, s: ch }));
			return;
		}
		const vf = cleanVfx(m);
		if (vf) { // (v19) 이펙트 묶음: 기억하지 않고 전달만
			ws.serializeAttachment(at);
			this.tell(at.id, JSON.stringify({ t: "v", id: at.id, v: vf }));
			return;
		}
		const s = clean(m), ev = s ? null : cleanEvent(m), nm = s || ev ? null : cleanName(m);
		if (s) at.s = s;
		if (nm) {
			at.u = nm.u;
			at.nm = nm.n;
		}
		ws.serializeAttachment(at);
		if (s) this.tell(at.id, JSON.stringify({ t: "s", id: at.id, ...s }), "s" + at.id + "|" + s.a + "|" + s.q); // (v25) 같은 동작 안에서 걷기만 바뀐 상태는 묶음 안에서 최신 것 하나만 // (v6.3) 정리된 그대로(높이 y 포함)
		else if (ev && (ev.k === "mr" || ev.k === "md")) this.mobMsg(ev); // (v21) 몬스터 등록·방장이 직접 쓰러뜨림 — 서버만 받음(전달 안 함)
		else if (ev) {
			this.tell(at.id, JSON.stringify({ t: "e", id: at.id, k: ev.k, v: ev.v })); // 사건은 기억하지 않고 전달만 한다
			if (ev.k === "mhs") this.mobHit(at.id, ev.v); // (v21) 몬스터 피해: 서버가 체력을 센다
		}
		else if (nm) this.tell(at.id, JSON.stringify({ t: "n", id: at.id, u: nm.u, n: nm.n }));
	}

	// (v4) 로비에 온 메시지
	//   { t: "me", u, n, c, l, w }  나는 누구(번호·닉네임·직업·레벨)이고 어디(장소-방) 있다 — 기억해 둔다
	//   { t: "q", l: [번호…] }       이 사람들 지금 접속해 있나? → { t: "qa", l: [[번호, 닉네임, 직업, 레벨, 장소]…] } (접속한 사람만)
	//   { t: "d", to, k, v, s }      번호 to 인 사람에게 쪽지 → 그 사람에게 { t: "d", from, n, c, l, w, k, v, s }. 없으면 나에게 { t: "nf", to, k }
	lobbyMessage(ws, at, m) {
		if (!m || typeof m !== "object") return;
		if (m.t === "fbx") { // (v15, 12-11 사용자) 월드 보스 '에르딘' 처치: 서버 전체에서 다음 3시간 칸까지 닫힌다 (v30, 그 전에는 6시간)
			const s = Math.floor(Date.now() / FB_SLOT);
			if (m.s !== s || this.fbk === s) return;
			this.fbk = s;
			this.ctx.storage.put("fbk1", s);
			this.tell(0, JSON.stringify({ t: "fbx", s }));
			return;
		}
		if (m.t === "wbx") { // (v12) 월드 보스 '타락한 여제' 처치: 서버 전체에서 다음 6시간 칸(한국 03·09·15·21시)까지 닫힌다 (v30, 그 전에는 다음 날 09:00)
			const d = Math.floor(Date.now() / WB_SLOT);
			if (m.d !== d || this.wbk === d) return;
			this.wbk = d;
			this.ctx.storage.put("wbk3", d);
			this.tell(0, JSON.stringify({ t: "wbx", d }));
			return;
		}
		if (m.t === "me") {
			if (typeof m.u !== "string" || !CODE.test(m.u) || typeof m.n !== "string" || !NAME.test(m.n)) return;
			const pl = typeof m.w === "string" ? MAPNO.exec(m.w) : null; // (v38) 아래 WHERE 에 안 맞아 자기소개가 안 받아져도 있는 맵은 기억
			if (pl && at.mp !== pl[1]) { at.mp = pl[1]; ws.serializeAttachment(at); }
			if (typeof m.c !== "string" || !CLASS.test(m.c) || typeof m.w !== "string" || !WHERE.test(m.w)) return;
			at.u = m.u;
			at.nm = m.n;
			at.c = m.c;
			at.l = Math.max(1, Math.min(999, Math.floor(Number(m.l)) || 1)); // (v11) 99 → 999 (게임 v3.27·v3.58 때 남은 일)
			at.at = m.w;
			ws.serializeAttachment(at);
			return;
		}
		if (m.t === "oc") { // (v23, 12-18 사용자) 지금 게임에 접속한 모든 플레이어 수 = 로비 연결 수(자기소개가 서버 규칙에 안 맞는 지역 맵 사람도 센다) (게임은 개발자 계정만 묻고 보여 준다)
			let n = 0;
			for (const o of this.ctx.getWebSockets()) {
				if (this.gone && this.gone.has(o)) continue;
				const a = o === ws ? at : o.deserializeAttachment();
				if (a && a.lobby) n++;
			}
			try { ws.send(JSON.stringify({ t: "oc", n })); } catch (e) { /* closing */ }
			return;
		}
		if (m.t === "mc") { // (v38, 12-31 사용자 "각 맵마다 몇명이 있는지도 알수있어") 맵마다 지금 있는 사람 수. n = 로비 전체 (게임은 개발자 전용 캐릭터 '탐험가'만 묻고 보여 준다)
			const c = {};
			let n = 0;
			for (const o of this.ctx.getWebSockets()) {
				if (this.gone && this.gone.has(o)) continue;
				const a = o === ws ? at : o.deserializeAttachment();
				if (!a || !a.lobby) continue;
				n++;
				if (a.mp) c[a.mp] = (Object.hasOwn(c, a.mp) ? c[a.mp] : 0) + 1;
			}
			try { ws.send(JSON.stringify({ t: "mc", m: c, n })); } catch (e) { /* closing */ }
			return;
		}
		ws.serializeAttachment(at);
		if (!at.u) return; // 자기소개 전에는 묻거나 쪽지를 보낼 수 없다
		if (m.t === "xsk") { // (v20, 12-17 사용자) 크리스마스 산타 처치: 서버 전체 경험치 +50% 1시간(다시 잡으면 그때부터 1시간), 모두에게 누가 잡았는지 알림
			const now = Date.now();
			if (this.xsb && now - this.xsb[2] < 30000) return; // 30초 안에 또 오면 무시 [임시]
			const n = String(at.nm || "").slice(0, 16);
			this.xsb = [now + 3600000, n, now];
			this.ctx.storage.put("xsb1", this.xsb);
			this.tell(0, JSON.stringify({ t: "xsk", u: this.xsb[0], n }));
			return;
		}
		if (m.t === "rc" || m.t === "rj" || m.t === "rx") { // (v7) 레이드 방: 만들기 · 참여 · 나감 · (v8) 가득 찼거나 이미 출발한 방에는 못 들어간다
			at.rd = null;
			if (m.t !== "rx" && typeof m.id === "string" && RAID.test(m.id)) {
				if (m.t === "rc" && (m.b === "boss" || m.b === "boss2" || m.b === "arena")) at.rd = { id: m.id, b: m.b, h: 1, r: 0, s: 0 };
				else {
					let n = 0, started = 0, b = "";
					for (const o of this.ctx.getWebSockets()) {
						if (o === ws || (this.gone && this.gone.has(o))) continue;
						const a = o.deserializeAttachment();
						if (a && a.rd && a.rd.id === m.id) { n++; if (a.rd.s) started = 1; if (a.rd.h) b = a.rd.b; }
					}
					if (m.re !== 1 && (n >= (b === "arena" ? 2 : RAID_CAP) || started || !b)) { try { ws.send(JSON.stringify({ t: "rf", id: m.id, why: !b ? 2 : started ? 1 : 0 })); } catch (e) { /* closing */ } }
					else at.rd = { id: m.id, h: 0, r: 0, s: m.re === 1 ? 1 : 0 };
				}
			}
			ws.serializeAttachment(at);
			return;
		}
		if (m.t === "ra") { // (v2.33 게임) 아레나 방: 같은 방 사람에게 한마디 (채팅 · 내 정보 · 공정모드)
			if (!at.rd || typeof m.k !== "string" || !/^[a-z]{1,4}$/.test(m.k)) return;
			const v = nums(m.v === undefined ? [] : m.v), s2 = m.s === undefined ? "" : m.s;
			if (!v || typeof s2 !== "string" || s2.length > 80 || /[\u0000-\u001f\u007f\u2028\u2029]/.test(s2)) return;
			const text = JSON.stringify({ t: "ra", from: at.u, n: at.nm, k: m.k, v, s: s2 });
			for (const o of this.ctx.getWebSockets()) {
				if (o === ws || (this.gone && this.gone.has(o))) continue;
				const a = o.deserializeAttachment();
				if (a && a.rd && a.rd.id === at.rd.id) { try { o.send(text); } catch (e) { /* closing */ } }
			}
			return;
		}
		if (m.t === "rr") { // (v8) 준비 완료 / 취소
			if (at.rd) { at.rd.r = m.v ? 1 : 0; ws.serializeAttachment(at); }
			return;
		}
		if (m.t === "rm" || m.t === "rs") { // (v8) 내 레이드 방의 사람들 · 방장의 출발 신호
			if (!at.rd) return;
			const mem = [];
			for (const o of this.ctx.getWebSockets()) {
				if (this.gone && this.gone.has(o)) continue;
				const a = o === ws ? at : o.deserializeAttachment();
				if (a && a.rd && a.rd.id === at.rd.id) mem.push([o, a]);
			}
			if (m.t === "rs") {
				if (!at.rd.h || mem.some(([, a]) => !a.rd.h && !a.rd.r)) return; // 방장만, 모두 준비했을 때만
				for (const [o, a] of mem) {
					a.rd.s = 1;
					o.serializeAttachment(a);
					try { o.send(JSON.stringify({ t: "rg", id: at.rd.id, b: at.rd.b })); } catch (e) { /* closing */ }
				}
				return;
			}
			const host = mem.find(([, a]) => a.rd.h);
			try { ws.send(JSON.stringify({ t: "rm", id: at.rd.id, b: host ? host[1].rd.b : "", l: mem.slice(0, RAID_CAP + 2).map(([, a]) => [a.u, a.nm, a.c, a.l, a.rd.r ? 1 : 0, a.rd.h ? 1 : 0]) })); } catch (e) { /* closing */ }
			return;
		}
		if (m.t === "rl") { // (v7) 열린 레이드 방 목록 (자리가 남고 아직 출발하지 않은 것만)
			if (m.b !== "boss" && m.b !== "boss2" && m.b !== "arena") return;
			const rooms = new Map(), count = new Map(), gone = new Set();
			for (const o of this.ctx.getWebSockets()) {
				if (this.gone && this.gone.has(o)) continue;
				const a = o.deserializeAttachment();
				if (!a || !a.rd) continue;
				count.set(a.rd.id, (count.get(a.rd.id) || 0) + 1);
				if (a.rd.s) gone.add(a.rd.id);
				if (a.rd.h && a.rd.b === m.b) rooms.set(a.rd.id, a.nm);
			}
			const l = [...rooms.entries()].filter(([id]) => !gone.has(id)).map(([id, nm]) => [id, nm, count.get(id) || 1]).filter((r) => r[2] < (m.b === "arena" ? 2 : RAID_CAP)).slice(0, 12);
			try {
				ws.send(JSON.stringify({ t: "rl", b: m.b, l }));
			} catch (e) {
				// closing
			}
			return;
		}
		if (m.t === "q") {
			if (!Array.isArray(m.l) || m.l.length > 12) return;
			const want = new Set(m.l.filter((u) => typeof u === "string" && CODE.test(u)));
			const seen = new Map();
			for (const o of this.ctx.getWebSockets()) {
				const a = o.deserializeAttachment();
				if (a && a.u && want.has(a.u)) seen.set(a.u, [a.u, a.nm, a.c, a.l, a.at]);
			}
			try {
				ws.send(JSON.stringify({ t: "qa", l: [...seen.values()] }));
			} catch (e) {
				// closing
			}
			return;
		}
		if (m.t === "d") {
			if (typeof m.to !== "string" || !CODE.test(m.to) || m.to === at.u) return;
			if (typeof m.k !== "string" || !/^[a-z]{1,6}$/.test(m.k)) return;
			const v = nums(m.v === undefined ? [] : m.v);
			const s = m.s === undefined ? "" : m.s;
			if (!v || typeof s !== "string" || !NOTE.test(s)) return;
			const text = JSON.stringify({ t: "d", from: at.u, n: at.nm, c: at.c, l: at.l, w: at.at, k: m.k, v, s });
			let sent = 0;
			for (const o of this.ctx.getWebSockets()) {
				const a = o.deserializeAttachment();
				if (!a || a.u !== m.to || o === ws) continue;
				try {
					o.send(text);
					sent++;
				} catch (e) {
					// that connection is closing
				}
			}
			if (!sent) {
				try {
					ws.send(JSON.stringify({ t: "nf", to: m.to, k: m.k }));
				} catch (e) {
					// closing
				}
			}
		}
	}

	async webSocketClose(ws, code, reason, wasClean) {
		this.left(ws);
		try {
			if (code >= 1000 && code < 5000 && ![1004, 1005, 1006, 1015].includes(code)) ws.close(code, reason);
			else ws.close();
		} catch (e) {
			// already closed
		}
	}

	async webSocketError(ws, error) {
		this.left(ws);
	}

	// ───────── (v11) 월드 보스 ─────────
	// 게임 → 서버: { t: "wh", p: 부위(0~3) 또는 핵(4), d: 피해 }  (방에 들어올 때 주소 뒤에 ?u=내번호 — 죽고 다시 들어와도 기여도가 이어진다)
	// 서버 → 게임: { t: "wbs", T, on, end, L, h: [부위 체력 4], mh, c: 핵 체력, mc, rg: 다음 부위 재생 시각(0 = 분노 아님), now }  — 바뀔 때 0.25초에 한 번까지
	//              { t: "wbk", p, n }  부위 p 를 n 이 부숨 · { t: "wbg", p }  분노: 부위 p 가 되살아남
	//              { t: "wbr", win, me: [순위, 피해, 등급, [내가 부순 부위…]], n: 참가 인원, top: [[이름, 피해]…5] }  끝났을 때 (늦게 들어와도 받음)
	// 로비: hi 에 wb: [시작 시각, 하는 중?, 길이] · 소환 10분 전과 시작 때 { t: "wbn", T, on }
	async wbLoad() {
		if (this.wb === undefined) this.wb = (await this.ctx.storage.get("wb")) || null;
	}

	wbTick() {
		const now = Date.now(), ww = wbWin(now);
		if (ww.on && (!this.wb || this.wb.T !== ww.T)) {
			this.wb = { T: ww.T, h: WB_PART.slice(), c: WB_CORE, d: {}, pb: {}, end: 0, rg: 0 };
			this.wbSave(true);
			this.wbArm();
		}
		const w = this.wb;
		if (!w || w.end) return;
		if (now >= w.T + WB_LEN) { this.wbFinish(false); return; }
		if (w.rg && now >= w.rg) { // 분노: 부서진 부위 하나가 되살아난다
			const dead = [0, 1, 2, 3].filter((i) => w.h[i] <= 0);
			if (dead.length) {
				const p = dead[Math.floor(Math.random() * dead.length)];
				w.h[p] = Math.ceil(WB_PART[p] / 2);
				this.tell(0, JSON.stringify({ t: "wbg", p }));
			}
			w.rg = now + WB_REGEN;
			this.wbSave(true);
			this.wbSoon();
			this.wbArm();
		}
	}

	wbState() {
		const w = this.wb, now = Date.now(), ww = wbWin(now);
		if (!w) return JSON.stringify({ t: "wbs", T: ww.T, on: ww.on, end: 0, L: WB_LEN, h: WB_PART, mh: WB_PART, c: WB_CORE, mc: WB_CORE, rg: 0, now });
		return JSON.stringify({ t: "wbs", T: w.T, on: ww.on && ww.T === w.T ? 1 : 0, end: w.end, L: WB_LEN, h: w.h, mh: WB_PART, c: w.c, mc: WB_CORE, rg: w.rg, now });
	}

	wbHit(ws, at, m) {
		this.wbTick();
		const w = this.wb;
		if (!w || w.end) return;
		const p = Math.floor(Number(m.p)), d0 = Number(m.d);
		if (!(p >= 0 && p <= 4) || !Number.isFinite(d0) || d0 <= 0) return;
		const u = at.u || "i" + at.id, nm = at.nm || "?";
		let d = Math.min(WB_HITMAX, Math.floor(d0));
		if (p < 4) {
			if (w.h[p] <= 0) return;
			d = Math.min(d, w.h[p]);
			w.h[p] -= d;
			if (w.h[p] <= 0) {
				w.h[p] = 0;
				w.pb[p] = u;
				this.tell(0, JSON.stringify({ t: "wbk", p, n: nm }));
			}
		} else {
			if (w.h.some((x) => x > 0)) return; // 부위가 남아 있으면 핵은 봉인 (피해 0)
			d = Math.min(d, w.c);
			w.c -= d;
			if (!w.rg && w.c > 0 && w.c <= WB_CORE * WB_RAGE) { w.rg = Date.now() + WB_REGEN; this.wbArm(); }
		}
		const e = w.d[u] || [0, nm];
		e[0] += d;
		e[1] = nm;
		w.d[u] = e;
		if (w.c <= 0) { w.c = 0; this.wbFinish(true); return; }
		this.wbSave(false);
		this.wbSoon();
	}

	wbFinish(win) {
		const w = this.wb;
		w.end = win ? 1 : 2;
		w.rg = 0;
		this.wbSave(true);
		const st = this.wbState();
		for (const o of this.ctx.getWebSockets()) {
			if (this.gone && this.gone.has(o)) continue;
			const a = o.deserializeAttachment();
			if (!a || !a.wb) continue;
			try { o.send(st); const r = this.wbResultFor(a.u || "i" + a.id); if (r) o.send(r); } catch (e) { /* closing */ }
		}
	}

	wbResultFor(u) {
		const w = this.wb;
		if (!w || !w.end) return null;
		const list = Object.entries(w.d).sort((a, b) => b[1][0] - a[1][0]);
		const total = list.reduce((s, x) => s + x[1][0], 0) || 1;
		const i = list.findIndex((x) => x[0] === u);
		const me = i < 0 ? [0, 0, "-", []] : [i + 1, list[i][1][0], wbGrade(w.end === 1, i + 1, list[i][1][0] / total), Object.keys(w.pb).filter((k) => w.pb[k] === u).map(Number)];
		return JSON.stringify({ t: "wbr", win: w.end === 1 ? 1 : 0, me, n: list.length, top: list.slice(0, 5).map((x) => [x[1][1], x[1][0]]) });
	}

	// 바뀐 상태를 0.25초에 한 번까지 모두에게
	wbSoon() {
		if (this.wbT) return;
		this.wbT = setTimeout(() => {
			this.wbT = null;
			this.tell(0, this.wbState());
		}, 250);
	}

	// 저장: 큰 일은 바로, 피해는 2초에 한 번까지 (방이 잠들거나 다시 켜져도 체력이 남게)
	wbSave(now) {
		const go = () => { this.wbS = null; this.wbSL = Date.now(); this.ctx.storage.put("wb", this.wb); };
		if (now) { if (this.wbS) { clearTimeout(this.wbS); } go(); return; }
		if (this.wbS) return;
		this.wbS = setTimeout(go, Math.max(0, 2000 - (Date.now() - (this.wbSL || 0))));
	}

	// 다음에 깨어날 때: 분노 재생 또는 제한 시간 끝
	wbArm() {
		const w = this.wb;
		if (!w || w.end) return;
		const t = Math.min(w.rg || Infinity, w.T + WB_LEN);
		this.ctx.storage.setAlarm(t);
	}

	// 로비: 다음 알림(소환 10분 전 / 시작) 시각에 깨어나기
	async wbNoteAlarm() {
		const now = Date.now(), ww = wbWin(now);
		const nx = ww.on ? wbWin(ww.T + WB_LEN).T : ww.T;
		const t = [ww.on ? 0 : ww.T - WB_NOTE, ww.on ? 0 : ww.T, nx - WB_NOTE, nx].filter((x) => x > now + 500).sort((a, b) => a - b)[0];
		await this.ctx.storage.setAlarm(t);
	}

	async alarm() {
		if (!this.kind) this.kind = (await this.ctx.storage.get("kind")) || "";
		if (this.kind === "lobby") {
			const ww = wbWin(Date.now() + 2000);
			const text = JSON.stringify({ t: "wbn", T: ww.T, on: ww.on });
			for (const o of this.ctx.getWebSockets()) {
				if (this.gone && this.gone.has(o)) continue;
				try { o.send(text); } catch (e) { /* closing */ }
			}
			await this.wbNoteAlarm();
		} else if (this.kind === "wb") {
			await this.wbLoad();
			this.wbTick();
			this.tell(0, this.wbState());
			this.wbArm();
		}
	}

	// (v5) 소식이 끊긴 연결(유령)을 닫고 나갔다고 알린다. now: 새 사람이 들어올 때는 바로, 메시지가 올 때는 5초에 한 번만
	sweep(now) {
		if (!this.gone) this.gone = new Set();
		const t = Date.now();
		if (!now && this.swept && t - this.swept < 5000) return;
		this.swept = t;
		for (const o of this.ctx.getWebSockets()) {
			if (this.gone.has(o)) continue;
			const a = o.deserializeAttachment();
			if (!a) continue;
			let last = a.lt || 0;
			try {
				const r = this.ctx.getWebSocketAutoResponseTimestamp(o); // 방을 깨우지 않고 답한 "p" 의 시각
				if (r) last = Math.max(last, r.getTime());
			} catch (e) {
				// not available here
			}
			if (last && t - last > (a.lobby ? LOBBY_STALE : STALE)) {
				this.gone.add(o);
				try {
					o.close(4002, "stale");
				} catch (e) {
					// already closed
				}
				this.left(o);
			}
		}
	}

	// 나간 사람을 다른 사람들에게 알린다 (로비는 알리지 않는다 — 친구 목록은 물어볼 때 다시 확인한다)
	left(ws) {
		const at = ws.deserializeAttachment();
		if (at && !at.lobby) this.tell(at.id, JSON.stringify({ t: "bye", id: at.id }));
		if (at && !at.lobby && this.mobs && !this.ctx.getWebSockets().some((o) => o !== ws && !(this.gone && this.gone.has(o)))) this.mobsEmpty = Date.now(); // (v22) 방이 비어도 5분은 기억(죽은 시각·체력), 그 뒤 들어오면 비움
	}

	// ───────── (v21, 12-17 사용자 "서버가 체력·처치만 맡기") 몬스터 체력·처치 ─────────
	// 움직임은 방장 화면이 정하고, 체력과 '쓰러짐'은 서버가 센다. 기록은 메모리에만(방이 쉬다 깨면 비고, 방장이 5초마다 다시 등록)
	// 게임 → 서버: { t:"e", k:"mr", v:[번호, 체력%10만, 체력/10만, 최대%10만, 최대/10만] ×2 } 등록 — 기록이 없거나 쓰러진 칸만 받음(살아 있으면 서버 값 유지)
	//              { t:"e", k:"md", v:[번호…] } 방장이 직접 쓰러뜨림(서버 기록도 쓰러짐) · { t:"e", k:"mhs", v:[번호×2+강타, ±피해] ×6 } 피해(전과 같이 다른 사람에게도 전달)
	// 서버 → 모두(보낸 사람 포함): { t:"ms", h:[[번호, 체력]…], k:[[번호, 쓰러뜨린 사람 번호, 방향]…] }
	mobMsg(ev) {
		if (!this.mobs) this.mobs = new Map();
		const v = ev.v;
		if (ev.k === "md") {
			for (const n of v) { const e = this.mobs.get(n); if (e && !e.d) { e.hp = 0; e.d = 1; e.at = Date.now(); } }
			return;
		}
		for (let i = 0; i + 5 <= v.length; i += 5) {
			const n = v[i], hp = Math.round(v[i + 1] + v[i + 2] * 100000), mx = Math.round(v[i + 3] + v[i + 4] * 100000);
			if (!Number.isInteger(n) || n < 0 || n > 400 || !(mx > 0) || mx > 1e11 || !(hp > 0)) continue;
			const e = this.mobs.get(n);
			if (e && !e.d) continue;
			if (!e && this.mobs.size >= 400) continue;
			this.mobs.set(n, { hp: Math.min(hp, mx), mx, d: 0 });
		}
	}
	mobHit(from, v) {
		if (!this.mobs || !this.mobs.size) return;
		const h = new Map(), k = [];
		for (let i = 0; i + 2 <= v.length; i += 2) {
			const n = Math.floor(v[i] / 2), dmg = Math.abs(v[i + 1]), e = this.mobs.get(n);
			if (!e || e.d || !(dmg > 0)) continue;
			e.hp -= dmg;
			if (e.hp <= 0) { e.hp = 0; e.d = 1; e.at = Date.now(); k.push([n, from, v[i + 1] < 0 ? -1 : 1]); h.delete(n); }
			else h.set(n, Math.round(e.hp));
		}
		if (h.size || k.length) this.tell(0, JSON.stringify({ t: "ms", h: [...h], k }));
	}

	// 보낸 사람(번호 from)을 뺀 방 안의 모두에게 보낸다
	// (v25, 12-21 렉) ?b=1 로 들어온 게임에게는 바로 보내지 않고 BATCH_MS 동안 모아 배열 하나로 보낸다(옛 게임은 전처럼 하나씩).
	// key: 같은 key 가 묶음에 이미 있으면 그 자리를 새 글로 바꾼다(걷기 상태처럼 최신 것만 있으면 되는 것)
	tell(from, text, key) {
		let q = false;
		for (const o of this.ctx.getWebSockets()) {
			if (this.gone && this.gone.has(o)) continue;
			const a = o.deserializeAttachment();
			if (!a || a.id === from) continue;
			if (a.b) { q = true; continue; }
			try {
				o.send(text);
			} catch (e) {
				// that connection is closing
			}
		}
		if (!q) return;
		if (!this.oq) { this.oq = []; this.oqk = new Map(); }
		const i = key ? this.oqk.get(key) : undefined;
		if (i !== undefined) this.oq[i][1] = text;
		else { if (key) this.oqk.set(key, this.oq.length); this.oq.push([from, text]); }
		if (!this.oqT) this.oqT = setTimeout(() => this.flushOut(), BATCH_MS);
	}
	flushOut() {
		const Q = this.oq || [];
		this.oq = []; this.oqk = new Map(); this.oqT = null;
		if (!Q.length) return;
		for (const o of this.ctx.getWebSockets()) {
			if (this.gone && this.gone.has(o)) continue;
			const a = o.deserializeAttachment();
			if (!a || !a.b) continue;
			const l = [];
			for (const [f, t] of Q) if (f !== a.id) l.push(t);
			if (!l.length) continue;
			try {
				o.send(l.length === 1 ? l[0] : "[" + l.join(",") + "]");
			} catch (e) {
				// that connection is closing
			}
		}
	}
}

// (v10) 관리자 화면과 관리자 요청
const KST = 9 * 3600e3, DAY = 864e5, ATT_NEED = [3600, 3 * 3600, 5 * 3600, 10 * 3600], ATT_PING = 180; // (v27) 주간 플레이타임 칸(초) · 한 번에 더할 수 있는 최대 초
// (v28) 방문·단계 집계. 단계 비트 번호 = STAT_STEP 순서 (게임의 stats.js 와 같아야 한다)
const STAT_ID = /^[a-z0-9]{16}$/, STAT_NEW = 20000, STAT_KEEP = 60, STAT_STEP = ["게임 주소 열기", "로딩 끝(시작 화면)", "게임 시작 누름", "계정 만듦", "캐릭터 만듦", "마을 도착", "첫 퀘스트 받음", "숲 입구 도착", "슬라임 1마리 처치", "첫 퀘스트 완료", "튜토리얼 완료", "Lv10 달성"], STAT_DIE = 12, STAT_SKIP = 13, STAT_OLD = 14, STAT_MASK = (1 << 15) - 1;
function statSum(all, day) {
	const med = (a) => (a.length ? a.sort((x, y) => x - y)[a.length >> 1] : 0), days = [];
	for (let d = day; d > day - 14; d--) {
		const on = all.filter((u) => d in u.d), sec = on.map((u) => u.d[d]).filter((x) => x > 0), nw = all.filter((u) => u.f === d && !(u.m & (1 << STAT_OLD)));
		if (!on.length) continue;
		days.push({
			d, on: on.length, play: sec.length, avg: sec.length ? Math.round(sec.reduce((a, b) => a + b, 0) / sec.length) : 0, med: med(sec),
			nw: nw.length, phone: nw.filter((u) => u.p).length, step: STAT_STEP.map((_, i) => nw.filter((u) => u.m & (1 << i)).length),
			die: nw.filter((u) => u.m & (1 << STAT_DIE)).length, skip: nw.filter((u) => u.m & (1 << STAT_SKIP)).length,
			next: d < day ? nw.filter((u) => d + 1 in u.d).length : null,
		});
	}
	return { step: STAT_STEP, days };
}
const ACCT_CH = "abcdefghijklmnopqrstuvwxyz0123456789"; // 계정 방 이름의 끝 글자 (acct-<아이디 첫 글자>)
async function adminRoute(request, url, ns) {
	if (url.pathname === "/admin" && request.method === "GET") return new Response(ADMIN_PAGE, { status: 200, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-frame-options": "DENY", "referrer-policy": "no-referrer" } });
	if (request.method !== "POST" || !/^\/admin\/(list|reset|stats)$/.test(url.pathname)) return J({ ok: 0, e: "bad" }, 404);
	if (!ns) return J({ ok: 0, e: "server" }, 500);
	let m = null;
	try {
		m = JSON.parse((await request.text()).slice(0, 1000));
	} catch (e) {
		m = null;
	}
	if (!m || typeof m !== "object" || typeof m.key !== "string") return J({ ok: 0, e: "key" });
	const call = (name, path, body) => ns.get(ns.idFromName(name), { locationHint: PLACE }).fetch(new Request("https://room" + path, { method: "POST", body: JSON.stringify(body) })).then((r) => r.json());
	try {
		const g = await call("admin", "/admin-gate", { key: m.key });
		if (!g.ok) return J(g);
		if (url.pathname === "/admin/stats") return J(await call("stats", "/stats", { op: "sum" })); // (v28)
		if (url.pathname === "/admin/reset") {
			if (typeof m.id !== "string" || !ACCT_ID.test(m.id)) return J({ ok: 0, e: "id" });
			return J(await call("acct-" + m.id[0], "/admin-reset", { id: m.id }));
		}
		const parts = await Promise.all([...ACCT_CH].map((c) => call("acct-" + c, "/admin-list", {}).catch(() => ({ ok: 0 }))));
		const l = [];
		let miss = 0;
		for (const r of parts) {
			if (r && r.ok) l.push(...r.l);
			else miss++;
		}
		l.sort((a, b) => (a[0] < b[0] ? -1 : 1));
		return J({ ok: 1, l, miss });
	} catch (e) {
		return J({ ok: 0, e: "server" }, 500);
	}
}

const ADMIN_PAGE = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>Pixelia 관리자</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#141418;color:#ddd;font:16px/1.5 system-ui,sans-serif;padding:18px;max-width:520px;margin:auto}
h1{font-size:20px;margin:0 0 14px}label{display:block;margin:12px 0 4px;color:#aaa;font-size:14px}
input{width:100%;padding:12px;font-size:16px;background:#22222a;color:#fff;border:1px solid #444;border-radius:8px}
button{width:100%;margin-top:12px;padding:13px;font-size:16px;border:0;border-radius:8px;background:#3a3a48;color:#fff}
button.go{background:#7a2b2b}button:disabled{opacity:.5}
#out{margin-top:16px;padding:12px;background:#1d1d24;border-radius:8px;min-height:44px;white-space:pre-wrap;word-break:break-all}
.pw{font:bold 30px monospace;letter-spacing:3px;color:#ffd36b;display:block;margin:8px 0}
.err{color:#ff8a80}table{width:100%;border-collapse:collapse;font-size:14px}td{padding:6px 4px;border-bottom:1px solid #2c2c36}
.small{color:#888;font-size:13px}
</style></head><body>
<h1>Pixelia 관리자 <span class="small">서버 v28</span></h1>
<label for="k">관리자 키</label><input id="k" type="password" autocomplete="off">
<label for="i">아이디</label><input id="i" autocapitalize="off" autocomplete="off" spellcheck="false" maxlength="12" placeholder="영문 소문자·숫자 4~12자">
<button id="reset" class="go">임시 비밀번호 발급</button>
<button id="list">아이디 목록 보기</button>
<button id="stats">플레이어 통계 보기</button>
<div id="out" class="small">관리자 키는 이 화면을 닫으면 지워져요.</div>
<script>
const $=(id)=>document.getElementById(id),out=$("out");
const ERR={key:"관리자 키가 틀렸어요.",off:"관리자 키가 아직 설정되지 않았어요 (Cloudflare의 비밀 값 ADMIN_KEY, 12자 이상).",id:"아이디는 영문 소문자·숫자 4~12자예요.",none:"그런 아이디는 없어요.",server:"서버 오류예요. 잠시 뒤 다시 해 보세요.",bad:"잘못된 요청이에요."};
function msg(t,err){out.className=err?"err":"";out.textContent=t;}
function fail(r){let t=ERR[r.e]||("오류: "+r.e);if(r.e==="wait")t="관리자 키를 여러 번 틀려서 "+Math.ceil(r.s/60)+"분 뒤에 다시 할 수 있어요.";if(r.e==="key"&&r.left)t+=" (남은 기회 "+r.left+"번)";if(r.e==="key"&&r.left===0)t+=" 10분 동안 잠겼어요.";msg(t,1);}
function when(t){if(!t)return"저장 없음";const d=new Date(t),p=(n)=>String(n).padStart(2,"0");return d.getFullYear()+"-"+p(d.getMonth()+1)+"-"+p(d.getDate())+" "+p(d.getHours())+":"+p(d.getMinutes());}
async function post(path,body){const b=[$("reset"),$("list"),$("stats")];b.forEach(x=>x.disabled=true);try{const r=await fetch(path,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body)});return await r.json();}catch(e){return{ok:0,e:"server"};}finally{b.forEach(x=>x.disabled=false);}}
let armed="",armT=0;
$("reset").onclick=async()=>{
 const id=$("i").value.trim().toLowerCase();$("i").value=id;
 if(!/^[a-z0-9]{4,12}$/.test(id))return msg(ERR.id,1);
 if(armed!==id||Date.now()-armT>5000){armed=id;armT=Date.now();$("reset").textContent="'"+id+"' 정말 바꿀까요? 한 번 더 누르기";return;}
 armed="";$("reset").textContent="임시 비밀번호 발급";msg("바꾸는 중…");
 const r=await post("/admin/reset",{key:$("k").value,id});
 if(!r.ok)return fail(r);
 out.className="";out.textContent="";
 out.append(id+"의 임시 비밀번호");const s=document.createElement("span");s.className="pw";s.textContent=r.pw;out.append(s);
 out.append("마지막 저장: "+when(r.at)+"\\n로그인돼 있던 기기는 모두 로그아웃됐어요. 캐릭터는 그대로예요.\\n이 화면을 닫으면 다시 볼 수 없으니 플레이어에게 바로 전해 주세요.");
};
$("i").oninput=()=>{armed="";$("reset").textContent="임시 비밀번호 발급";};
$("list").onclick=async()=>{
 msg("불러오는 중…");const r=await post("/admin/list",{key:$("k").value});
 if(!r.ok)return fail(r);
 out.className="";out.textContent="계정 "+r.l.length+"개"+(r.miss?" (일부 못 읽음: "+r.miss+")":"");
 const t=document.createElement("table");
 for(const [id,at,n] of r.l){const tr=t.insertRow();tr.insertCell().textContent=id;tr.insertCell().textContent=when(at);tr.insertCell().textContent="기기 "+n;tr.onclick=()=>{$("i").value=id;$("i").oninput();};}
 out.append(t);if(r.l.length)out.append("\\n아이디를 누르면 위 칸에 채워져요.");
};
$("stats").onclick=async()=>{
 msg("불러오는 중…");const r=await post("/admin/stats",{key:$("k").value});
 if(!r.ok)return fail(r);
 out.className="";out.textContent=r.days.length?"":"아직 모인 자료가 없어요.";
 const mm=(s)=>s<60?s+"초":Math.round(s/60)+"분",pc=(a,b)=>b?" ("+Math.round(100*a/b)+"%)":"";
 for(const d of r.days){const x=new Date(d.d*864e5),h=document.createElement("b");h.textContent=(x.getUTCMonth()+1)+"월 "+x.getUTCDate()+"일"+(d.d===r.day?" (오늘)":"");out.append(h);
  const t=document.createElement("table"),row=(a,b)=>{const tr=t.insertRow();tr.insertCell().textContent=a;tr.insertCell().textContent=b;};
  row("접속한 기기",d.on);row("플레이시간 평균 · 중간값",mm(d.avg)+" · "+mm(d.med));row("처음 온 기기",d.nw+" (휴대폰 "+d.phone+")");
  r.step.forEach((n,i)=>row("· "+n,d.step[i]+pc(d.step[i],d.nw)));row("· 첫 퀘스트 중 쓰러짐",d.die+pc(d.die,d.nw));row("· 튜토리얼 건너뜀",d.skip+pc(d.skip,d.nw));row("다음 날 다시 옴",d.next===null?"내일 알 수 있어요":d.next+pc(d.next,d.nw));out.append(t,"\\n");}
};
</script></body></html>`;

export default {
	async fetch(request, env) {
		const url = new URL(request.url);
		const ns = Object.values(env).find((v) => v && typeof v.idFromName === "function"); // the Durable Object binding, whatever it is called
		if (url.pathname === "/where" && ns) { // (v6.1) 방 1이 어디 있나 (?all: 방 1~9와 로비를 모두 — 없으면 여기 근처에 만든다)
			const names = url.searchParams.has("all") ? ["train-1", "train-2", "train-3", "train-4", "train-5", "train-6", "train-7", "train-8", "train-9", "lobby"] : ["train-1"];
			const out = [];
			for (const n of names) {
				try {
					out.push(n + ": " + (await (await ns.get(ns.idFromName(ROOMS + n), { locationHint: PLACE }).fetch(new Request("https://room/where"))).text()));
				} catch (e) {
					out.push(n + ": ?");
				}
			}
			return new Response(out.join("\n") + "\n(v9 · " + PLACE + " · 이 요청이 들어온 곳 " + ((request.cf && request.cf.colo) || "?") + ")", { status: 200, headers: { "content-type": "text/plain; charset=utf-8" } });
		}
		if (url.pathname === "/admin" || url.pathname.startsWith("/admin/")) return adminRoute(request, url, ns); // (v10) 관리자
		if (url.pathname.startsWith("/board/")) { // (v13) 의뢰 게시판
			if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
			const bm = /^\/board\/(list|get|post|cmt|del)$/.exec(url.pathname);
			if (request.method !== "POST" || !bm || !ns) return J({ ok: 0, e: "bad" }, 404);
			let m = null;
			try {
				m = JSON.parse((await request.text()).slice(0, 4000));
			} catch (e) {
				return J({ ok: 0, e: "bad" });
			}
			if (!m || typeof m !== "object") return J({ ok: 0, e: "bad" });
			const op = bm[1], o = { op, n: m.n, c: m.c, ti: m.ti, tx: m.tx, id: "", dev: 0, nk: "" };
			const write = op === "post" || op === "cmt" || op === "del";
			if (typeof m.id === "string" && ACCT_ID.test(m.id) && typeof m.tok === "string" && m.tok.length <= 64) { // 열쇠가 맞을 때만 그 아이디로 친다
				try {
					const r = await (await ns.get(ns.idFromName("acct-" + m.id[0]), { locationHint: PLACE }).fetch(new Request("https://room/acct/who", { method: "POST", body: JSON.stringify({ id: m.id, tok: m.tok }) }))).json();
					if (r && r.ok) { o.id = m.id; o.dev = m.id === BD_DEV ? 1 : 0; }
				} catch (e) {
					return J({ ok: 0, e: "server" }, 500);
				}
			}
			if (write && !o.id) return J({ ok: 0, e: "auth" });
			if (write && op !== "del") {
				if (typeof m.nk !== "string" || !NAME.test(m.nk)) return J({ ok: 0, e: "nick" });
				if (!o.dev && m.nk.toLowerCase() === "pixelia") return J({ ok: 0, e: "nick" }); // 개발자 이름은 개발자만
				o.nk = m.nk;
			}
			try {
				return await ns.get(ns.idFromName("board"), { locationHint: PLACE }).fetch(new Request("https://room/board-op", { method: "POST", body: JSON.stringify(o) }));
			} catch (e) {
				return J({ ok: 0, e: "server" }, 500);
			}
		}
		if (url.pathname.startsWith("/market/")) { // (v29) 거래소
			if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
			const mm = /^\/market\/(list|mine|sell|buy|cancel|claim)$/.exec(url.pathname);
			if (request.method !== "POST" || !mm || !ns) return J({ ok: 0, e: "bad" }, 404);
			let m = null;
			try {
				m = JSON.parse((await request.text()).slice(0, 1000));
			} catch (e) {
				return J({ ok: 0, e: "bad" });
			}
			if (!m || typeof m !== "object") return J({ ok: 0, e: "bad" });
			const k = mm[1], write = k !== "list" && k !== "mine";
			if (typeof m.id !== "string" || !ACCT_ID.test(m.id) || typeof m.tok !== "string" || m.tok.length > 64) return J({ ok: 0, e: "auth" });
			if (write && (typeof m.op !== "string" || !MK_OP.test(m.op))) return J({ ok: 0, e: "bad" });
			try {
				const w = await (await ns.get(ns.idFromName("acct-" + m.id[0]), { locationHint: PLACE }).fetch(new Request("https://room/acct/who", { method: "POST", body: JSON.stringify({ id: m.id, tok: m.tok, op: write ? m.op : undefined }) }))).json();
				if (!w || !w.ok) return J({ ok: 0, e: "auth" });
				return await ns.get(ns.idFromName("market"), { locationHint: PLACE }).fetch(new Request("https://room/market-op", { method: "POST", body: JSON.stringify({ k, id: m.id, has: w.has, op: m.op, v: m.v, it: m.it, c: m.c, p: m.p, n: m.n, u: m.u, max: m.max, w: m.w, z: m.z, maxz: m.maxz }) }));
			} catch (e) {
				return J({ ok: 0, e: "server" }, 500);
			}
		}
		if (url.pathname.startsWith("/snow/") || url.pathname.startsWith("/ny/")) { // (v31) 마을 눈사람 기부 · (v39) 새해 마을 축복
			if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
			const sm = /^\/(?:snow|ny)\/(state|give)$/.exec(url.pathname), ny = url.pathname.startsWith("/ny/");
			if (request.method !== "POST" || !sm || !ns) return J({ ok: 0, e: "bad" }, 404);
			let m = null;
			try {
				m = JSON.parse((await request.text()).slice(0, 1000));
			} catch (e) {
				return J({ ok: 0, e: "bad" });
			}
			if (!m || typeof m !== "object") return J({ ok: 0, e: "bad" });
			const give = sm[1] === "give";
			if (typeof m.id !== "string" || !ACCT_ID.test(m.id) || typeof m.tok !== "string" || m.tok.length > 64) return J({ ok: 0, e: "auth" });
			if (give && (typeof m.op !== "string" || !MK_OP.test(m.op))) return J({ ok: 0, e: "bad" });
			try {
				const w = await (await ns.get(ns.idFromName("acct-" + m.id[0]), { locationHint: PLACE }).fetch(new Request("https://room/acct/who", { method: "POST", body: JSON.stringify({ id: m.id, tok: m.tok, op: give ? m.op : undefined }) }))).json();
				if (!w || !w.ok) return J({ ok: 0, e: "auth" });
				return await ns.get(ns.idFromName(ny ? "ny27" : "snow"), { locationHint: PLACE }).fetch(new Request(ny ? "https://room/ny-op" : "https://room/snow-op", { method: "POST", body: JSON.stringify({ k: sm[1], id: m.id, has: w.has, op: m.op, c: m.c, n: m.n, a: m.a }) }));
			} catch (e) {
				return J({ ok: 0, e: "server" }, 500);
			}
		}
		if (url.pathname.startsWith("/pow/")) { // (v34) 전투력 순위
			if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
			const pm = /^\/pow\/(top|put|list|old|seed)$/.exec(url.pathname);
			if (request.method !== "POST" || !pm || !ns) return J({ ok: 0, e: "bad" }, 404);
			let m = null;
			try {
				m = JSON.parse((await request.text()).slice(0, pm[1] === "seed" ? 200000 : 4000));
			} catch (e) {
				return J({ ok: 0, e: "bad" });
			}
			if (!m || typeof m !== "object") return J({ ok: 0, e: "bad" });
			const k = pm[1], put = k === "put", dev = k === "old" || k === "seed", who = put || dev || (k === "list" && !!m.tok); // (v35) list 는 로그인 없이도 되고, 로그인했으면 내 순위까지 · old/seed 는 개발자 계정만
			if (dev && m.id !== BD_DEV) return J({ ok: 0, e: "auth" });
			if (who && (typeof m.id !== "string" || !ACCT_ID.test(m.id) || typeof m.tok !== "string" || m.tok.length > 64)) return J({ ok: 0, e: "auth" });
			try {
				if (who) {
					const w = await (await ns.get(ns.idFromName("acct-" + m.id[0]), { locationHint: PLACE }).fetch(new Request("https://room/acct/who", { method: "POST", body: JSON.stringify({ id: m.id, tok: m.tok }) }))).json();
					if (!w || !w.ok) return J({ ok: 0, e: "auth" });
				}
				if (k === "old") {
					if (typeof m.c !== "string" || m.c.length !== 1 || !ACCT_CH.includes(m.c)) return J({ ok: 0, e: "bad" });
					return await ns.get(ns.idFromName("acct-" + m.c), { locationHint: PLACE }).fetch(new Request("https://room/pow-old", { method: "POST", body: JSON.stringify({ at: typeof m.at === "string" ? m.at.slice(0, 20) : "" }) }));
				}
				if (k === "seed" && (!Array.isArray(m.l) || m.l.length > PW_SEED)) return J({ ok: 0, e: "bad" });
				return await ns.get(ns.idFromName("pow"), { locationHint: PLACE }).fetch(new Request("https://room/pow-op", { method: "POST", body: JSON.stringify(put ? { k: "put", id: m.id, p: m.p, n: m.n, c: m.c, s: m.s } : k === "seed" ? { k, l: m.l } : k === "list" ? { k, id: who ? m.id : "" } : { k: "top" }) }));
			} catch (e) {
				return J({ ok: 0, e: "server" }, 500);
			}
		}
		if (url.pathname === "/wbregen") { // (v14, 12-11 사용자) 월드 보스 '타락한 여제' 다시 리젠: 개발자 계정(BD_DEV)만
			if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
			if (request.method !== "POST" || !ns) return J({ ok: 0, e: "bad" }, 404);
			let m = null;
			try {
				m = JSON.parse((await request.text()).slice(0, 1000));
			} catch (e) {
				return J({ ok: 0, e: "bad" });
			}
			if (!m || m.id !== BD_DEV || typeof m.tok !== "string" || m.tok.length > 64) return J({ ok: 0, e: "auth" });
			try {
				const r = await (await ns.get(ns.idFromName("acct-" + m.id[0]), { locationHint: PLACE }).fetch(new Request("https://room/acct/who", { method: "POST", body: JSON.stringify({ id: m.id, tok: m.tok }) }))).json();
				if (!r || !r.ok) return J({ ok: 0, e: "auth" });
				return await ns.get(ns.idFromName(ROOMS + "lobby"), { locationHint: PLACE }).fetch(new Request("https://room/wb-reset" + (m.b === "fb" ? "?b=fb" : ""), { method: "POST" }));
			} catch (e) {
				return J({ ok: 0, e: "server" }, 500);
			}
		}
		{ const bm = /^\/api\/boss\/([A-Za-z]{1,20})(\/defeat|\/summon)?$/.exec(url.pathname); // (v18) v5.00 공유 보스
			if (bm && ns) {
				const H = { ...CORS, "access-control-allow-methods": "GET, POST, OPTIONS" };
				if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: H });
				let gen = null;
				if (bm[2] === "/summon") { if (request.method !== "POST") return new Response(JSON.stringify({ error: "method" }), { status: 405, headers: H }); }
				else if (bm[2]) { if (request.method !== "POST") return new Response(JSON.stringify({ error: "method" }), { status: 405, headers: H }); const t = await request.text(); if (t.length > 200) return new Response(JSON.stringify({ error: "body" }), { status: 400, headers: H }); try { gen = JSON.parse(t).generation; } catch (e) { } if (!Number.isSafeInteger(gen)) return new Response(JSON.stringify({ error: "generation" }), { status: 400, headers: H }); }
				else if (request.method !== "GET") return new Response(JSON.stringify({ error: "method" }), { status: 405, headers: H });
				const r = await ns.get(ns.idFromName("boss5"), { locationHint: PLACE }).fetch(new Request("https://room/boss5", { method: "POST", body: JSON.stringify({ op: bm[2] ? bm[2].slice(1) : url.searchParams.get("v") === "2" ? "look" : "get", area: bm[1], gen }) }));
				return new Response(await r.text(), { status: r.status, headers: H });
			}
		}
		if (url.pathname === "/stat") { // (v28) 방문·단계 집계 (게임이 보냄)
			if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
			if (request.method !== "POST" || !ns) return J({ ok: 0, e: "bad" }, 404);
			let m = null;
			try {
				m = JSON.parse((await request.text()).slice(0, 300));
			} catch (e) {
				m = null;
			}
			if (!m || typeof m !== "object") return J({ ok: 0, e: "bad" });
			try {
				return await ns.get(ns.idFromName("stats"), { locationHint: PLACE }).fetch(new Request("https://room/stats", { method: "POST", body: JSON.stringify({ v: m.v, m: m.m, s: m.s, p: m.p }) })); // op 는 넘기지 않는다 (합계는 관리자만)
			} catch (e) {
				return J({ ok: 0, e: "server" }, 500);
			}
		}
		if (url.pathname.startsWith("/acct/")) { // (v9) 계정
			if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
			if (request.method !== "POST" || !/^\/acct\/(signup|login|load|save|logout|ref|att|pw)$/.test(url.pathname)) return J({ ok: 0, e: "bad" }, 404);
			if (!ns) return J({ ok: 0, e: "server" }, 500);
			const body = (await request.text()).slice(0, ACCT_MAX + 2000);
			const idm = /"id"\s*:\s*"([a-z0-9]{4,12})"/.exec(body);
			if (!idm) return J({ ok: 0, e: "id" });
			try {
				return await ns.get(ns.idFromName("acct-" + idm[1][0]), { locationHint: PLACE }).fetch(new Request("https://room" + url.pathname, { method: "POST", body }));
			} catch (e) {
				return J({ ok: 0, e: "server" }, 500);
			}
		}
		const m = /^\/ws\/(train-[1-9][0-9]?|lobby|raid-[a-z0-9]{4,8}|wb-[1-9])$/.exec(url.pathname); // (v11) wb-1 … wb-9 월드 보스 채널
		if (!m) return new Response("pixel rpg room server: ok (v9) · edge " + ((request.cf && request.cf.colo) || "?") + " · admin v10", { status: 200, headers: { "content-type": "text/plain; charset=utf-8" } });
		if ((request.headers.get("Upgrade") || "").toLowerCase() !== "websocket") return new Response("websocket only", { status: 426 });
		if (!ns) return new Response("no durable object binding", { status: 500 });
		return ns.get(ns.idFromName(ROOMS + m[1]), { locationHint: placeOf(m[1], request.cf && request.cf.colo) }).fetch(request); // (v6.2) 새 이름의 방: 처음 만들 땐 동북아시아에
	},
};
