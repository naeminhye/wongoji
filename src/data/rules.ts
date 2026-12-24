/**
 * Nội dung bảng "Quy tắc 원고지". Nguồn: chương 문장부호, 원고지 사용법, 띄어쓰기,
 * 교정부호 của sách TOPIK II 쓰기 và tài liệu 원고지 쓰기 (Tiếng Hàn Phương Anh);
 * câu ví dụ tự soạn.
 *
 * Ví dụ dạng `text` được xếp ô bằng chính layoutWongoji nên luôn khớp trang giấy.
 * Ví dụ dạng `rows` là viết tay từng ô, chỉ dùng cho: cách viết SAI, và cách
 * viết trong sách khác với trang giấy (có `note`).
 */
export interface RuleExample {
  /** xếp bằng layoutWongoji */
  text?: string;
  /** số ô một dòng; bỏ trống = một mẩu ngắn, không thụt đầu dòng, không có mép giấy */
  cols?: number;
  /** từng dòng, các ô cách nhau bằng "|"; chữ sau "»" ở cuối dòng là phần viết ra lề */
  rows?: string[];
  /** vị trí các ô cần chú ý, đếm liên tục từ 0 */
  mark?: number[];
  verdict?: "right" | "wrong";
  caption?: string;
}

export interface WongojiRule {
  ko: string;
  title: string;
  detail: string;
  /** chỗ các tài liệu, hoặc trang giấy trong app, làm khác nhau */
  note?: string;
  examples: RuleExample[];
}

export interface RuleSection {
  id: string;
  label: string;
  rules: WongojiRule[];
}

