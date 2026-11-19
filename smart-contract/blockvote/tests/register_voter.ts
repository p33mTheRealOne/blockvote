import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { Blockvote } from "../target/types/blockvote";

async function main() {
  const args = process.argv.slice(2);

  if (args.length !== 2) {
    console.error(
      "\nUsage: npx ts-node tests/register_voter.ts <wallet_address> <election_id>\n"
    );
    process.exit(1);
  }

  const voterWalletString = args[0];
  const electionId = Number(args[1]);

  if (!Number.isInteger(electionId) || electionId < 0) {
    console.error("\nError: election_id must be a non-negative integer.\n");
    process.exit(1);
  }

  let voterWallet: anchor.web3.PublicKey;

  try {
    voterWallet = new anchor.web3.PublicKey(voterWalletString);
  } catch {
    console.error("\nError: Invalid wallet address.\n");
    process.exit(1);
  }

  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);

  const program = anchor.workspace.blockvote as Program<Blockvote>;

  const admin = provider.wallet.publicKey;

  console.log("\n========================================");
  console.log("          BlockVote Voter");
  console.log("========================================\n");

  console.log("Program:");
  console.log(program.programId.toBase58());

  console.log("\nAdmin:");
  console.log(admin.toBase58());

  console.log("\nVoter Wallet:");
  console.log(voterWallet.toBase58());

  console.log("\nElection ID:");
  console.log(electionId);

  const electionIdBuffer = new anchor.BN(electionId).toArrayLike(
    Buffer,
    "le",
    8
  );

  const [electionPda] =
    anchor.web3.PublicKey.findProgramAddressSync(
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
  } catch {
    console.error(`\nElection ${electionId} does not exist.\n`);
    process.exit(1);
  }

  console.log("\nElection Name:");
  console.log(election.name);

  console.log("\nStart Unix:");
  console.log(election.startUnix.toString());

  console.log("Start Date:");
  console.log(
    new Date(Number(election.startUnix) * 1000).toISOString()
  );

  const currentUnix = Math.floor(Date.now() / 1000);

  console.log("\nCurrent Unix:");
  console.log(currentUnix);

  console.log("Current Date:");
  console.log(new Date(currentUnix * 1000).toISOString());

  if (currentUnix < Number(election.startUnix)) {
    console.error("\n========================================");
    console.error("          Election Not Started");
    console.error("========================================\n");

    console.error(
      `Registration will be available at ${new Date(
        Number(election.startUnix) * 1000
      ).toISOString()}`
    );

    process.exit(1);
  }

  const [voterPda] =
    anchor.web3.PublicKey.findProgramAddressSync(
      [
        Buffer.from("voter"),
        electionIdBuffer,
        voterWallet.toBuffer(),
      ],
      program.programId
    );

  console.log("\nVoter PDA:");
  console.log(voterPda.toBase58());

  console.log("\nRegistering voter...");

  try {
    const signature = await program.methods
      .registerVoter(
        new anchor.BN(electionId),
        voterWallet
      )
      .accounts({
        admin,
      })
      .rpc();

    console.log("\n========================================");
    console.log("     Voter Registered Successfully");
    console.log("========================================\n");

    console.log("Election ID:");
    console.log(electionId);

    console.log("\nElection PDA:");
    console.log(electionPda.toBase58());

    console.log("\nVoter Wallet:");
    console.log(voterWallet.toBase58());

    console.log("\nVoter PDA:");
    console.log(voterPda.toBase58());

    console.log("\nTransaction:");
    console.log(signature);

    console.log("\n========================================\n");
  } catch (error: any) {
    console.error("\n========================================");
    console.error("       Registration Failed");
    console.error("========================================\n");

    console.error(error);

    process.exit(1);
  }
}

main().catch((error) => {
  console.error("\n========================================");
  console.error("             ERROR");
  console.error("========================================\n");

  console.error(error);

  process.exit(1);
});