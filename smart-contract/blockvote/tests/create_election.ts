import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { PublicKey } from "@solana/web3.js";

import { Blockvote } from "../target/types/blockvote";

async function main() {
  // ============================================================
  // PROVIDER
  // ============================================================

  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);

  // ============================================================
  // PROGRAM
  // ============================================================

  const program = anchor.workspace.blockvote as Program<Blockvote>;

  // ============================================================
  // READ COMMAND LINE ARGUMENTS
  // ============================================================

  const args = process.argv.slice(2);

  /*
   * Usage:
   *
   * npx ts-node tests/create_election.ts \
   *   <election_id> \
   *   <election_name> \
   *   <election_description> \
   *   <start_unix> \
   *   <end_unix>
   */

  if (args.length !== 5) {
    console.error("");
    console.error("Usage:");
    console.error("");
    console.error(
      "npx ts-node tests/create_election.ts <election_id> <election_name> <election_description> <start_unix> <end_unix>"
    );
    console.error("");

    process.exit(1);
  }

  const [
    electionIdString,
    electionName,
    electionDescription,
    startUnixString,
    endUnixString,
  ] = args;

  // ============================================================
  // PARSE VALUES
  // ============================================================

  const electionId = Number(electionIdString);
  const startUnix = Number(startUnixString);
  const endUnix = Number(endUnixString);

  // ============================================================
  // VALIDATE ELECTION ID
  // ============================================================

  if (!Number.isSafeInteger(electionId)) {
    throw new Error("election_id must be a valid integer.");
  }

  if (electionId < 0) {
    throw new Error("election_id cannot be negative.");
  }

  // ============================================================
  // VALIDATE ELECTION NAME
  // ============================================================

  if (electionName.length === 0) {
    throw new Error("Election name cannot be empty.");
  }

  if (Buffer.byteLength(electionName, "utf8") > 100) {
    throw new Error(
      "Election name cannot exceed 100 bytes."
    );
  }

  // ============================================================
  // VALIDATE DESCRIPTION
  // ============================================================

  if (Buffer.byteLength(electionDescription, "utf8") > 1000) {
    throw new Error(
      "Election description cannot exceed 1000 bytes."
    );
  }

  // ============================================================
  // VALIDATE START TIME
  // ============================================================

  if (!Number.isSafeInteger(startUnix)) {
    throw new Error("start_unix must be a valid integer.");
  }

  // ============================================================
  // VALIDATE END TIME
  // ============================================================

  if (!Number.isSafeInteger(endUnix)) {
    throw new Error("end_unix must be a valid integer.");
  }

  // ============================================================
  // VALIDATE TIME RANGE
  // ============================================================

  if (startUnix >= endUnix) {
    throw new Error(
      "start_unix must be smaller than end_unix."
    );
  }

  // ============================================================
  // ADMIN WALLET
  // ============================================================

  const admin = provider.wallet.publicKey;

  // ============================================================
  // DERIVE ELECTION PDA
  // ============================================================

  /*
   * PDA:
   *
   * ["election", election_id]
   *
   * Rust:
   *
   * seeds = [
   *     b"election",
   *     election_id.to_le_bytes().as_ref()
   * ]
   */

  const electionIdBuffer = new anchor.BN(
    electionId
  ).toArrayLike(Buffer, "le", 8);

  const [electionPda, electionBump] =
    PublicKey.findProgramAddressSync(
      [
        Buffer.from("election"),
        electionIdBuffer,
      ],
      program.programId
    );

  // ============================================================
  // DISPLAY INFORMATION
  // ============================================================

  console.log("");
  console.log("========================================");
  console.log("          BlockVote Election");
  console.log("========================================");

  console.log("");
  console.log("Program:");
  console.log(program.programId.toBase58());

  console.log("");
  console.log("Admin:");
  console.log(admin.toBase58());

  console.log("");
  console.log("Election ID:");
  console.log(electionId);

  console.log("");
  console.log("Election Name:");
  console.log(electionName);

  console.log("");
  console.log("Description:");
  console.log(electionDescription);

  console.log("");
  console.log("Start Unix:");
  console.log(startUnix);

  console.log("");
  console.log("Start Date:");
  console.log(new Date(startUnix * 1000).toISOString());

  console.log("");
  console.log("End Unix:");
  console.log(endUnix);

  console.log("");
  console.log("End Date:");
  console.log(new Date(endUnix * 1000).toISOString());

  console.log("");
  console.log("Election PDA:");
  console.log(electionPda.toBase58());

  console.log("");
  console.log("Election Bump:");
  console.log(electionBump);

  // ============================================================
  // CREATE ELECTION
  // ============================================================

  console.log("");
  console.log("Creating election...");

  const signature = await program.methods
    .createElection(
      new anchor.BN(electionId),
      electionName,
      electionDescription,
      new anchor.BN(startUnix),
      new anchor.BN(endUnix)
    )
    .accounts({
      admin,
    })
    .rpc();

  // ============================================================
  // SUCCESS
  // ============================================================

  console.log("");
  console.log("========================================");
  console.log("     Election Created Successfully");
  console.log("========================================");

  console.log("");
  console.log("Election ID:");
  console.log(electionId);

  console.log("");
  console.log("Election PDA:");
  console.log(electionPda.toBase58());

  console.log("");
  console.log("Transaction:");
  console.log(signature);

  console.log("");
  console.log("========================================");
  console.log("");
}

// ============================================================
// ERROR HANDLING
// ============================================================

main().catch((error) => {
  console.error("");
  console.error("========================================");
  console.error("       Failed to Create Election");
  console.error("========================================");
  console.error("");

  console.error("Error object:");
  console.error(error);

  console.error("");
  console.error("Error message:");
  console.error(error?.message);

  console.error("");
  console.error("Program Logs:");
  console.error(error?.logs);

  console.error("");
  console.error("Error details:");
  console.error(error?.error);

  console.error("");

  process.exit(1);
});