export const RULE_SECTIONS: RuleSection[] = [
  {
    id: "basic",
    label: "Cơ bản",
    rules: [
      {
        ko: "한 칸에 한 자",
        title: "Mỗi âm tiết một ô",
        detail: "Một khối chữ Hàn hoàn chỉnh chiếm đúng một ô.",
        examples: [{ text: "나는 봄을 좋아한다.", cols: 14, mark: [1] }],
      },
      {
        ko: "들여쓰기",
        title: "Đầu bài và đầu đoạn mới: chừa ô đầu tiên",
        detail: "Bắt đầu viết từ ô thứ hai. Các dòng còn lại trong đoạn viết từ ô đầu.",
        examples: [{ text: "오늘은 비가 왔다.\n그래서 집에 있었다.", cols: 12, mark: [0, 12] }],
      },
      {
        ko: "띄어쓰기",
        title: "Dấu cách là một ô trống",
        detail: "Để trống một ô sau tiểu từ, trạng từ và giữa các từ.",
        examples: [{ text: "가격이 크게 올랐다.", cols: 14, mark: [4, 7] }],
      },
      {
        ko: "줄 첫 칸의 띄어쓰기",
        title: "Dấu cách rơi vào đầu dòng thì bỏ",
        detail: "Từ cuối vừa hết dòng thì dòng sau viết ngay từ ô đầu. Chỉ đầu đoạn mới được chừa ô.",
        examples: [
          { text: "우리는 매일 책을 읽는다.", cols: 10, mark: [10], verdict: "right" },
          { rows: ["|우|리|는||매|일||책|을", "|읽|는|다|.|||||"], mark: [10], verdict: "wrong" },
        ],
      },
      {
        ko: "제목 금지",
        title: "Không viết tiêu đề",
        detail: "Câu 53 và 54 vào thẳng nội dung.",
        examples: [
          { text: "최근 환경이 변하고 있다.", cols: 14, verdict: "right" },
          { rows: ["|||||환|경||보|호||||", "|최|근||환|경|이||변|하|고||있|다»."], mark: [5, 6, 7, 8, 9], verdict: "wrong" },
        ],
      },
      {
        ko: "준말",
        title: "Hạn chế dạng rút gọn",
        detail: "Cả hai cách đều đúng ngữ pháp, nhưng bài viết trang trọng nên dùng dạng đầy đủ.",
        examples: [
          { text: "증가하였다.", caption: "Nên dùng", mark: [2, 3] },
          { text: "증가했다.", caption: "Dạng rút gọn", mark: [2] },
        ],
      },
    ],
  },
  {
    id: "punct",
    label: "Dấu câu",
    rules: [
      {
        ko: "마침표 . 쉼표 ,",
        title: "Dấu . và , chiếm một ô, viết tiếp ngay",
        detail: "Không chừa ô trống phía sau. Dấu : và ; cũng vậy.",
        examples: [{ text: "봄이 왔다. 꽃이 핀다.", cols: 14, mark: [6, 7] }],
      },
      {
        ko: "물음표 ? 느낌표 !",
        title: "Dấu ? và ! chiếm một ô, sau đó chừa một ô",
        detail: "Đây là điểm khác với dấu chấm và dấu phẩy.",
        examples: [{ text: "왜 늦었을까? 비가 왔다.", cols: 16, mark: [7, 8] }],
      },
      {
        ko: "줄 첫 칸의 문장부호",
        title: "Dấu câu không đứng ở đầu dòng",
        detail: "Hết ô thì viết dấu ra lề, ngay cạnh chữ cuối của dòng trên. Áp dụng cho cả . , ? ! và ngoặc đóng.",
        examples: [
          { text: "나는 학교에 간다. 집에서 쉰다.", cols: 10, mark: [9], verdict: "right" },
          { rows: ["|나|는||학|교|에||간|다", ".|집|에|서||쉰|다|.||"], mark: [10], verdict: "wrong" },
        ],
      },
      {
        ko: "말줄임표 ……",
        title: "Dấu ba chấm: hai ô, mỗi ô ba chấm",
        detail: "Dấu chấm kết câu theo sau viết ở ô riêng. Nếu chỉ còn một ô cuối dòng thì viết ba chấm trong ô đó là đủ.",
        examples: [
          { text: "비가 와서…….", cols: 12, mark: [6, 7] },
          { text: "산,강,바다……등이 있다.", cols: 8, mark: [7], caption: "Ở cuối dòng" },
        ],
      },
      {
        ko: "따옴표 “ ” ‘ ’",
        title: "Mỗi dấu ngoặc kép một ô, viết lệch về góc",
        detail: "Ngoặc mở nằm sát chữ phía sau, ngoặc đóng nằm sát chữ phía trước.",
        note: "Sách TOPIK II 쓰기 viết dấu chấm và ngoặc đóng chung một ô. Trang giấy trong ứng dụng viết tách hai ô.",
        examples: [
          { text: "“빨리 와라.”라고 했다.", cols: 16, mark: [1, 7, 8], caption: "Trong ứng dụng" },
          { rows: ["|“|빨|리||와|라|.”|라|고||했|다|.||"], mark: [7], caption: "Trong sách" },
        ],
      },
      {
        ko: "줄 끝의 여는 괄호",
        title: "Ngoặc mở không đứng ở cuối dòng",
        detail: "Để trống ô cuối, viết ngoặc mở ở đầu dòng sau.",
        examples: [{ text: "그는 친구에게 “오라”고 했다.", cols: 10, mark: [9, 10] }],
      },
      {
        ko: "가운뎃점 · 붙임표 -",
        title: "Dấu chấm giữa và gạch nối: một ô",
        detail: "Dùng khi liệt kê các từ ngang hàng. Không chừa ô trống phía sau; ở cuối dòng có thể viết ra lề.",
        examples: [{ text: "봄·여름·가을", mark: [1, 4] }, { text: "봄-여름-가을", mark: [1, 4] }],
      },
      {
        ko: "줄표 ——",
        title: "Gạch dài: hai ô",
        detail: "Dùng khi chen lời giải thích hoặc sửa lại điều vừa nói.",
        examples: [{ text: "내 것——아니, 네 것", mark: [3, 4] }],
      },
      {
        ko: "물결표 ~",
        title: "Dấu ngã: một ô",
        detail: "Chỉ khoảng thời gian, khoảng cách hoặc phạm vi.",
        examples: [{ text: "3월~5월", mark: [2] }],
      },
    ],
  },
  {
    id: "numbers",
    label: "Số và chữ Latin",
    rules: [
      {
        ko: "아라비아 숫자",
        title: "Chữ số: hai ký tự một ô",
        detail: "Ghép từ trái sang phải. Còn lẻ một chữ số thì chữ số đó một ô.",
        examples: [{ text: "365일" }, { text: "2026년" }],
      },
      {
        ko: "소수점 · 자릿점",
        title: "Dấu . và , trong số tính như một chữ số",
        detail: "Ghép cặp chung với chữ số bên cạnh. Ký hiệu % viết ở ô riêng.",
        examples: [
          { text: "10,000", caption: "10,000", mark: [1] },
          { text: "17.7%", caption: "17.7%", mark: [1] },
          { text: "1.37%", caption: "1.37%", mark: [0] },
        ],
      },
      {
        ko: "줄 끝의 숫자",
        title: "Số không đủ ô ở cuối dòng",
        detail: "Thiếu đúng một ô thì viết phần còn lại ra lề. Thiếu nhiều hơn thì chuyển cả số xuống đầu dòng sau.",
        examples: [
          { text: "모두 1,234,567명이 왔다.", cols: 8, mark: [7], caption: "Viết ra lề" },
          { text: "작년 관광객은 1,234,567명이다.", cols: 10, mark: [10, 11, 12, 13, 14], caption: "Chuyển xuống dòng sau" },
        ],
      },
      {
        ko: "단위",
        title: "Đơn vị đo viết gộp trong một ô",
        detail: "Áp dụng cho kg, mℓ, km/h, MHz…",
        examples: [
          { text: "5kg", mark: [1] },
          { text: "1,000mℓ", mark: [3] },
          { text: "80km/h", mark: [1] },
        ],
      },
      {
        ko: "수 + 단위 명사",
        title: "Số kèm từ đếm",
        detail: "Chữ số viết liền với từ đếm. Khi có 천, 만 thì cách ra trước từ đếm.",
        examples: [
          { text: "3000명", caption: "3000명" },
          { text: "3천 명", caption: "3천 명", mark: [2] },
          { text: "3만 4천5백 명", caption: "3만 4천5백 명", mark: [2, 7] },
        ],
      },
      {
        ko: "만 단위 띄어쓰기",
        title: "Số viết bằng chữ Hàn: cách ra theo 만, 억",
        detail: "Theo điều 44 của quy định chính tả, số được tách thành từng nhóm 만 (10.000).",
        examples: [{ text: "삼억 이천만 원", mark: [2, 6] }],
      },
      {
        ko: "분수",
        title: "Phân số: một ô, hoặc viết bằng chữ",
        detail: "Gõ 1/2 trong ứng dụng sẽ được xếp vào một ô.",
        examples: [{ text: "1/2", mark: [0] }, { text: "2분의 1" }],
      },
      {
        ko: "로마자",
        title: "Chữ Latin: hoa một ô, thường hai chữ một ô",
        detail: "Còn lẻ một chữ thường thì chữ đó một ô. Từ bị thiếu một ô ở cuối dòng thì viết phần còn lại ra lề.",
        examples: [
          { text: "TOPIK", caption: "TOPIK" },
          { text: "Korea", caption: "Korea" },
          { text: "책은 영어로 book이다.", cols: 9, mark: [8], caption: "Ở cuối dòng" },
        ],
      },
      {
        ko: "로마 숫자",
        title: "Số La Mã: mỗi số một ô",
        detail: "Trong ứng dụng, dùng ký tự Ⅱ thay vì gõ hai chữ I.",
        examples: [{ text: "ⅠⅡⅢⅣ" }],
      },
    ],
  },
  {
    id: "spacing",
    label: "Dấu cách",
    rules: [
      {
        ko: "조사",
        title: "Tiểu từ viết liền với từ đứng trước",
        detail: "이/가, 을/를, 에서, 부터, 마저… không bao giờ đứng riêng.",
        examples: [
          { text: "친구부터", verdict: "right", mark: [2, 3] },
          { text: "친구 부터", verdict: "wrong", mark: [2] },
        ],
      },
      {
        ko: "밖에",
        title: "밖에: “chỉ” thì viết liền, “bên ngoài” thì viết cách",
        detail: "Đi với 없다, 모르다, 못하다 là tiểu từ. Còn 밖 nghĩa là bên ngoài là danh từ.",
        examples: [
          { text: "돈밖에 없다", caption: "Chỉ có tiền", mark: [1, 2] },
          { text: "가게 밖에 있다", caption: "Ở ngoài cửa hàng", mark: [2] },
        ],
      },
      {
        ko: "의존명사",
        title: "것, 수, 만큼, 줄… sau định ngữ thì viết cách",
        detail: "Hay sai nhất là –(으)ㄹ 수 있다 và –는 것.",
        examples: [
          { text: "할 수 있다", verdict: "right", mark: [1, 3] },
          { text: "할수 있다", verdict: "wrong", mark: [0, 1] },
          { text: "먹는 것이", verdict: "right", mark: [2] },
        ],
      },
      {
        ko: "–(으)ㄴ 지 / –(으)ㄴ지",
        title: "지: chỉ khoảng thời gian thì cách, chỉ nghi vấn thì liền",
        detail: "“Đã bao lâu kể từ khi…” viết cách. “Không biết có… hay không” viết liền.",
        examples: [
          { text: "온 지 1년", caption: "Đã 1 năm từ khi đến", mark: [1, 3] },
          { text: "얼마나 큰지", caption: "Lớn đến mức nào", mark: [4, 5] },
        ],
      },
      {
        ko: "단위 명사",
        title: "Từ đếm viết cách, đi với chữ số thì được viết liền",
        detail: "Từ chỉ thứ tự như 5층, 4학년 cũng được viết liền.",
        examples: [{ text: "책 한 권", mark: [3] }, { text: "책 10권" }, { text: "3학년" }],
      },
      {
        ko: "보조 용언",
        title: "Động từ bổ trợ: nên viết cách, viết liền cũng được",
        detail: "Theo điều 47 của quy định chính tả. Chọn một cách và giữ thống nhất cả bài.",
        examples: [
          { text: "먹어 버렸다", caption: "Nguyên tắc", mark: [2] },
          { text: "먹어버렸다", caption: "Được phép" },
        ],
      },
      {
        ko: "성과 이름, 호칭",
        title: "Họ và tên viết liền, chức danh viết cách",
        detail: "Họ hai âm tiết dễ nhầm như 남궁 thì được tách khỏi tên.",
        examples: [{ text: "김민지 씨", mark: [3] }, { text: "이 박사", mark: [1] }],
      },
      {
        ko: "대, 및, 등, 겸",
        title: "Từ nối và từ liệt kê viết cách",
        detail: "대, 및, 겸 cách cả hai bên. 등 cách từ đứng trước, còn tiểu từ theo sau thì viết liền: 등이, 등을.",
        examples: [{ text: "책 및 공책", mark: [1, 3] }, { text: "사과, 배 등", mark: [4] }],
      },
    ],
  },
];

