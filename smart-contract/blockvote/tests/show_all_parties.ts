import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { Blockvote } from "../target/types/blockvote";

async function main() {
  const args = process.argv.slice(2);

  if (args.length !== 1) {
    console.error(
      "\nUsage: npx ts-node tests/show_all_parties.ts <election_id>\n"
    );
    process.exit(1);
  }

  const electionId = Number(args[0]);

  if (!Number.isInteger(electionId) || electionId < 0) {
    console.error("\nError: election_id must be a non-negative integer.\n");
    process.exit(1);
  }

  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);

  const program = anchor.workspace.blockvote as Program<Blockvote>;

  console.log("\n========================================");
  console.log("       BlockVote - Election Parties");
  console.log("========================================\n");

  console.log("Program:");
  console.log(program.programId.toBase58());

  console.log("\nNetwork:");
  console.log(provider.connection.rpcEndpoint);

  console.log("\nElection ID:");
  console.log(electionId);

  const electionIdBuffer = new anchor.BN(electionId).toArrayLike(
    Buffer,
    "le",
    8
  );

  const [electionPda] = anchor.web3.PublicKey.findProgramAddressSync(
    [
      Buffer.from("election"),
      electionIdBuffer,
    ],
    program.programId
  );

  console.log("\nElection PDA:");
  console.log(electionPda.toBase58());

  let election;

  try {
    election = await program.account.election.fetch(electionPda);
  } catch (error) {
    console.error(`\nElection ${electionId} does not exist.\n`);
    process.exit(1);
  }

  console.log("\nElection Name:");
  console.log(election.name);

  console.log("\nLoading parties...\n");

  const parties = await program.account.party.all([
    {
      memcmp: {
        offset: 8,
        bytes: electionPda.toBase58(),
      },
    },
  ]);

  if (parties.length === 0) {
    console.log("No parties found in this election.");
    console.log("\n========================================\n");
    return;
  }

  console.log(`Found ${parties.length} party(s).\n`);

  for (let i = 0; i < parties.length; i++) {
    const item = parties[i];
    const party = item.account;

    console.log("----------------------------------------");
    console.log(`Party #${i + 1}`);
    console.log("----------------------------------------");

    console.log("PDA:");
    console.log(item.publicKey.toBase58());

    console.log("\nParty ID:");
    console.log(party.partyId.toString());

    console.log("\nParty Name:");
    console.log(party.name);

    console.log("\nLogo URL:");
    console.log(party.logoUrl);

    console.log("\nElection PDA:");
    console.log(party.election.toBase58());

    console.log("\nBump:");
    console.log(party.bump);

    console.log();
  }

  console.log("========================================");
  console.log(`Total Parties: ${parties.length}`);
  console.log("========================================\n");
}

main().catch((error) => {
  console.error("\n========================================");
  console.error("          ERROR");
  console.error("========================================\n");

  console.error(error);

  process.exit(1);
});