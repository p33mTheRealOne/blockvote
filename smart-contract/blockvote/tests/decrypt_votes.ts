import * as anchor from "@coral-xyz/anchor";
import { createHash } from "crypto";
import {
  Connection,
  Keypair,
  PublicKey,
} from "@solana/web3.js";
import nacl from "tweetnacl";
import fs from "fs";
import os from "os";
import path from "path";

const PROGRAM_ID = new PublicKey(
  "28Pb8bp4T6Eb1pRNVYe6BUS3PRHjyr1wsha2PA4sn9Lj"
);

const RPC_URL =
  "https://api.devnet.solana.com";

const ADMIN_KEYPAIR_PATH = path.join(
  os.homedir(),
  ".config",
  "solana",
  "id.json"
);

const KEY_DIR = path.join(
  os.homedir(),
  ".blockvote",
  "keys"
);

function readU32(
  data: Buffer,
  offset: number
): number {
  return data.readUInt32LE(offset);
}

function readU64(
  data: Buffer,
  offset: number
): bigint {
  return data.readBigUInt64LE(offset);
}

function readI64(
  data: Buffer,
  offset: number
): bigint {
  return data.readBigInt64LE(offset);
}

function readString(
  data: Buffer,
  offset: number
): {
  value: string;
  nextOffset: number;
} {
  const length = readU32(data, offset);

  const start = offset + 4;
  const end = start + length;

  if (end > data.length) {
    throw new Error(
      "Invalid string length while parsing account."
    );
  }

  return {
    value: data
      .subarray(start, end)
      .toString("utf8"),

    nextOffset: end,
  };
}

function usage(): never {
  console.error(`
Usage:
  npx ts-node tests/decrypt_votes.ts <election_id>

Example:
  npx ts-node tests/decrypt_votes.ts 5
`);

  process.exit(1);
}

function accountDiscriminator(
  accountName: string
): Buffer {
  return createHash("sha256")
    .update(`account:${accountName}`)
    .digest()
    .subarray(0, 8);
}

// --------------------------------------------------
// Parse Election account
// --------------------------------------------------

function parseElection(
  data: Buffer
) {
  let offset = 8;

  const admin = new PublicKey(
    data.subarray(
      offset,
      offset + 32
    )
  );

  offset += 32;

  const electionId = readU64(
    data,
    offset
  );

  offset += 8;

  const nameResult = readString(
    data,
    offset
  );

  const name = nameResult.value;
  offset = nameResult.nextOffset;

  const descriptionResult = readString(
    data,
    offset
  );

  const description =
    descriptionResult.value;

  offset = descriptionResult.nextOffset;

  const startUnix = readI64(
    data,
    offset
  );

  offset += 8;

  const endUnix = readI64(
    data,
    offset
  );

  offset += 8;

  const bump = data.readUInt8(
    offset
  );

  offset += 1;

  const status = data.readUInt8(
    offset
  );

  return {
    admin,
    electionId,
    name,
    description,
    startUnix,
    endUnix,
    bump,
    status,
  };
}

// --------------------------------------------------
// Parse Party account
// --------------------------------------------------

function parseParty(
  pubkey: PublicKey,
  data: Buffer
) {
  try {
    if (data.length < 8 + 32 + 8 + 4) {
      return null;
    }

    const discriminator =
      accountDiscriminator("Party");

    if (
      !data
        .subarray(0, 8)
        .equals(discriminator)
    ) {
      return null;
    }

    let offset = 8;

    const election = new PublicKey(
      data.subarray(
        offset,
        offset + 32
      )
    );

    offset += 32;

    const partyId = readU64(
      data,
      offset
    );

    offset += 8;

    const nameResult = readString(
      data,
      offset
    );

    const name = nameResult.value;

    offset = nameResult.nextOffset;

    const logoResult = readString(
      data,
      offset
    );

    const logoUrl =
      logoResult.value;

    offset = logoResult.nextOffset;

    if (offset >= data.length) {
      return null;
    }

    const bump = data.readUInt8(
      offset
    );

    return {
      pubkey,
      election,
      partyId,
      name,
      logoUrl,
      bump,
    };
  } catch {
    return null;
  }
}

// --------------------------------------------------
// Parse Vote account
// --------------------------------------------------

