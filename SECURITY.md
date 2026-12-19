# Security Policy / นโยบายความปลอดภัย

[English](#english) | [ภาษาไทย](#ภาษาไทย)

## English

### Status

BlockVote is a prototype running on Solana devnet. It has not been audited. Do not use it for an election where the result matters to anyone's job, money or safety. The known design limits are listed in the README under "Limitations and trust model"; reports about those are still welcome, but they are known.

### Supported versions

Only the latest commit on `main` and what is deployed at blockvote.space.

### Reporting a vulnerability

Please do not open a public issue.

Use GitHub's private reporting: on the repository page go to **Security → Report a vulnerability**. If that is not available, contact the repository owner [@p33mTheRealOne](https://github.com/p33mTheRealOne) through the contact details on their GitHub profile.

Include what you found, the steps to reproduce it, which part is affected (`web/blockvote/`, `smart-contract/blockvote/`, or the deployment), and what an attacker gains. A short proof of concept is enough.

You can expect a first reply within 7 days. After a fix is out we will credit you in the release notes if you want that.

### In scope

- Anything that lets someone vote without passing registration, vote twice, or vote after the end time
- Anything that links a wallet to a citizen ID, or exposes the ID number, the face score, or the pepper
- Calling admin-only routes or instructions without the admin key, or replaying a signed admin request
- Reading or changing another voter's ballot
- Secrets committed to the repository
- Bugs in `reveal_results` that allow a result to be written twice or before the end time

### Out of scope

- Devnet SOL, devnet outages, or RPC rate limits
- Findings that need the admin's private key or the server's environment variables to begin with
- Social engineering, physical access, and attacks on Phantom or the Solana network themselves
- Denial of service by sending large volumes of traffic
- Reports with no demonstrated effect

### If you find a secret in the repo

Tell us, and we will rotate it. Removing it from the latest commit is not enough, because git history keeps it.

---

## ภาษาไทย

### สถานะ

BlockVote เป็นต้นแบบที่รันบน Solana devnet และยังไม่ผ่านการ audit อย่านำไปใช้กับการเลือกตั้งที่ผลมีผลต่องาน เงิน หรือความปลอดภัยของใคร ข้อจำกัดด้านการออกแบบที่รู้อยู่แล้วเขียนไว้ใน README หัวข้อ "ข้อจำกัดและสิ่งที่ต้องเชื่อใจ" ถ้าจะรายงานเรื่องเหล่านั้นก็ยินดี แต่ถือว่าเป็นเรื่องที่ทราบอยู่แล้ว

### เวอร์ชันที่ดูแล

เฉพาะ commit ล่าสุดบน `main` และสิ่งที่ deploy อยู่ที่ blockvote.space

### วิธีรายงานช่องโหว่

โปรดอย่าเปิด issue สาธารณะ

ใช้การรายงานแบบส่วนตัวของ GitHub: ที่หน้า repository ไปที่ **Security → Report a vulnerability** ถ้าใช้ไม่ได้ ให้ติดต่อเจ้าของ repository [@p33mTheRealOne](https://github.com/p33mTheRealOne) ตามช่องทางในโปรไฟล์ GitHub

ระบุสิ่งที่พบ ขั้นตอนทำซ้ำ ส่วนที่ได้รับผลกระทบ (`web/blockvote/`, `smart-contract/blockvote/` หรือการ deploy) และผู้โจมตีได้อะไรจากช่องโหว่นี้ proof of concept สั้นๆ ก็พอ

คาดหวังได้ว่าจะได้คำตอบแรกภายใน 7 วัน หลังแก้เสร็จจะให้เครดิตในบันทึกการออกเวอร์ชันถ้าคุณต้องการ

### อยู่ในขอบเขต

- ทุกอย่างที่ทำให้โหวตได้โดยไม่ผ่านการลงทะเบียน โหวตซ้ำ หรือโหวตหลังหมดเวลา
- ทุกอย่างที่โยง wallet กับเลขบัตรประชาชนได้ หรือทำให้เห็นเลขบัตร คะแนนใบหน้า หรือ pepper
- เรียก route หรือ instruction เฉพาะแอดมินโดยไม่มี key แอดมิน หรือเล่นซ้ำคำขอที่แอดมินเซ็นไว้
- อ่านหรือแก้บัตรลงคะแนนของผู้โหวตคนอื่น
- ความลับที่หลุดอยู่ใน repository
- บั๊กใน `reveal_results` ที่ทำให้เขียนผลซ้ำได้หรือเขียนก่อนหมดเวลา

### นอกขอบเขต

- SOL บน devnet, devnet ล่ม หรือ rate limit ของ RPC
- ช่องโหว่ที่ต้องมี private key ของแอดมินหรือ environment variable ของเซิร์ฟเวอร์ตั้งแต่ต้น
- social engineering การเข้าถึงเครื่องจริง และการโจมตี Phantom หรือเครือข่าย Solana เอง
- การโจมตีแบบ denial of service ด้วยปริมาณทราฟฟิก
- รายงานที่ไม่ได้แสดงผลกระทบจริง

### ถ้าพบความลับใน repo

แจ้งมา เราจะเปลี่ยนความลับนั้น การลบออกจาก commit ล่าสุดไม่พอ เพราะประวัติ git ยังเก็บไว้
