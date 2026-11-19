import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { PublicKey } from "@solana/web3.js";

import { Blockvote } from "../target/types/blockvote";

async function main() {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);

  const program = anchor.workspace.blockvote as Program<Blockvote>;

  const args = process.argv.slice(2);

  if (args.length !== 3) {
    console.error("");
    console.error("Usage:");
    console.error("");
    console.error(
      "npx ts-node tests/create_party.ts <election_id> <logo_url> <party_name>"
    );
    console.error("");
    process.exit(1);
  }

  const [
    electionIdString,
    logoUrl,
    partyName,
  ] = args;

  const electionId = Number(electionIdString);

  if (!Number.isSafeInteger(electionId)) {
    throw new Error("election_id must be a valid integer.");
  }

  if (electionId < 0) {
    throw new Error("election_id cannot be negative.");
  }

  if (partyName.length === 0) {
    throw new Error("Party name cannot be empty.");
  }

  if (Buffer.byteLength(partyName, "utf8") > 100) {
    throw new Error("Party name cannot exceed 100 bytes.");
  }

  if (Buffer.byteLength(logoUrl, "utf8") > 500) {
    throw new Error("Logo URL cannot exceed 500 bytes.");
  }

  const admin = provider.wallet.publicKey;

  /*
   * Find the election PDA.
   */
  const electionIdBuffer = new anchor.BN(
    electionId
  ).toArrayLike(Buffer, "le", 8);

  const [electionPda] =
    PublicKey.findProgramAddressSync(
      [
        Buffer.from("election"),
        electionIdBuffer,
      ],
      program.programId
    );

  /*
   * Check that the election exists.
   */
  let election;

  try {
    election = await program.account.election.fetch(
      electionPda
    );
  } catch {
    throw new Error(
      `Election ${electionId} does not exist.`
    );
  }

  /*
   * Find the next party ID.
   */
  const parties = await program.account.party.all([
    {
      memcmp: {
        offset: 8,
        bytes: electionPda.toBase58(),
      },
    },
  ]);

  const partyId = parties.length;

  const partyIdBuffer = new anchor.BN(
    partyId
  ).toArrayLike(Buffer, "le", 8);

  /*
   * Derive Party PDA.
   */
  const [partyPda, partyBump] =
    PublicKey.findProgramAddressSync(
      [
        Buffer.from("party"),
        electionIdBuffer,
        partyIdBuffer,
      ],
      program.programId
    );

  console.log("");
  console.log("========================================");
  console.log("             BlockVote Party");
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
  console.log("Election PDA:");
  console.log(electionPda.toBase58());

  console.log("");
  console.log("Party ID:");
  console.log(partyId);

  console.log("");
  console.log("Party Name:");
  console.log(partyName);

  console.log("");
  console.log("Logo URL:");
  console.log(logoUrl);

  console.log("");
  console.log("Party PDA:");
  console.log(partyPda.toBase58());

  console.log("");
  console.log("Party Bump:");
  console.log(partyBump);

  console.log("");
  console.log("Creating party...");

  const signature = await program.methods
    .createParty(
      new anchor.BN(electionId),
      new anchor.BN(partyId),
      logoUrl,
      partyName
    )
    .accounts({
      admin,
    })
    .rpc();

  console.log("");
  console.log("========================================");
  console.log("      Party Created Successfully");
  console.log("========================================");

  console.log("");
  console.log("Election ID:");
  console.log(electionId);

  console.log("");
  console.log("Party ID:");
  console.log(partyId);

  console.log("");
  console.log("Party PDA:");
  console.log(partyPda.toBase58());

  console.log("");
  console.log("Transaction:");
  console.log(signature);

  console.log("");
  console.log("========================================");
  console.log("");
}

main().catch((error) => {
  console.error("");
  console.error("========================================");
  console.error("        Failed to Create Party");
  console.error("========================================");
  console.error("");

  if (error?.logs) {
    console.error("Program Logs:");
    console.error("");

    for (const log of error.logs) {
      console.error(log);
    }
  } else {
    console.error(error);
  }

  console.error("");
  process.exit(1);
});