function parseVote(
  pubkey: PublicKey,
  data: Buffer
) {
  try {
    const discriminator =
      accountDiscriminator("Vote");

    if (data.length < 8 + 32 + 4) {
      return null;
    }

    // Make sure this is actually a Vote account.
    if (
      !data
        .subarray(0, 8)
        .equals(discriminator)
    ) {
      return null;
    }

    let offset = 8;

    const election = new PublicKey(
      data.subarray(
        offset,
        offset + 32
      )
    );

    offset += 32;

    const encryptedLength =
      readU32(
        data,
        offset
      );

    offset += 4;

    const encryptedStart =
      offset;

    const encryptedEnd =
      encryptedStart +
      encryptedLength;

    if (
      encryptedEnd >
      data.length
    ) {
      return null;
    }

    const encryptedVote =
      Uint8Array.from(
        data.subarray(
          encryptedStart,
          encryptedEnd
        )
      );

    offset = encryptedEnd;

    if (
      offset + 8 + 1 >
      data.length
    ) {
      return null;
    }

    const submittedAt =
      readI64(
        data,
        offset
      );

    offset += 8;

    const bump =
      data.readUInt8(
        offset
      );

    return {
      pubkey,
      election,
      encryptedVote,
      submittedAt,
      bump,
    };
  } catch {
    return null;
  }
}

// --------------------------------------------------
// Parse Voter account
// --------------------------------------------------

function parseVoter(
  pubkey: PublicKey,
  data: Buffer
) {
  try {
    const discriminator =
      accountDiscriminator("Voter");

    if (
      data.length <
      8 + 32 + 32 + 8 + 1 + 1
    ) {
      return null;
    }

    if (
      !data
        .subarray(0, 8)
        .equals(discriminator)
    ) {
      return null;
    }
    if (
      data.length <
      8 + 32 + 32 + 8 + 1 + 1
    ) {
      return null;
    }

    let offset = 8;

    const election =
      new PublicKey(
        data.subarray(
          offset,
          offset + 32
        )
      );

    offset += 32;

    const wallet =
      new PublicKey(
        data.subarray(
          offset,
          offset + 32
        )
      );

    offset += 32;

    const registeredAt =
      readI64(
        data,
        offset
      );

    offset += 8;

    const voted =
      data.readUInt8(
        offset
      ) !== 0;

    offset += 1;

    const bump =
      data.readUInt8(
        offset
      );

    return {
      pubkey,
      election,
      wallet,
      registeredAt,
      voted,
      bump,
    };
  } catch {
    return null;
  }
}

// --------------------------------------------------
// Find voter wallet from Vote PDA
// --------------------------------------------------

async function findVoterWallet(
  connection: Connection,
  electionId: number,
  votePda: PublicKey,
  electionPda: PublicKey
): Promise<PublicKey | null> {
  const voterAccounts =
    await connection.getProgramAccounts(
      PROGRAM_ID,
      {
        filters: [
          {
            memcmp: {
              offset: 8,
              bytes:
                electionPda.toBase58(),
            },
          },
        ],
      }
    );

  for (
    const account of voterAccounts
  ) {
    const voter =
      parseVoter(
        account.pubkey,
        account.account.data
      );

    if (!voter) {
      continue;
    }

    if (
      !voter.election.equals(
        electionPda
      )
    ) {
      continue;
    }

    const [
      expectedVotePda,
    ] =
      PublicKey.findProgramAddressSync(
        [
          Buffer.from("vote"),
          new anchor.BN(
            electionId
          ).toArrayLike(
            Buffer,
            "le",
            8
          ),
          voter.wallet.toBuffer(),
        ],
        PROGRAM_ID
      );

    if (
      expectedVotePda.equals(
        votePda
      )
    ) {
      return voter.wallet;
    }
  }

  return null;
}

// --------------------------------------------------
// Main
// --------------------------------------------------

