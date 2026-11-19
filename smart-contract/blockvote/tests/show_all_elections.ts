import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { Blockvote } from "../target/types/blockvote";

async function main() {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);

  const program = anchor.workspace.blockvote as Program<Blockvote>;

  console.log("\n========================================");
  console.log("        BlockVote - All Elections");
  console.log("========================================\n");

  console.log("Program:");
  console.log(program.programId.toBase58());

  console.log("\nNetwork:");
  console.log(provider.connection.rpcEndpoint);

  console.log("\nLoading elections...\n");

  const elections = await program.account.election.all();

  if (elections.length === 0) {
    console.log("No elections found.");
    console.log("\n========================================\n");
    return;
  }

  console.log(`Found ${elections.length} election(s).\n`);

  for (let i = 0; i < elections.length; i++) {
    const item = elections[i];
    const election = item.account;

    console.log("----------------------------------------");
    console.log(`Election #${i + 1}`);
    console.log("----------------------------------------");

    console.log("PDA:");
    console.log(item.publicKey.toBase58());

    console.log("\nElection ID:");
    console.log(election.electionId.toString());

    console.log("\nName:");
    console.log(election.name);

    console.log("\nDescription:");
    console.log(election.description);

    console.log("\nStart Unix:");
    console.log(election.startUnix.toString());

    console.log("Start Date:");
    console.log(
      new Date(Number(election.startUnix) * 1000).toISOString()
    );

    console.log("\nEnd Unix:");
    console.log(election.endUnix.toString());

    console.log("End Date:");
    console.log(
      new Date(Number(election.endUnix) * 1000).toISOString()
    );

    console.log("\nAdmin:");
    console.log(election.admin.toBase58());

    console.log("\nStatus:");
    switch (election.status) {
      case 0:
        console.log("Created");
        break;
      case 1:
        console.log("Active");
        break;
      case 2:
        console.log("Ended");
        break;
      default:
        console.log(`Unknown (${election.status})`);
    }

    console.log("\nBump:");
    console.log(election.bump);

    console.log();
  }

  console.log("========================================");
  console.log(`Total Elections: ${elections.length}`);
  console.log("========================================\n");
}

main().catch((error) => {
  console.error("\n========================================");
  console.error("          ERROR");
  console.error("========================================\n");

  console.error(error);

  process.exit(1);
});