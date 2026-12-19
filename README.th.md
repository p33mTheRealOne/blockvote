# BlockVote

[English](README.md) | [ภาษาไทย](README.th.md)

ระบบเลือกตั้งบน Solana ที่ตรวจตัวผู้ลงคะแนนด้วยบัตรประชาชนและใบหน้าสด ผู้ใช้โหวตผ่าน wallet ที่ไม่ถูกเก็บคู่กับชื่อ และตรวจผลรวมสุดท้ายได้เองบนเชน

เว็บไซต์: [blockvote.space](https://blockvote.space)  
เครือข่าย: Solana **devnet** (เป็นต้นแบบ ยังไม่ควรใช้กับการเลือกตั้งจริง ดู [ข้อจำกัด](#ข้อจำกัดและสิ่งที่ต้องเชื่อใจ))

repo นี้มีทั้งสองส่วนของโปรเจกต์:

| โฟลเดอร์ | คืออะไร |
| --- | --- |
| `web/blockvote/` | แอป Next.js ที่รันอยู่ที่ blockvote.space |
| `smart-contract/blockvote/` | โปรแกรม Anchor (Rust) เก็บข้อมูลการเลือกตั้ง พรรค ผู้มีสิทธิ์ และบัตรลงคะแนนที่เข้ารหัสแล้ว |

---

## BlockVote คืออะไร

BlockVote ให้ผู้จัดการเลือกตั้งเปิดโหวตที่มีเงื่อนไขดังนี้

1. คนที่ผ่านการตรวจบัตรประชาชนและใบหน้าเท่านั้นถึงได้สิทธิ์โหวต และบัตรหนึ่งใบรับสิทธิ์ได้ครั้งเดียวต่อหนึ่งการเลือกตั้ง
2. บัตรลงคะแนนถูกเข้ารหัสในเบราว์เซอร์ของผู้โหวตก่อนส่งขึ้นเชน
3. เมื่อปิดโหวต ผลคะแนนถูกบันทึกลงเชน ใครก็เปิดอ่านได้จากหน้า scoreboard

โปรเจกต์เริ่มจากงานเลือกตั้งประธานนักเรียน โค้ดจึงยังมีร่องรอยแบบนั้นอยู่ ตอนนี้เป็นต้นแบบที่ใช้งานได้จริงในเชิงแนวคิด ไม่ใช่ระบบเลือกตั้งที่ผ่านการรับรอง

## ปัญหา

การเลือกตั้งไทยเจอปัญหากลุ่มเดิมซ้ำๆ ตัวอย่างข้างล่างมาจากการเลือกตั้งทั่วไป 8 กุมภาพันธ์ 2569 และการเลือก สว. ครั้งก่อน เป็นข้อกล่าวหาและข้อพิพาทตามที่สื่อรายงาน โดยหลายเรื่อง กกต. โต้แย้งอยู่ BlockVote ไม่ได้บอกว่าการเลือกตั้งครั้งใดถูกโกง แต่ชี้ว่านี่คือจุดที่ผู้ลงคะแนนต้องเชื่อคำบอกของคนอื่นโดยตรวจเองไม่ได้

**การนับคะแนนที่ประชาชนตรวจไม่ได้** หลังเลือกตั้ง 8 ก.พ. 2569 [รอยเตอร์รายงาน](https://www.nst.com.my/amp/world/region/2026/02/1376015/opposition-demands-recounts-thai-election-results-face-scrutiny)ว่า กกต. ถูกกดดันเรื่องคลิปนับบัตรในที่มืด บัตรดีถูกนับเป็นบัตรเสีย และตัวเลขที่หน่วยเลือกตั้งไม่ตรงกับในระบบออนไลน์ของ กกต. ต่อมา กกต. [พิจารณานับใหม่กว่า 20 หน่วย](https://www.khaosodenglish.com/politics/2026/02/17/thai-ec-may-order-recounts-at-20-polling-units/)ที่จำนวนบัตรกับจำนวนผู้มาใช้สิทธิ์ไม่ตรง และการนับใหม่ที่[สุพรรณบุรี](https://www.khaosodenglish.com/politics/2026/02/28/hundreds-of-votes-shift-in-suphan-buri-recount/amp/)ทำให้ยอดบัญชีรายชื่อบางพรรคขยับเล็กน้อย ส่วนบางพื้นที่ เช่น [ชลบุรี เขต 1](https://en.thairath.co.th/news/politic/2913905) กกต. ตรวจเรื่องร้องเรียนแล้วสรุปว่าไม่มีเหตุให้นับใหม่ ไม่ว่าฝั่งไหนถูก คนที่ไปกาบัตรก็ยังยืนยันเองไม่ได้ว่าคะแนนของตัวเองถูกนับตามที่กา และผู้สังเกตการณ์อิสระก็มีไม่มาก องค์กรหนึ่งบอกว่ามีคนในพื้นที่[แค่ 50 คน](https://www.khaosodenglish.com/featured/2026/02/12/thailand-election-2026-how-justified-is-the-call-for-a-nationwide-vote-recount/)

**ความลับของการลงคะแนน** บัตรเลือกตั้งปี 2569 มีบาร์โค้ด (บัญชีรายชื่อ) และ QR code (แบ่งเขต) พรรคประชาชนและคนอื่นๆ ตั้งข้อสังเกตว่ารหัสเหล่านี้อาจโยงบัตรไปถึงต้นขั้วที่ผู้ใช้สิทธิ์เซ็นชื่อได้ ผู้ตรวจการแผ่นดินจึง[ส่งเรื่องให้ศาลรัฐธรรมนูญ](https://www.pattayamail.com/thailandnews/thailands-ombudsman-to-petition-constitutional-court-over-qr-codes-on-ballots-in-february-8-election-539385) กกต. ชี้แจงว่ารหัสมีไว้กันการปลอมบัตร และบัตร ต้นขั้ว กับบัญชีรายชื่อผู้มีสิทธิ์เก็บแยกกัน วันที่ 28 ก.ย. 2569 ศาล[วินิจฉัยว่าไม่ขัดรัฐธรรมนูญ](https://www.khaosodenglish.com/featured/2026/09/28/court-rules-2026-general-election-remains-valid-amid-barcode-controversy/amp/) โดยในเหตุผลศาลยอมรับว่าในทางทฤษฎีถ้านำบัตร ต้นขั้ว และบัญชีรายชื่อมารวมกันก็ระบุตัวผู้ลงคะแนนได้ แต่ถือว่าความลับเป็นแบบมีเงื่อนไข ขึ้นกับว่าเอกสารเหล่านั้นถูกเก็บรักษาอย่างไร ประเด็นคือ ความลับของการโหวตตอนนี้ยังพึ่งว่าองค์กรต่างๆ จะทำตามหน้าที่

**การซื้อเสียงและการลงโทษที่ไม่ค่อยเกิดขึ้น** วันแรกหลังเลือกตั้ง กกต. รายงานว่ามี[เรื่องร้องเรียน 113 เรื่อง และซื้อเสียงเป็นข้อกล่าวหาที่พบมากที่สุด](https://www.nationthailand.com/news/general/40062318) รายงานก่อนหน้านี้ที่ [Prachatai English](https://prachataienglish.com/node/11781) อ้างไว้ ระบุว่าจากเรื่องร้องเรียนซื้อเสียง 80 เรื่อง ที่เกี่ยวกับ 200 คน มีผู้ถูกตัดสินว่าผิดเพียง 8 คน และเดือนกันยายน 2569 กกต. [กล่าวหา สว. 26 คน](https://www.malaymail.com/amp/news/world/2026/09/14/thailand-accuses-26-senators-of-rigging-election-in-vote-buying-scandal/235226)ว่าสมคบกันฮั้วการเลือก สว. ครั้งก่อน การซื้อเสียงอาศัยการที่ผู้ซื้อตรวจได้ว่าคนขายกาใคร ถ้าบัตรไม่สามารถเอาไปโชว์ใครได้ ก็ทำยากขึ้น

## BlockVote เปลี่ยนอะไรได้

| ปัญหา | BlockVote ทำอะไร | สิ่งที่ยังแก้ไม่ได้ |
| --- | --- | --- |
| ผู้โหวตซ้ำ / ผีโหวต | บัตรประชาชนหนึ่งใบรับสิทธิ์ได้หนึ่งครั้งต่อการเลือกตั้ง เก็บเลขบัตรเป็น HMAC-SHA256 เท่านั้น และ wallet หนึ่งใบโหวตได้ครั้งเดียว บังคับด้วยโปรแกรมบนเชน | คนที่มีบัตรที่สองจริง หรือบัตรปลอมที่ผ่านการตรวจ เพราะการตรวจใบหน้ารันในเบราว์เซอร์ |
| นับคะแนนแล้วตรวจไม่ได้ | บัตรที่เข้ารหัสแล้วเป็น account สาธารณะบน Solana และผลรวมถูกเขียนลงเชนหนึ่งครั้งหลังหมดเวลา ใครก็อ่านได้ | แอดมินเป็นคนถอดรหัสนอกเชน ดูหัวข้อข้อจำกัด |
| แก้คะแนนทีหลัง | ส่งบัตรแล้วแก้ไม่ได้ และเวลาเริ่ม/จบถูกบังคับด้วยโปรแกรม | อำนาจของแอดมินในการเลือกว่าเว็บจะแสดงการเลือกตั้งไหน |
| ความเป็นส่วนตัว | บัตรถูกเข้ารหัสด้วย public key ของการเลือกตั้ง ไม่มีฐานข้อมูลฝั่งเซิร์ฟเวอร์ การ claim เลขบัตรอ้างอิงจาก hash ของเลขบัตรและไม่มี wallet ปนอยู่ และไม่เก็บคะแนนใบหน้า | แอดมินถือ key ถอดรหัส และเซิร์ฟเวอร์เห็นเลขบัตรกับ wallet ใน request เดียวกัน ดูหัวข้อข้อจำกัด |
| โชว์คะแนนให้คนซื้อเสียง | ไม่มีใบเสร็จที่พิสูจน์ได้ว่าโหวตใคร | คนซื้อยังขอให้ถ่ายหน้าจอตอนกดโหวตได้ |

## ทำงานอย่างไร

1. **แอดมินตั้งการเลือกตั้ง** ที่ `/admin` สร้างการเลือกตั้ง เพิ่มพรรค และสร้างคู่กุญแจเข้ารหัสในเบราว์เซอร์ public key ขึ้นเชน ส่วน secret key ดาวน์โหลดเป็นไฟล์ `election-<id>.json` ต้องเก็บแบบออฟไลน์
2. **ผู้โหวตเชื่อม Phantom** ที่หน้าแรก
3. **ผู้โหวตยืนยันตัวตน** ที่ `/verify` เบราว์เซอร์อ่านเลขบัตรด้วย OCR (tesseract.js) หาใบหน้าบนบัตร ทดสอบ liveness (หันซ้าย ขวา เงย ก้ม กะพริบตา) แล้วเทียบหน้าสดกับรูปบนบัตร (face-api) ส่งไปเซิร์ฟเวอร์เฉพาะผลการตรวจ ไม่ส่งรูปภาพ
4. **เซิร์ฟเวอร์ลงทะเบียน wallet** `POST /api/verify-voter` ตรวจช่วงเวลาของการเลือกตั้งบนเชน ตรวจ checksum เลขบัตร claim `HMAC(pepper, เลขบัตร)` ต่อหนึ่งการเลือกตั้ง โดยสร้าง account ว่างบน Solana ที่ address มาจาก hash นั้น (สร้างได้ครั้งเดียวต่อการเลือกตั้ง) แล้วเรียก `register_voter` ที่เซ็นด้วย key ของแอดมิน จากนั้นโอน 0.003 SOL ให้ wallet เพื่อจ่ายค่าสร้าง account โหวต ถ้าขั้นตอนหลัง claim พลาด จะปิด account ที่เพิ่ง claim และคืน rent ให้แอดมิน ผู้โหวตจึงลองใหม่ได้
5. **ผู้โหวตกาบัตร** ที่ `/vote` เบราว์เซอร์สร้างบัตรขนาด 80 byte (`ephemeral public key ‖ nonce ‖ NaCl box ของ party id`) แล้ว wallet ของผู้โหวตเองเซ็น transaction `vote`
6. **แอดมินเปิดผล** หลังหมดเวลา โหลดไฟล์ key ถอดรหัสบัตรทุกใบในเครื่อง ดูตัวอย่างผล แล้วส่ง `reveal_results` โปรแกรมรับได้ครั้งเดียวต่อการเลือกตั้ง หน้า `/scoreboard` อ่านผลจากเชน

## หน้าเว็บและ API

| Route | หน้าที่ |
| --- | --- |
| `/` | เชื่อม wallet |
| `/verify` | สแกนบัตร ตรวจ liveness เทียบใบหน้า ลงทะเบียนสิทธิ์ |
| `/vote` | เลือกพรรคและส่งบัตรที่เข้ารหัสแล้ว |
| `/scoreboard` | ผลที่เปิดเผยแล้ว อ่านจาก Solana |
| `/admin` | สร้างการเลือกตั้งและพรรค สร้าง key ลงทะเบียนผู้โหวตด้วยมือ เปิดผล และเลือกการเลือกตั้งที่เว็บใช้อยู่ |
| `GET /api/config` | election id ที่ใช้ทั้งเว็บ |
| `GET /api/election-status` | ยังไม่เริ่ม / กำลังโหวต / จบแล้ว อ่านจากเชน |
| `POST /api/verify-voter` | ลงทะเบียนผู้โหวตที่ผ่านการตรวจ (ฝั่งเซิร์ฟเวอร์ ใช้ key แอดมิน) |
| `POST /api/admin/election-id` | เปลี่ยนการเลือกตั้งที่ใช้อยู่ ต้องมีลายเซ็นจาก wallet แอดมิน และปฏิเสธคำขอที่เก่ากว่า 5 นาที |

## Smart contract

Program ID (devnet): `28Pb8bp4T6Eb1pRNVYe6BUS3PRHjyr1wsha2PA4sn9Lj`  
สร้างด้วย Anchor 1.0.1 และ Rust 1.89.0

| Instruction | ใครเรียกได้ | เงื่อนไข |
| --- | --- | --- |
| `create_election` | แอดมิน | ชื่อ 1–100 ตัวอักษร คำอธิบายไม่เกิน 1000 เวลาเริ่มต้องก่อนเวลาจบ และเวลาจบต้องยังไม่ผ่านไป |
| `create_party` | แอดมิน | ชื่อพรรคไม่เกิน 100 ตัวอักษร URL โลโก้ไม่เกิน 500 |
| `initialize_election_crypto` | แอดมิน | เก็บ public key เข้ารหัสขนาด 32 byte |
| `register_voter` | แอดมิน | ทำได้หลังเวลาเริ่ม หนึ่ง account ต่อหนึ่ง wallet ต่อหนึ่งการเลือกตั้ง |
| `vote` | wallet ที่ลงทะเบียนแล้ว | ระหว่างเวลาเริ่มถึงเวลาจบ โหวตได้ครั้งเดียว บัตรไม่เกิน 128 byte |
| `reveal_results` | แอดมิน | ทำได้หลังเวลาจบ ครั้งเดียว ไม่เกิน 50 พรรค |

account ทั้งหมดเป็น PDA: `election`, `election_crypto`, `party`, `voter`, `vote`, `election_result` โดยใช้ election id เป็นส่วนหนึ่งของ seed

แอดมินคือ public key เดียวที่ฝังไว้เป็น `ADMIN_PUBKEY` ใน `smart-contract/blockvote/programs/blockvote/src/lib.rs` ถ้า fork ไปใช้ต้องเปลี่ยนค่านี้

## ข้อจำกัดและสิ่งที่ต้องเชื่อใจ

อ่านส่วนนี้ก่อนนำไปใช้กับงานที่มีผลจริง

- **ต้องเชื่อใจแอดมิน** key เดียวสร้างการเลือกตั้ง ลงทะเบียนผู้โหวตทุกคน ถือ key ถอดรหัส และเขียนผลลงเชน โปรแกรมตรวจได้ว่าผลรวมไม่มีพรรคซ้ำและยอดรวมสมเหตุสมผล แต่ตรวจไม่ได้ว่าตัวเลขตรงกับบัตรจริง เพราะการถอดรหัสทำนอกเชน
- **แอดมินมีโอกาสรู้ว่าใครโหวตใคร** account โหวตสร้างจาก wallet ของผู้โหวต และแอดมินถอดรหัสบัตรได้ เราไม่เก็บ wallet คู่กับเลขบัตร ธุรกรรม claim กับ `register_voter` ถูกส่งด้วย key แอดมินห่างกันไม่กี่วินาที คนที่ดูบนเชนอาจจับคู่จากเวลาได้ นอกจากนี้เซิร์ฟเวอร์ได้รับทั้งสองอย่างใน request เดียว และโอน SOL ในขั้นตอนเดียวกัน ผู้ดูแลระบบที่แอบ log ไว้จะโยงสองอย่างนี้ได้ ทางแก้คือแยกบทบาท หรือใช้ threshold decryption ซึ่งยังไม่ได้ทำ
- **election ที่เปิดใช้งานเก็บเป็นไฟล์หรือ env** ไม่มีฐานข้อมูล บนโฮสต์ที่ดิสก์เขียนไม่ได้ (Vercel) การสลับจากหน้า `/admin` จะบันทึกไม่ได้ ให้ตั้ง `ACTIVE_ELECTION_ID` แล้ว redeploy
- **ยังไม่มีใครตรวจผลรวมได้โดยไม่พึ่งแอดมิน** ถ้าเปิดเผย secret key หลังประกาศผล ทุกคนจะนับซ้ำเองได้ แต่ UI ตอนนี้ยังไม่มีขั้นตอนนี้
- **การยืนยันตัวตนทำฝั่งเบราว์เซอร์** ค่าความเหมือนใบหน้าและ liveness คำนวณบนเครื่องผู้โหวตแล้วส่งเป็นตัวเลข เซิร์ฟเวอร์ตรวจแค่ช่วงของค่า ไม่ได้ตรวจที่มา ในโค้ดเองก็ระบุว่าเหมาะกับงาน demo ระดับโรงเรียน ไม่เทียบเท่าบริการ eKYC จริง
- **hash ของเลขบัตรแข็งแรงเท่ากับ pepper** เลขบัตรประชาชนไทยมี 13 หลักและมี checksum ถ้า `ID_HASH_PEPPER` รั่ว จะเดาย้อนกลับได้เร็ว และ address ของ claim เปิดดูได้บนเชน ต้องเก็บเป็นความลับ และไม่เปลี่ยนค่ากลางการเลือกตั้ง
- **เซิร์ฟเวอร์ถือ `ADMIN_PRIVATE_KEY`** ใครได้ environment variable ตัวนี้ไปก็คุม wallet แอดมินได้
- **ใช้ได้เฉพาะ devnet** program ID, RPC และ wallet แอดมินฝังอยู่ในโค้ด ถ้าจะย้ายไป mainnet ต้องแก้ตามหัวข้อ [ย้ายไป mainnet](#ย้ายไป-mainnet)
- **รองรับ Phantom เท่านั้น** และ model ตรวจใบหน้าโหลดจาก CDN สาธารณะตอนใช้งาน

## โครงสร้าง repo

```
blockvote/
├── web/blockvote/        แอป Next.js (deploy ไป blockvote.space)
│   ├── app/              หน้าเว็บและ API routes
│   ├── components/
│   ├── lib/              ฟังก์ชัน Solana, เข้ารหัส, face-match, liveness
│   │   └── idl/          สำเนา IDL ของโปรแกรม
│   └── tests/
├── smart-contract/blockvote/   Anchor workspace
│   ├── programs/blockvote/
│   └── tests/            สคริปต์ TypeScript แยกตาม instruction
├── README.md  README.th.md
├── CONTRIBUTING.md  SECURITY.md  LICENSE
└── .env.example
```

ฝั่ง `web/blockvote/` ต้องใช้จาก contract แค่ไฟล์ `web/blockvote/lib/idl/blockvote.json` ไม่เคย import อะไรจาก `smart-contract/` ทั้งสองส่วนจึง build และ deploy แยกกันได้

## วิธีรันในเครื่อง

ต้องมี Node.js 20 ขึ้นไป และ Phantom ที่ตั้งเป็น devnet ไม่ต้องมีฐานข้อมูล

```bash
git clone https://github.com/p33mTheRealOne/blockvote_up.git
cd blockvote_up/web/blockvote
npm install
cp ../../.env.example .env.local     # แล้วกรอกค่า
npm run dev
```

```bash
npm run dev
```

เปิด http://localhost:3000

### Environment variables

| ชื่อ | ใช้ที่ไหน | หมายเหตุ |
| --- | --- | --- |
| `ACTIVE_ELECTION_ID` | เซิร์ฟเวอร์ | ไม่บังคับ election ที่เว็บใช้เมื่อยังไม่มี `.data/active-election.json` จำเป็นบนโฮสต์ที่ดิสก์เขียนไม่ได้ เช่น Vercel |
| `DATA_DIR` | เซิร์ฟเวอร์ | ไม่บังคับ โฟลเดอร์เก็บ `active-election.json` ค่าเริ่มต้นคือ `.data` |
| `ID_HASH_PEPPER` | เซิร์ฟเวอร์ | สตริงสุ่มยาวๆ ใช้ทำ HMAC ของเลขบัตร |
| `ADMIN_PRIVATE_KEY` | เซิร์ฟเวอร์ | secret key ของ wallet แอดมิน แบบ Base58 หรือ JSON byte array ต้องตรงกับ `ADMIN_PUBKEY` ใน contract |
| `SOLANA_RPC_URL` | เซิร์ฟเวอร์ | ค่าเริ่มต้น `https://api.devnet.solana.com` |
| `NEXT_PUBLIC_SOLANA_RPC_URL` | เซิร์ฟเวอร์ (election-status) | ถ้าใช้ ค่านี้เบราว์เซอร์มองเห็นได้ อย่าใส่ RPC key ส่วนตัว |

RPC ฝั่งเบราว์เซอร์ตอนนี้เป็นค่าคงที่ใน `web/blockvote/lib/anchor.ts`

wallet แอดมินต้องมี SOL บน devnet เพราะใช้จ่ายค่าสร้าง account โอน 0.003 SOL ให้ผู้โหวตที่ผ่านการตรวจแต่ละคน และวาง rent ประมาณ 0.0009 SOL ต่อ account claim เลขบัตรแต่ละใบ

### จัดการเลือกตั้งตั้งแต่ต้นจนจบ

1. เปิด `/admin` ด้วย wallet แอดมินใน Phantom
2. **Create Election**: id ชื่อ คำอธิบาย เวลาเริ่มและจบ
3. **Create Party**: เพิ่มพรรคพร้อมชื่อและ URL โลโก้
4. **Encryption key**: สร้างแล้วเก็บไฟล์ `election-<id>.json` ไว้ที่ปลอดภัยแบบออฟไลน์
5. ในช่อง active election ตั้ง election id ที่เว็บจะใช้ ระบบจะเขียนไฟล์ `.data/active-election.json` ถ้าอยู่บน Vercel เขียนไม่ได้ ให้ตั้ง `ACTIVE_ELECTION_ID` แล้ว redeploy แทน
6. ผู้โหวตไปที่ `/` → `/verify` → `/vote` ระหว่างที่การเลือกตั้งเปิดอยู่
7. หลังหมดเวลา ที่ **Reveal Results** โหลดไฟล์ key ดูตัวอย่างผล แล้วส่ง
8. แชร์หน้า `/scoreboard`

### Smart contract

```bash
cd smart-contract/blockvote
yarn install            # หรือ npm install
anchor build
anchor deploy --provider.cluster devnet
```

Anchor อ่าน wallet สำหรับ deploy จาก `~/.config/solana/id.json` (ดู `Anchor.toml`) สคริปต์ใน `tests/` เป็นเครื่องมือ command line ไม่ใช่ชุดเทสต์:

```bash
export ANCHOR_PROVIDER_URL=https://api.devnet.solana.com
export ANCHOR_WALLET=~/.config/solana/id.json

npx ts-node tests/create_election.ts <election_id> "<ชื่อ>" "<คำอธิบาย>" <start_unix> <end_unix>
npx ts-node tests/init_election_crypto.ts <election_id>
npx ts-node tests/create_party.ts <election_id> <logo_url> "<ชื่อพรรค>"
npx ts-node tests/register_voter.ts <wallet_address> <election_id>
npx ts-node tests/vote.ts <election_id> <party_id>
npx ts-node tests/decrypt_votes.ts <election_id>
npx ts-node tests/show_all_elections.ts
npx ts-node tests/show_all_parties.ts <election_id>
```

ถ้าแก้โปรแกรม ให้ build ใหม่แล้วคัดลอก IDL ใหม่ไปที่ `web/blockvote/lib/idl/blockvote.json`

## Deploy blockvote.space จาก repo นี้

เว็บกับ contract อยู่ใน repo เดียวกัน แต่ deploy เฉพาะ `web/blockvote/` บน Vercel:

1. Import GitHub repository
2. ที่ **Settings → General → Root Directory** ตั้งเป็น `web/blockvote` Framework preset เลือก Next.js
3. ใส่ environment variables ตามตารางด้านบน สำหรับ Production
4. ที่ **Settings → Git → Ignored Build Step** ใส่คำสั่ง
   ```bash
   git diff --quiet HEAD^ HEAD -- .
   ```
   Vercel รันคำสั่งนี้ในโฟลเดอร์ root directory ดังนั้น commit ที่แก้แค่ `smart-contract/` หรือเอกสารจะไม่ทำให้ deploy ใหม่
5. เพิ่มโดเมน `blockvote.space` ที่ **Settings → Domains**

เมื่อตั้ง Root Directory เป็น `web/blockvote` Vercel จะติดตั้งและ build เฉพาะโฟลเดอร์นั้น `smart-contract/` ไม่เกี่ยวกับการ build เลย โฮสต์อื่นก็ทำแบบเดียวกัน คือสั่ง build ที่ `web/blockvote/` (`cd web/blockvote && npm ci && npm run build`)

### ย้ายไป mainnet

อย่าทำกับโมเดลความเชื่อใจแบบปัจจุบัน ถ้ายังจะลองกับการโหวตที่ควบคุมได้ อย่างน้อยต้องแก้:

- `PROGRAM_ID` ใน `web/blockvote/lib/anchor.ts`, `web/blockvote/lib/solana-admin.ts` และ `web/blockvote/app/api/election-status/route.ts`
- `RPC_ENDPOINT` ใน `web/blockvote/lib/anchor.ts` และลิงก์ explorer ที่ใช้ `cluster=devnet`
- `ADMIN_WALLET` ใน `web/blockvote/lib/election.ts` และ `ADMIN_PUBKEY` ใน contract
- `cluster` ใน `smart-contract/blockvote/Anchor.toml` แล้ว deploy โปรแกรมใหม่

## ร่วมพัฒนา ความปลอดภัย ลิขสิทธิ์

- [CONTRIBUTING.md](CONTRIBUTING.md)
- [SECURITY.md](SECURITY.md): พบช่องโหว่โปรดแจ้งแบบส่วนตัว
- [MIT License](LICENSE)