async function main() {
  console.log(
    "========================================"
  );

  console.log(
    "        BlockVote - DECRYPT VOTES"
  );

  console.log(
    "========================================"
  );

  const electionIdArg =
    process.argv[2];

  if (!electionIdArg) {
    usage();
  }

  if (!/^\d+$/.test(electionIdArg)) {
    throw new Error(
      "election_id must be a number."
    );
  }

  const electionId =
    Number(electionIdArg);

  if (
    !Number.isSafeInteger(
      electionId
    )
  ) {
    throw new Error(
      "election_id is too large."
    );
  }

  console.log(
    `Program: ${PROGRAM_ID.toBase58()}`
  );

  console.log(
    `Election ID: ${electionId}`
  );

  console.log();

  // --------------------------------------------------
  // Connection
  // --------------------------------------------------

  const connection =
    new Connection(
      RPC_URL,
      "confirmed"
    );

  // --------------------------------------------------
  // Election PDA
  // --------------------------------------------------

  const [
    electionPda,
    electionBump,
  ] =
    PublicKey.findProgramAddressSync(
      [
        Buffer.from("election"),
        new anchor.BN(
          electionId
        ).toArrayLike(
          Buffer,
          "le",
          8
        ),
      ],
      PROGRAM_ID
    );

  console.log(
    `Election PDA: ${electionPda.toBase58()}`
  );

  console.log();

  // --------------------------------------------------
  // Get Election
  // --------------------------------------------------

  const electionAccount =
    await connection.getAccountInfo(
      electionPda
    );

  if (!electionAccount) {
    throw new Error(
      `Election ${electionId} not found.`
    );
  }

  const election =
    parseElection(
      electionAccount.data
    );

  console.log(
    "Election:"
  );

  console.log(
    `  Name: ${election.name}`
  );

  console.log(
    `  Description: ${election.description}`
  );

  console.log(
    `  Start Unix: ${election.startUnix}`
  );

  console.log(
    `  End Unix: ${election.endUnix}`
  );

  console.log(
    `  Status: ${election.status}`
  );

  console.log(
    `  Bump: ${election.bump}`
  );

  // --------------------------------------------------
  // Check election ended
  // --------------------------------------------------

  const currentUnix =
    Math.floor(
      Date.now() / 1000
    );

  console.log();

  console.log(
    `Current Unix: ${currentUnix}`
  );

  console.log();

  if (
    BigInt(currentUnix) <
    election.endUnix
  ) {
    console.log(
      "Election has NOT ended."
    );

    console.log();
    console.log(
      "========================================"
    );

    console.log(
      "       DECRYPTION NOT ALLOWED"
    );

    console.log(
      "========================================"
    );

    console.log();
    console.log(
      `Election ends at Unix ${election.endUnix}`
    );

    process.exit(1);
  }

  console.log(
    "Election has ended."
  );

  // --------------------------------------------------
  // Load encryption key
  // --------------------------------------------------

  const keyFilePath =
    path.join(
      KEY_DIR,
      `election-${electionId}.json`
    );

  console.log();

  console.log(
    `Private key: ${keyFilePath}`
  );

  if (
    !fs.existsSync(
      keyFilePath
    )
  ) {
    throw new Error(
      `Private key file not found:\n${keyFilePath}`
    );
  }

  const keyFile =
    JSON.parse(
      fs.readFileSync(
        keyFilePath,
        "utf8"
      )
    );

  if (
    keyFile.electionId !==
    electionId
  ) {
    throw new Error(
      "Private key file belongs to a different election."
    );
  }

  if (
    !Array.isArray(
      keyFile.secretKey
    )
  ) {
    throw new Error(
      "Invalid secretKey format."
    );
  }

  console.log(
    `Secret key length: ${keyFile.secretKey.length} bytes`
  );

  // --------------------------------------------------
  // nacl.box requires 32-byte X25519 secret key
  // --------------------------------------------------

  if (
    keyFile.secretKey.length !==
    nacl.box.secretKeyLength
  ) {
    throw new Error(
      `Invalid encryption secret key size: ${keyFile.secretKey.length} bytes. ` +
      `Expected ${nacl.box.secretKeyLength} bytes.`
    );
  }

  const secretKey =
    Uint8Array.from(
      keyFile.secretKey
    );

  const encryptionKeypair =
    nacl.box.keyPair.fromSecretKey(
      secretKey
    );

  // --------------------------------------------------
  // Verify public key
  // --------------------------------------------------

  if (
    typeof keyFile.publicKey ===
    "string"
  ) {
    try {
      const savedPublicKey =
        Uint8Array.from(
          Buffer.from(
            keyFile.publicKey,
            "base64"
          )
        );

      if (
        savedPublicKey.length === 32
      ) {
        const same =
          Buffer.from(
            savedPublicKey
          ).equals(
            Buffer.from(
              encryptionKeypair.publicKey
            )
          );

        if (!same) {
          throw new Error(
            "Saved public key does not match private key."
          );
        }
      }
    } catch (err) {
      if (
        err instanceof Error &&
        err.message.includes(
          "Saved public key"
        )
      ) {
        throw err;
      }
    }
  }

  console.log(
    "Private key format: valid"
  );

  console.log(
    "Encryption key type: X25519 / nacl.box"
  );

  // --------------------------------------------------
  // ElectionCrypto PDA
  // --------------------------------------------------

  const [
    electionCryptoPda,
  ] =
    PublicKey.findProgramAddressSync(
      [
        Buffer.from(
          "election_crypto"
        ),
        new anchor.BN(
          electionId
        ).toArrayLike(
          Buffer,
          "le",
          8
        ),
      ],
      PROGRAM_ID
    );

  console.log();

  console.log(
    `Election Crypto PDA: ${electionCryptoPda.toBase58()}`
  );

  const cryptoAccount =
    await connection.getAccountInfo(
      electionCryptoPda
    );

  if (!cryptoAccount) {
    throw new Error(
      "Election Crypto account not found."
    );
  }

  // Anchor account layout:
  //
  // discriminator = 8
  // election      = 32
  // public_key    = 32
  // bump          = 1
  //
  // public key starts at offset 40

  if (
    cryptoAccount.data.length <
    8 + 32 + 32 + 1
  ) {
    throw new Error(
      "Election Crypto account has invalid size."
    );
  }

  const onChainPublicKey =
    Uint8Array.from(
      cryptoAccount.data.subarray(
        40,
        72
      )
    );

  const publicKeysMatch =
    Buffer.from(
      onChainPublicKey
    ).equals(
      Buffer.from(
        encryptionKeypair.publicKey
      )
    );

  console.log();

  console.log(
    `On-chain public key length: ${onChainPublicKey.length} bytes`
  );

  console.log(
    `Local public key length: ${encryptionKeypair.publicKey.length} bytes`
  );

  console.log(
    `Public key matches: ${publicKeysMatch}`
  );

  if (!publicKeysMatch) {
    throw new Error(
      "Encryption public key mismatch. " +
      "The private key does not belong to this ElectionCrypto."
    );
  }

  // --------------------------------------------------
  // Load parties
  // --------------------------------------------------

  console.log();
  console.log(
    "Loading parties..."
  );

  const partyAccounts =
    await connection.getProgramAccounts(
      PROGRAM_ID,
      {
        filters: [
          {
            memcmp: {
              offset: 8,
              bytes:
                electionPda.toBase58(),
            },
          },
        ],
      }
    );

  const parties: ReturnType<
    typeof parseParty
  >[] = [];

  for (
    const account of partyAccounts
  ) {
    const party =
      parseParty(
        account.pubkey,
        account.account.data
      );

    if (!party) {
      continue;
    }

    if (
      !party.election.equals(
        electionPda
      )
    ) {
      continue;
    }

    parties.push(party);
  }

  parties.sort(
    (a, b) =>
      Number(
        a!.partyId -
        b!.partyId
      )
  );

  console.log(
    `Parties found: ${parties.length}`
  );

  for (
    const party of parties
  ) {
    console.log(
      `  Party ${party!.partyId}: ${party!.name}`
    );
  }

  // --------------------------------------------------
  // Load vote accounts
  // --------------------------------------------------

  console.log();
  console.log(
    "Loading encrypted votes..."
  );

  const allAccounts =
    await connection.getProgramAccounts(
      PROGRAM_ID,
      {
        filters: [
          {
            memcmp: {
              offset: 8,
              bytes:
                electionPda.toBase58(),
            },
          },
        ],
      }
    );

  const votes: NonNullable<
    ReturnType<typeof parseVote>
  >[] = [];

  for (
    const account of allAccounts
  ) {
    const vote =
      parseVote(
        account.pubkey,
        account.account.data
      );

    if (!vote) {
      continue;
    }

    if (
      !vote.election.equals(
        electionPda
      )
    ) {
      continue;
    }

    votes.push(vote);
  }

  console.log(
    `Encrypted votes found: ${votes.length}`
  );

  // --------------------------------------------------
  // Vote counters
  // --------------------------------------------------

  const voteCounts =
    new Map<string, number>();

  for (
    const party of parties
  ) {
    voteCounts.set(
      party!.partyId.toString(),
      0
    );
  }

  // --------------------------------------------------
  // Decrypt each vote
  // --------------------------------------------------

  console.log();
  console.log(
    "Decrypting votes..."
  );

  let successfulDecryptions = 0;
  let failedDecryptions = 0;

  for (
    let i = 0;
    i < votes.length;
    i++
  ) {
    const vote =
      votes[i];

    console.log();
    console.log(
      `Vote #${i + 1}`
    );

    console.log(
      `  Vote PDA: ${vote.pubkey.toBase58()}`
    );

    console.log(
      `  Submitted At: ${vote.submittedAt}`
    );

    console.log(
      `  Encrypted length: ${vote.encryptedVote.length} bytes`
    );

    // --------------------------------------------------
    // Expected encrypted format:
    //
    // ephemeral public key = 32 bytes
    // nonce                = 24 bytes
    // ciphertext           = 24 bytes
    //
    // plaintext:
    // party_id             = 8 bytes
    // MAC                  = 16 bytes
    //
    // Total = 80 bytes
    // --------------------------------------------------

    if (
      vote.encryptedVote.length !==
      80
    ) {
      console.log(
        "  ERROR: Invalid encrypted vote length."
      );

      failedDecryptions++;
      continue;
    }

    const encrypted =
      vote.encryptedVote;

    const ephemeralPublicKey =
      encrypted.slice(
        0,
        32
      );

    const nonce =
      encrypted.slice(
        32,
        56
      );

    const ciphertext =
      encrypted.slice(
        56,
        80
      );

    console.log(
      "  Ephemeral public key: OK"
    );

    console.log(
      "  Nonce: OK"
    );

    console.log(
      "  Ciphertext: OK"
    );

    // --------------------------------------------------
    // Decrypt
    // --------------------------------------------------

    const plaintext =
      nacl.box.open(
        ciphertext,
        nonce,
        ephemeralPublicKey,
        encryptionKeypair.secretKey
      );

    if (!plaintext) {
      console.log(
        "  DECRYPT FAILED"
      );

      failedDecryptions++;
      continue;
    }

    console.log(
      `  Plaintext length: ${plaintext.length} bytes`
    );

    // party_id = u64 little endian
    if (
      plaintext.length !== 8
    ) {
      console.log(
        "  ERROR: Invalid plaintext length."
      );

      failedDecryptions++;
      continue;
    }

    const partyId =
      Buffer.from(
        plaintext
      ).readBigUInt64LE(0);

    console.log(
      `  Decrypted Party ID: ${partyId}`
    );

    // --------------------------------------------------
    // Verify party exists
    // --------------------------------------------------

    const party =
      parties.find(
        (p) =>
          p!.partyId ===
          partyId
      );

    if (!party) {
      console.log(
        "  ERROR: Party ID does not exist."
      );

      failedDecryptions++;
      continue;
    }

    // --------------------------------------------------
    // Count vote
    // --------------------------------------------------

    const partyKey =
      partyId.toString();

    voteCounts.set(
      partyKey,
      (voteCounts.get(
        partyKey
      ) ?? 0) + 1
    );

    successfulDecryptions++;

    // --------------------------------------------------
    // Recover voter wallet
    // --------------------------------------------------

    const voterWallet =
      await findVoterWallet(
        connection,
        electionId,
        vote.pubkey,
        electionPda
      );

    if (voterWallet) {
      console.log(
        `  Voter wallet: ${voterWallet.toBase58()}`
      );

      console.log(
        "  NOTE: This demonstrates that the current design is encrypted but NOT anonymous."
      );
    } else {
      console.log(
        "  Voter wallet: not found"
      );
    }

    console.log(
      "  DECRYPT SUCCESS"
    );
  }

  // --------------------------------------------------
  // Results
  // --------------------------------------------------

  console.log();
  console.log(
    "========================================"
  );

  console.log(
    "              RESULTS"
  );

  console.log(
    "========================================"
  );

  console.log();

  console.log(
    `Election: ${election.name}`
  );

  console.log(
    `Election ID: ${electionId}`
  );

  console.log();

  for (
    const party of parties
  ) {
    const partyId =
      party!.partyId.toString();

    const count =
      voteCounts.get(
        partyId
      ) ?? 0;

    console.log(
      `Party ${partyId}: ${party!.name}`
    );

    console.log(
      `  Votes: ${count}`
    );

    console.log();
  }

  // --------------------------------------------------
  // Summary
  // --------------------------------------------------

  console.log(
    "========================================"
  );

  console.log(
    "              SUMMARY"
  );

  console.log(
    "========================================"
  );

  console.log();

  console.log(
    `Encrypted votes: ${votes.length}`
  );

  console.log(
    `Successful decryptions: ${successfulDecryptions}`
  );

  console.log(
    `Failed decryptions: ${failedDecryptions}`
  );

  console.log();

  if (
    failedDecryptions === 0
  ) {
    console.log(
      "ALL VOTES DECRYPTED SUCCESSFULLY."
    );
  } else {
    console.log(
      "WARNING: Some votes could not be decrypted."
    );
  }

  console.log();

  console.log(
    "========================================"
  );

  console.log(
    "              COMPLETE"
  );

  console.log(
    "========================================"
  );
}

main().catch((err) => {
  console.error();
  console.error(
    "========================================"
  );

  console.error(
    "                ERROR"
  );

  console.error(
    "========================================"
  );

  console.error();

  if (err instanceof Error) {
    console.error(
      err.stack ?? err.message
    );
  } else {
    console.error(err);
  }

  process.exit(1);
});