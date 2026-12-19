# Contributing / การร่วมพัฒนา

[English](#english) | [ภาษาไทย](#ภาษาไทย)

## English

Thanks for looking at BlockVote. Bug reports, fixes, docs and questions are all welcome.

### Before you start

- Search existing issues first.
- For anything larger than a small fix, open an issue and describe what you want to change before writing the code. Changes to the smart contract in particular affect every deployed election.
- Security problems go to [SECURITY.md](SECURITY.md), not to a public issue.

### Setup

Follow "Run it locally" in the [README](README.md). Web work happens in `web/blockvote/`, contract work in `smart-contract/blockvote/`.

```bash
cd web/blockvote
npm install
npm run lint
npm run build      # run this before opening a PR
```

```bash
cd smart-contract/blockvote
yarn install
anchor build
yarn lint          # prettier check on the TypeScript scripts
```

### Pull requests

1. Fork, then branch from `main`: `fix/short-name` or `feat/short-name`.
2. Keep one change per pull request. A bug fix and a refactor are two pull requests.
3. If you change the program's instructions or accounts, rebuild and update `web/blockvote/lib/idl/blockvote.json` in the same PR.
4. Say what you ran. "Built and tried the vote flow on devnet with a test wallet" is a good description. "Should work" is not.
5. Commit messages: a short imperative line, for example `Reject votes after end_unix in election-status`.

### Rules that matter here

- Never commit `.env.local`, the `.data/` folder, wallet keypairs, `election-*.json` key files, or anything under `smart-contract/blockvote/target/deploy/`. Check `git status` before you push.
- Do not add code that stores a wallet address next to a citizen ID, an ID number in plain text, or face images. The privacy claims in the README depend on this.
- Do not add analytics or third-party scripts to `/verify` or `/vote`.
- Do not invent numbers in docs. If a figure has no source, leave it out.

### Where help is wanted

These are open problems named in the README's limitations section: splitting the admin role, threshold or published-key decryption so anyone can recompute the tally, server-side face verification, rate limiting on `/api/verify-voter`, support for wallets other than Phantom, and automated tests for the contract (`litesvm` is already in `Cargo.toml`).

### License

By contributing you agree that your work is released under the [MIT License](LICENSE).

---

## ภาษาไทย

ขอบคุณที่สนใจ BlockVote ยินดีรับทั้งรายงานบั๊ก การแก้โค้ด เอกสาร และคำถาม

### ก่อนเริ่ม

- ค้นหา issue ที่มีอยู่แล้วก่อน
- ถ้าเป็นงานที่ใหญ่กว่าการแก้เล็กน้อย ให้เปิด issue อธิบายสิ่งที่จะเปลี่ยนก่อนลงมือเขียน โดยเฉพาะการแก้ smart contract เพราะกระทบทุกการเลือกตั้งที่ deploy ไปแล้ว
- ปัญหาด้านความปลอดภัยให้ส่งตาม [SECURITY.md](SECURITY.md) อย่าเปิดเป็น issue สาธารณะ

### เตรียมเครื่อง

ทำตามหัวข้อ "วิธีรันในเครื่อง" ใน [README.th.md](README.th.md) งานฝั่งเว็บอยู่ใน `web/blockvote/` งาน contract อยู่ใน `smart-contract/blockvote/`

```bash
cd web/blockvote
npm install
npm run lint
npm run build      # รันก่อนเปิด PR
```

```bash
cd smart-contract/blockvote
yarn install
anchor build
yarn lint          # ตรวจ prettier ของสคริปต์ TypeScript
```

### Pull request

1. Fork แล้วแตก branch จาก `main` ตั้งชื่อ `fix/ชื่อสั้นๆ` หรือ `feat/ชื่อสั้นๆ`
2. หนึ่ง PR ต่อหนึ่งเรื่อง แก้บั๊กกับ refactor แยกเป็นสอง PR
3. ถ้าแก้ instruction หรือ account ของโปรแกรม ให้ build ใหม่และอัปเดต `web/blockvote/lib/idl/blockvote.json` ใน PR เดียวกัน
4. เขียนว่าคุณรันอะไรไปบ้าง เช่น "build แล้ว และลองโหวตบน devnet ด้วย wallet ทดสอบ" ใช้ได้ ส่วน "น่าจะใช้ได้" ยังไม่พอ
5. commit message เป็นประโยคสั้นๆ เช่น `Reject votes after end_unix in election-status`

### กฎที่สำคัญของโปรเจกต์นี้

- ห้าม commit `.env.local`, โฟลเดอร์ `.data/`, keypair ของ wallet, ไฟล์ key `election-*.json` หรืออะไรก็ตามใน `smart-contract/blockvote/target/deploy/` เช็ก `git status` ก่อน push ทุกครั้ง
- ห้ามเพิ่มโค้ดที่เก็บ wallet คู่กับเลขบัตร เก็บเลขบัตรแบบไม่ hash หรือเก็บรูปใบหน้า เพราะสิ่งที่ README บอกเรื่องความเป็นส่วนตัวขึ้นกับเรื่องนี้
- ห้ามใส่ analytics หรือสคริปต์ของบุคคลที่สามในหน้า `/verify` และ `/vote`
- ห้ามแต่งตัวเลขในเอกสาร ถ้าตัวเลขไหนไม่มีแหล่งอ้างอิง ให้ตัดออก

### เรื่องที่อยากได้ความช่วยเหลือ

เป็นปัญหาที่ระบุไว้ในหัวข้อข้อจำกัดของ README: แยกบทบาทแอดมิน, threshold decryption หรือการเปิดเผย key หลังประกาศผลเพื่อให้ทุกคนนับซ้ำได้, การตรวจใบหน้าฝั่งเซิร์ฟเวอร์, rate limit ให้ `/api/verify-voter`, รองรับ wallet อื่นนอกจาก Phantom และเทสต์อัตโนมัติสำหรับ contract (`litesvm` อยู่ใน `Cargo.toml` แล้ว)

### ลิขสิทธิ์

การส่งงานเข้ามาถือว่าคุณยอมให้เผยแพร่งานนั้นภายใต้ [MIT License](LICENSE)