/**
 * 교정부호. Toạ độ nét vẽ: mỗi ô 20×20, mép trên dòng đầu y = 22, dòng thứ hai
 * y = 54 (xem ProofMark.tsx).
 */
export interface ProofRule {
  ko: string;
  title: string;
  /** các dòng trước khi sửa, ô cách nhau bằng "|" */
  before: string[];
  after: string[];
  ink: string;
  insert?: { text: string; x: number; y: number };
}

export const PROOF_RULES: ProofRule[] = [
  { ko: "글자를 바꿀 때", title: "Thay một chữ", before: ["학|교|애||간|다|."], after: ["학|교|에||간|다|."], ink: "M59.5 32a9.5 9.5 0 1 1-19 0a9.5 9.5 0 1 1 19 0M57 25.5Q61 15 67 13", insert: { text: "에", x: 75, y: 16 } },
  { ko: "여러 글자를 고칠 때", title: "Thay nhiều chữ", before: ["친|구|가||매|우||온|다|."], after: ["친|구|가||자|주||온|다|."], ink: "M78 28L82 45H118L122 28", insert: { text: "자주", x: 100, y: 16 } },
  { ko: "글자를 뺄 때", title: "Bỏ chữ", before: ["친|구|를|를||만|났|다|."], after: ["친|구|를||만|났|다|."], ink: "M79.5 32a9.5 9.5 0 1 1-19 0a9.5 9.5 0 1 1 19 0M77 25.5C81 16 90 12 90 16.5C90 20 84 18 86 13C88 8 97 6 97 10C97 13 92 12 94 7" },
  { ko: "글자를 넣을 때", title: "Thêm chữ", before: ["나|는||간|다|."], after: ["나|는||학|교|에||간|다|."], ink: "M20 3L60 22L100 3", insert: { text: "학교에", x: 60, y: 11 } },
  { ko: "붙여 쓸 때", title: "Viết liền lại", before: ["집||에|서||쉰|다|."], after: ["집|에|서||쉰|다|."], ink: "M12 20Q30 6 48 20" },
  { ko: "띄어 쓸 때", title: "Tách ra một ô", before: ["밥|을|먹|는|다|."], after: ["밥|을||먹|는|다|."], ink: "M32 8L40 22L48 8" },
  { ko: "앞뒤 순서를 바꿀 때", title: "Đổi thứ tự hai từ", before: ["매|우||날|씨|가||좋|다|."], after: ["날|씨|가||매|우||좋|다|."], ink: "M40 44H8Q0 44 0 32Q0 20 8 20H38C52 20 48 44 62 44H112Q120 44 120 32Q120 20 112 20H62" },
  { ko: "왼쪽으로 옮길 때", title: "Lùi sang trái một ô", before: ["||우|리|는"], after: ["|우|리|는"], ink: "M20 14V24H40V40H20V50" },
  { ko: "오른쪽으로 옮길 때", title: "Đẩy sang phải một ô", before: ["우|리|는|"], after: ["|우|리|는"], ink: "M20 14V24H0V40H20V50" },
  { ko: "줄을 바꿀 때", title: "Ngắt sang đoạn mới", before: ["끝|났|다|.|다|음||날"], after: ["끝|났|다|.", "|다|음||날"], ink: "M94 18H80V46H66" },
  { ko: "줄을 이을 때", title: "Nối hai dòng làm một", before: ["비|가||왔|다|.", "|그|래|서"], after: ["비|가||왔|다|.|그|래|서"], ink: "M112 32C134 32 134 48 118 48H8C-6 48 -6 64 6 64H17M12 59.5L17 64L12 68.5" },
];
