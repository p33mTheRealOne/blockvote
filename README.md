# BlockVote

[English](README.md) | [ภาษาไทย](README.th.md)

An election system on Solana where each voter is checked once against a Thai ID card and a live face scan, votes with a wallet that is never stored next to their name, and can see the final count on-chain.

Live site: [blockvote.space](https://blockvote.space)  
Network: Solana **devnet** (prototype, not for real elections yet. See [Limitations](#limitations-and-trust-model))

This repository holds both parts of the project:

| Folder | What it is |
| --- | --- |
| `web/blockvote/` | Next.js app. This is what runs at blockvote.space |
| `smart-contract/blockvote/` | Anchor program (Rust) that stores elections, parties, voters and encrypted ballots |

---

## What BlockVote is

BlockVote lets an organiser run a vote where:

1. Only people who pass an ID + face check get the right to vote, and each ID card can claim that right once per election.
2. The ballot is encrypted in the voter's browser before it goes on-chain.
3. After voting closes, the result is written on-chain, and anyone can read it from the scoreboard page.

It started as a school election project, and the code still reflects that. It is a working prototype of the idea, not a certified voting system.

## The problem

Thai elections keep running into the same three kinds of trouble. The examples below come from the February 2026 general election and from the Senate election before it. They are allegations and disputes as reported by news outlets, and the Election Commission (EC) has contested several of them. BlockVote does not claim that any specific election was rigged. It claims that these are the places where voters currently have to take someone's word for it.

**Counting that voters cannot check.** After the 8 February 2026 election, [Reuters reported](https://www.nst.com.my/amp/world/region/2026/02/1376015/opposition-demands-recounts-thai-election-results-face-scrutiny) pressure on the EC over videos of ballots counted in the dark, valid votes marked as spoiled, and mismatches between polling-station figures and the EC's online system. The EC later [looked at recounts in 20+ polling units](https://www.khaosodenglish.com/politics/2026/02/17/thai-ec-may-order-recounts-at-20-polling-units/) where ballots cast and voters recorded did not match, and a recount in [Suphan Buri](https://www.khaosodenglish.com/politics/2026/02/28/hundreds-of-votes-shift-in-suphan-buri-recount/amp/) changed some party-list totals slightly. In other places, such as [Chon Buri Constituency 1](https://en.thairath.co.th/news/politic/2913905), the EC reviewed complaints and found no grounds for a recount. Either way, the person who cast the vote has no way to confirm that it was counted as cast. Observers are also thin on the ground: one group said it [had only 50 people in the field](https://www.khaosodenglish.com/featured/2026/02/12/thailand-election-2026-how-justified-is-the-call-for-a-nationwide-vote-recount/).

**Ballot secrecy.** The 2026 ballots carried a barcode (party-list) or QR code (constituency). The People's Party and others argued these could link a ballot to the stub a voter signs, and the Ombudsman [petitioned the Constitutional Court](https://www.pattayamail.com/thailandnews/thailands-ombudsman-to-petition-constitutional-court-over-qr-codes-on-ballots-in-february-8-election-539385). The EC said the codes are an anti-counterfeiting measure and that ballots, stubs and the voter register are stored separately. On 28 September 2026 the court [ruled the codes did not violate the Constitution](https://www.khaosodenglish.com/featured/2026/09/28/court-rules-2026-general-election-remains-valid-amid-barcode-controversy/amp/). In its reasoning it accepted that identifying a voter is theoretically possible if the ballot, stub and register are combined, and treated secrecy as conditional on how those records are guarded. That is the point: on paper, secrecy depends on institutions behaving.

**Vote buying and weak consequences.** On the first day after the election the EC reported [113 complaints, with vote buying the most common](https://www.nationthailand.com/news/general/40062318). Earlier reporting cited by [Prachatai English](https://prachataienglish.com/node/11781) says that of 80 vote-buying complaints involving 200 people, only eight were found guilty. In September 2026 the EC [accused 26 senators](https://www.malaymail.com/amp/news/world/2026/09/14/thailand-accuses-26-senators-of-rigging-election-in-vote-buying-scandal/235226) of colluding to rig the previous Senate election. Vote buying depends on the buyer being able to check how someone voted, so it gets harder when a ballot cannot be shown to anyone.

## What BlockVote changes

| Problem | What BlockVote does | What it does not fix |
| --- | --- | --- |
| Duplicate or ghost voters | One ID card can claim one voting right per election. The ID is used only as an HMAC-SHA256 hash, recorded as an on-chain claim account. One wallet can vote once, enforced by the program. | A person with a second valid ID, or a forged one that passes the check. The face check runs in the browser. |
| Count nobody can check | Encrypted ballots are public accounts on Solana. The result is also written on-chain, once, after the end time. Anyone can read both. | The tally is decrypted off-chain by the admin. See below. |
| Changing the vote after the fact | A ballot cannot be edited once submitted. Start and end times are enforced by the program. | Nothing about the admin's power to choose which election the site shows. |
| Voter privacy | The ballot is encrypted with an election public key. No server database exists. The ID claim is derived from the ID hash and never contains the wallet address, and the face score is not stored. | The admin holds the decryption key and the server sees ID and wallet in the same request. See below. |
| Showing a vote to a buyer | There is no receipt that proves who you voted for. | A buyer can still ask for screenshots of the voting screen. |

## How it works

1. **Admin sets up an election** from `/admin`: creates the election, adds parties, and generates the encryption key pair in the browser. The public key goes on-chain. The secret key is downloaded as `election-<id>.json` and has to be kept offline.
2. **Voter connects Phantom** on the home page.
3. **Voter verifies** on `/verify`. The browser reads the ID number from the card with OCR (tesseract.js), finds the face on the card, runs a liveness challenge (turn left, right, up, down, blink), and compares the live face with the card photo (face-api). Only the result goes to the server, not the images.
4. **The server registers the wallet.** `POST /api/verify-voter` checks the election window on-chain, validates the Thai ID checksum, claims `HMAC(pepper, id)` for this election by creating an empty account on Solana whose address is derived from that hash (it can only exist once per election), and calls `register_voter` signed by the admin key. It then sends the wallet 0.003 SOL so it can pay for its vote account. If anything fails after the claim, the claim account is closed and its rent returned to the admin, so the voter can try again.
5. **Voter votes** on `/vote`. The browser builds an 80-byte ballot (`ephemeral public key ‖ nonce ‖ NaCl box of the party id`), and the voter's own wallet signs the `vote` transaction.
6. **Admin reveals** after the end time: loads the key file, decrypts every ballot locally, previews the count, and submits `reveal_results`. The program accepts this once per election. The scoreboard at `/scoreboard` reads the result from the chain.

## Pages and API

| Route | Purpose |
| --- | --- |
| `/` | Connect wallet |
| `/verify` | ID card scan, liveness check, face match, voter registration |
| `/vote` | Choose a party and submit the encrypted ballot |
| `/scoreboard` | Revealed result, read from Solana |
| `/admin` | Create election and parties, generate keys, register voters by hand, reveal results, choose the active election |
| `GET /api/config` | Active election id for the whole site (from `.data/active-election.json`, else env `ACTIVE_ELECTION_ID`, else the default in `lib/election.ts`) |
| `GET /api/election-status` | Not started / active / ended, read from the chain |
| `POST /api/verify-voter` | Registers a verified voter (server only, uses the admin key) |
| `POST /api/admin/election-id` | Changes the active election. Needs a signature from the admin wallet and rejects requests older than 5 minutes |

## Smart contract

Program ID (devnet): `28Pb8bp4T6Eb1pRNVYe6BUS3PRHjyr1wsha2PA4sn9Lj`  
Built with Anchor 1.0.1 and Rust 1.89.0.

| Instruction | Who | Rule |
| --- | --- | --- |
| `create_election` | admin | name 1–100 chars, description up to 1000, start < end, end in the future |
| `create_party` | admin | party name up to 100 chars, logo URL up to 500 |
| `initialize_election_crypto` | admin | stores the 32-byte encryption public key |
| `register_voter` | admin | only after the start time, one account per wallet per election |
| `vote` | registered wallet | between start and end, once, ballot up to 128 bytes |
| `reveal_results` | admin | only after the end time, only once, up to 50 parties |

Accounts are PDAs: `election`, `election_crypto`, `party`, `voter`, `vote`, `election_result`, each seeded with the election id.

The admin is a single hard-coded public key, `ADMIN_PUBKEY` in `smart-contract/blockvote/programs/blockvote/src/lib.rs`. If you fork this, change it.

## Limitations and trust model

Read this before using it for anything that matters.

- **The admin is trusted.** One key creates the election, registers every voter, holds the ballot decryption key, and writes the result. The program checks that the tally has no duplicate parties and a sane total, but it cannot check that the numbers match the ballots, because decryption happens off-chain.
- **The admin can in principle see who voted for what.** Each vote account is derived from the voter's wallet, and the admin can decrypt each ballot. We never store wallet next to ID, but the claim transaction and the `register_voter` transaction are both sent by the admin key a moment apart, so someone watching the chain could correlate them by time. Also, the server receives both in the same request and sends the airdrop in the same flow. An operator who logged that could link them. Splitting the roles or using threshold decryption would fix this. It is not built.
- **Nobody can verify the tally without the admin's cooperation.** Publishing the secret key after the reveal would let anyone recompute the count. The current UI does not do that.
- **The active election is a file or an env var.** There is no database. On hosts with a read-only disk (Vercel) the `/admin` switch cannot save, so set `ACTIVE_ELECTION_ID` and redeploy.
- **Identity checking is browser-side.** Face similarity and liveness are computed on the voter's device and sent to the server as numbers. The server validates their range, not their origin. The code says it itself: fine for a school demo, not equal to a proper eKYC service.
- **The ID hash is only as strong as the pepper.** A Thai ID number is 13 digits with a checksum, so it can be brute-forced quickly if `ID_HASH_PEPPER` leaks, and the claim addresses are public on-chain. Keep it secret and do not rotate it mid-election.
- **The server holds `ADMIN_PRIVATE_KEY`.** Anyone who gets that environment variable controls the admin wallet.
- **Devnet only.** The program ID, RPC URL and admin wallet are hard-coded. Moving to mainnet needs the edits listed in [Going to mainnet](#going-to-mainnet).
- **Phantom only,** and the face models load from a public CDN at runtime.

## Repository layout

```
blockvote/
├── web/blockvote/        Next.js app (deployed to blockvote.space)
│   ├── app/              pages and API routes
│   ├── components/
│   ├── lib/              Solana, crypto, face-match, liveness helpers
│   │   └── idl/          copy of the program IDL
│   └── tests/
├── smart-contract/blockvote/   Anchor workspace
│   ├── programs/blockvote/
│   └── tests/            TypeScript scripts for each instruction
├── README.md  README.th.md
├── CONTRIBUTING.md  SECURITY.md  LICENSE
└── .env.example
```

`web/blockvote/` only needs `web/blockvote/lib/idl/blockvote.json` from the contract side. It never imports from `smart-contract/`, so the two can be built and deployed independently.

## Run it locally

You need Node.js 20+ and a Phantom wallet set to devnet. No database is needed.

```bash
git clone https://github.com/p33mTheRealOne/blockvote_up.git
cd blockvote_up/web/blockvote
npm install
cp ../../.env.example .env.local     # then fill in the values
npm run dev
```

Open http://localhost:3000.

### Environment variables

| Name | Where it is used | Notes |
| --- | --- | --- |
| `ACTIVE_ELECTION_ID` | server | Optional. Election the site uses when `.data/active-election.json` does not exist. Required on read-only hosts such as Vercel |
| `DATA_DIR` | server | Optional. Folder for `active-election.json`. Defaults to `.data` |
| `ID_HASH_PEPPER` | server | Long random string. Used for the HMAC of the ID number |
| `ADMIN_PRIVATE_KEY` | server | Secret key of the admin wallet, Base58 or a JSON byte array. Must match `ADMIN_PUBKEY` in the contract |
| `SOLANA_RPC_URL` | server | Defaults to `https://api.devnet.solana.com` |
| `NEXT_PUBLIC_SOLANA_RPC_URL` | server (election-status) | Visible to the browser if you use it, so do not put a private RPC key here |

The browser-side RPC endpoint is currently a constant in `web/blockvote/lib/anchor.ts`.

The admin wallet needs devnet SOL. It pays for creating accounts, for the 0.003 SOL sent to each verified voter, and for the small rent deposit (about 0.0009 SOL) of each ID claim account.

### Running an election, end to end

1. Open `/admin` with the admin wallet in Phantom.
2. **Create Election**: id, name, description, start and end time.
3. **Create Party**: add each party with a name and logo URL.
4. **Encryption key**: generate it, and save `election-<id>.json` somewhere safe and offline.
5. In the active-election box, set the election id the site should use. This writes `.data/active-election.json`. On Vercel it cannot, so set `ACTIVE_ELECTION_ID` and redeploy instead.
6. Voters go to `/` → `/verify` → `/vote` while the window is open.
7. After the end time, in **Reveal Results**, load the key file, check the preview, and submit.
8. Share `/scoreboard`.

### Smart contract

```bash
cd smart-contract/blockvote
yarn install            # or npm install
anchor build
anchor deploy --provider.cluster devnet
```

Anchor expects `~/.config/solana/id.json` to hold the deploying wallet (see `Anchor.toml`). The scripts in `tests/` are command-line tools rather than test suites:

```bash
export ANCHOR_PROVIDER_URL=https://api.devnet.solana.com
export ANCHOR_WALLET=~/.config/solana/id.json

npx ts-node tests/create_election.ts <election_id> "<name>" "<description>" <start_unix> <end_unix>
npx ts-node tests/init_election_crypto.ts <election_id>
npx ts-node tests/create_party.ts <election_id> <logo_url> "<party name>"
npx ts-node tests/register_voter.ts <wallet_address> <election_id>
npx ts-node tests/vote.ts <election_id> <party_id>
npx ts-node tests/decrypt_votes.ts <election_id>
npx ts-node tests/show_all_elections.ts
npx ts-node tests/show_all_parties.ts <election_id>
```

If you change the program, rebuild and copy the new IDL into `web/blockvote/lib/idl/blockvote.json`.

## Deploy blockvote.space from this repository

The site and the contract live in one repo, but only `web/blockvote/` is deployed. On Vercel:

1. Import the GitHub repository.
2. In **Settings → General → Root Directory**, set `web/blockvote`. Framework preset: Next.js.
3. Add the environment variables from the table above, for Production.
4. In **Settings → Git → Ignored Build Step**, set the command to
   ```bash
   git diff --quiet HEAD^ HEAD -- .
   ```
   Vercel runs it inside the root directory, so commits that only touch `smart-contract/` or the docs do not trigger a new deploy.
5. Add `blockvote.space` under **Settings → Domains**.

With Root Directory set to `web/blockvote`, Vercel installs and builds only that folder, and `smart-contract/` is never part of the build. Other hosts work the same way: point the build at `web/blockvote/` (`cd web/blockvote && npm ci && npm run build`).

### Going to mainnet

Do not do this with the current trust model. If you still want to try it on a controlled vote, change at least:

- `PROGRAM_ID` in `web/blockvote/lib/anchor.ts`, `web/blockvote/lib/solana-admin.ts` and `web/blockvote/app/api/election-status/route.ts`
- `RPC_ENDPOINT` in `web/blockvote/lib/anchor.ts`, and the `cluster=devnet` explorer links
- `ADMIN_WALLET` in `web/blockvote/lib/election.ts` and `ADMIN_PUBKEY` in the contract
- `cluster` in `smart-contract/blockvote/Anchor.toml`, then deploy a new program

## Contributing, security, license

- [CONTRIBUTING.md](CONTRIBUTING.md)
- [SECURITY.md](SECURITY.md): please report vulnerabilities privately
- [MIT License](LICENSE)
