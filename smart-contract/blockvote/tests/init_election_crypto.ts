import * as anchor from "@coral-xyz/anchor";
import {
  Connection,
  Keypair,
  PublicKey,
  SystemProgram,
  Transaction,
} from "@solana/web3.js";
import nacl from "tweetnacl";
import fs from "fs";
import os from "os";
import path from "path";

const PROGRAM_ID = new PublicKey(
  "28Pb8bp4T6Eb1pRNVYe6BUS3PRHjyr1wsha2PA4sn9Lj"
);

const RPC_URL = "https://api.devnet.solana.com";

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

function usage(): never {
  console.error(`
Usage:
  npx ts-node tests/init_election_crypto.ts <election_id>

Example:
  npx ts-node tests/init_election_crypto.ts 5
`);

  process.exit(1);
}

async function main() {
  console.log("========================================");
  console.log("   BlockVote - INIT ELECTION CRYPTO");
  console.log("========================================");

  const electionIdArg = process.argv[2];

  if (!electionIdArg) {
    usage();
  }

  if (!/^\d+$/.test(electionIdArg)) {
    console.error("ERROR: election_id must be a number.");
    process.exit(1);
  }

  const electionId = Number(electionIdArg);

  if (!Number.isSafeInteger(electionId)) {
    console.error("ERROR: election_id is too large.");
    process.exit(1);
  }

  console.log(`Program: ${PROGRAM_ID.toBase58()}`);
  console.log(`Election ID: ${electionId}`);
  console.log();

  // --------------------------------------------------
  // Connection
  // --------------------------------------------------

  const connection = new Connection(RPC_URL, "confirmed");

  // --------------------------------------------------
  // Admin wallet
  // --------------------------------------------------

  if (!fs.existsSync(ADMIN_KEYPAIR_PATH)) {
    throw new Error(
      `Admin keypair not found:\n${ADMIN_KEYPAIR_PATH}`
    );
  }

  const adminSecretKey = Uint8Array.from(
    JSON.parse(
      fs.readFileSync(ADMIN_KEYPAIR_PATH, "utf8")
    )
  );

  const admin = Keypair.fromSecretKey(adminSecretKey);

  console.log(`Admin: ${admin.publicKey.toBase58()}`);
  console.log();

  // --------------------------------------------------
  // Anchor provider
  // --------------------------------------------------

  const wallet = new anchor.Wallet(admin);

  const provider = new anchor.AnchorProvider(
    connection,
    wallet,
    {
      commitment: "confirmed",
    }
  );

  anchor.setProvider(provider);

  // --------------------------------------------------
  // Program
  // --------------------------------------------------

  const idlPath = path.join(
    process.cwd(),
    "target",
    "idl",
    "blockvote.json"
  );

  if (!fs.existsSync(idlPath)) {
    throw new Error(
      `IDL not found:\n${idlPath}\n\nRun:\nanchor build`
    );
  }

  const idl = JSON.parse(
    fs.readFileSync(idlPath, "utf8")
  );

  const program = new anchor.Program(
    idl,
    provider
  );

  // --------------------------------------------------
  // Derive Election PDA
  // --------------------------------------------------

  const [electionPda, electionBump] =
    PublicKey.findProgramAddressSync(
      [
        Buffer.from("election"),
        new anchor.BN(electionId)
          .toArrayLike(Buffer, "le", 8),
      ],
      PROGRAM_ID
    );

  console.log(
    `Election PDA: ${electionPda.toBase58()}`
  );

  console.log(
    `Election bump: ${electionBump}`
  );

  // --------------------------------------------------
  // Check election exists
  // --------------------------------------------------

  const electionAccount =
    await connection.getAccountInfo(electionPda);

  if (!electionAccount) {
    throw new Error(
      `Election ${electionId} does not exist.`
    );
  }

  console.log("Election account exists.");
  console.log();

  // --------------------------------------------------
  // Derive ElectionCrypto PDA
  // --------------------------------------------------

  const [electionCryptoPda, electionCryptoBump] =
    PublicKey.findProgramAddressSync(
      [
        Buffer.from("election_crypto"),
        new anchor.BN(electionId)
          .toArrayLike(Buffer, "le", 8),
      ],
      PROGRAM_ID
    );

  console.log(
    `Election Crypto PDA: ${electionCryptoPda.toBase58()}`
  );

  console.log(
    `Election Crypto bump: ${electionCryptoBump}`
  );

  // --------------------------------------------------
  // Check whether crypto already exists
  // --------------------------------------------------

  const existingCrypto =
    await connection.getAccountInfo(
      electionCryptoPda
    );

  if (existingCrypto) {
    console.error();
    console.error(
      "ERROR: Election Crypto is already initialized."
    );
    console.error();
    console.error(
      "Election Crypto PDA:"
    );
    console.error(
      electionCryptoPda.toBase58()
    );
    console.error();
    console.error(
      "Create a new election ID for a fresh encryption key."
    );
    console.error(
      "Example: Election 5"
    );
    console.error();

    process.exit(1);
  }

  // --------------------------------------------------
  // IMPORTANT:
  // Generate X25519 keypair for nacl.box
  // --------------------------------------------------

  const encryptionKeypair =
    nacl.box.keyPair();

  const publicKey =
    encryptionKeypair.publicKey;

  const secretKey =
    encryptionKeypair.secretKey;

  console.log(
    "Encryption key generated."
  );

  console.log(
    `Public key length: ${publicKey.length} bytes`
  );

  console.log(
    `Secret key length: ${secretKey.length} bytes`
  );

  if (publicKey.length !== 32) {
    throw new Error(
      `Invalid public key length: ${publicKey.length}`
    );
  }

  if (secretKey.length !== 32) {
    throw new Error(
      `Invalid secret key length: ${secretKey.length}`
    );
  }

  // --------------------------------------------------
  // Save private key OFF-CHAIN
  // --------------------------------------------------

  fs.mkdirSync(KEY_DIR, {
    recursive: true,
    mode: 0o700,
  });

  const keyFilePath = path.join(
    KEY_DIR,
    `election-${electionId}.json`
  );

  const keyFile = {
    electionId,
    publicKey: Buffer.from(
      publicKey
    ).toString("base64"),

    secretKey: Array.from(
      secretKey
    ),
  };

  fs.writeFileSync(
    keyFilePath,
    JSON.stringify(keyFile, null, 2),
    {
      encoding: "utf8",
      mode: 0o600,
    }
  );

  try {
    fs.chmodSync(
      keyFilePath,
      0o600
    );
  } catch {
    // Ignore chmod errors on systems
    // that do not support Unix permissions.
  }

  console.log();
  console.log(
    `Private key saved: ${keyFilePath}`
  );

  console.log(
    "Private key permission: 600"
  );

  console.log();
  console.log(
    `Encryption Public Key (Base64): ${keyFile.publicKey}`
  );

  // --------------------------------------------------
  // Initialize on-chain ElectionCrypto
  // --------------------------------------------------

  console.log();
  console.log(
    "Initializing Election Crypto on-chain..."
  );

  const tx = await program.methods
    .initializeElectionCrypto(
      new anchor.BN(electionId),
      Array.from(publicKey)
    )
    .accounts({
      admin: admin.publicKey,
      election: electionPda,
      electionCrypto: electionCryptoPda,
      systemProgram:
        SystemProgram.programId,
    })
    .rpc();

  console.log();
  console.log("========================================");
  console.log("              SUCCESS");
  console.log("========================================");

  console.log();
  console.log(
    `Election ID: ${electionId}`
  );

  console.log(
    `Election PDA: ${electionPda.toBase58()}`
  );

  console.log(
    `Election Crypto PDA: ${electionCryptoPda.toBase58()}`
  );

  console.log(
    `Encryption Public Key (Base64): ${keyFile.publicKey}`
  );

  console.log(
    `Secret Key Length: ${secretKey.length} bytes`
  );

  console.log(
    `Private Key: ${keyFilePath}`
  );

  console.log(
    `Transaction: ${tx}`
  );

  console.log();
  console.log(
    "IMPORTANT: Keep the private key file OFF-CHAIN."
  );
  console.log(
    "Do NOT upload or commit it to Git."
  );
  console.log();
}

main().catch((err) => {
  console.error();
  console.error("========================================");
  console.error("                ERROR");
  console.error("========================================");
  console.error();

  if (err instanceof Error) {
    console.error(err.message);
  } else {
    console.error(err);
  }

  process.exit(1);
});