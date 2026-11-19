import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import {
    PublicKey,
} from "@solana/web3.js";
import nacl from "tweetnacl";
import fs from "fs";
import path from "path";

async function main() {
    console.log("========================================");
    console.log("           BlockVote - CAST VOTE");
    console.log("========================================");

    /*
     * Usage:
     *
     *   npx ts-node tests/vote.ts <election_id> <party_id>
     *
     * Example:
     *
     *   npx ts-node tests/vote.ts 2 0
     */

    const electionId = Number(process.argv[2]);
    const partyId = Number(process.argv[3]);

    if (
        !Number.isSafeInteger(electionId) ||
        electionId < 0 ||
        !Number.isSafeInteger(partyId) ||
        partyId < 0
    ) {
        console.error("");
        console.error(
            "Usage: npx ts-node tests/vote.ts <election_id> <party_id>"
        );
        process.exit(1);
    }

    const provider = anchor.AnchorProvider.env();
    anchor.setProvider(provider);

    const program = anchor.workspace.Blockvote as Program;

    const wallet = provider.wallet.publicKey;

    console.log("");
    console.log("Program:", program.programId.toBase58());
    console.log("Wallet:", wallet.toBase58());
    console.log("Election ID:", electionId);
    console.log("Party ID:", partyId);

    /*
     * ------------------------------------------------------------
     * DERIVE ELECTION PDA
     * ------------------------------------------------------------
     */

    const electionIdBuffer =
        new anchor.BN(electionId).toArrayLike(Buffer, "le", 8);

    const [electionPda] =
        PublicKey.findProgramAddressSync(
            [
                Buffer.from("election"),
                electionIdBuffer,
            ],
            program.programId
        );

    console.log("");
    console.log("Election PDA:", electionPda.toBase58());

    /*
     * ------------------------------------------------------------
     * CHECK ELECTION ACCOUNT
     * ------------------------------------------------------------
     */

    const electionAccount =
        await provider.connection.getAccountInfo(electionPda);

    if (!electionAccount) {
        console.error("");
        console.error("ERROR: Election not found.");
        console.error(
            "Election PDA:",
            electionPda.toBase58()
        );
        process.exit(1);
    }

    /*
     * ------------------------------------------------------------
     * DERIVE VOTER PDA
     * ------------------------------------------------------------
     */

    const [voterPda] =
        PublicKey.findProgramAddressSync(
            [
                Buffer.from("voter"),
                electionIdBuffer,
                wallet.toBuffer(),
            ],
            program.programId
        );

    console.log("");
    console.log("Voter PDA:", voterPda.toBase58());

    /*
     * ------------------------------------------------------------
     * CHECK VOTER ACCOUNT
     * ------------------------------------------------------------
     */

    const voterAccount =
        await provider.connection.getAccountInfo(voterPda);

    if (!voterAccount) {
        console.error("");
        console.error("ERROR: This wallet is not registered.");
        console.error(
            "Voter PDA:",
            voterPda.toBase58()
        );
        process.exit(1);
    }

    /*
     * ------------------------------------------------------------
     * DERIVE PARTY PDA
     *
     * IMPORTANT:
     *
     * party_id is used ONLY locally to verify that the selected
     * party exists.
     *
     * It is NOT sent to the vote instruction.
     * ------------------------------------------------------------
     */

    const partyIdBuffer =
        new anchor.BN(partyId).toArrayLike(Buffer, "le", 8);

    const [partyPda] =
        PublicKey.findProgramAddressSync(
            [
                Buffer.from("party"),
                electionIdBuffer,
                partyIdBuffer,
            ],
            program.programId
        );

    console.log("");
    console.log("Party PDA:", partyPda.toBase58());

    /*
     * ------------------------------------------------------------
     * CHECK PARTY ACCOUNT
     * ------------------------------------------------------------
     */

    const partyAccount =
        await provider.connection.getAccountInfo(partyPda);

    if (!partyAccount) {
        console.error("");
        console.error("ERROR: Party not found.");
        console.error(
            "Party PDA:",
            partyPda.toBase58()
        );
        process.exit(1);
    }

    console.log("Party exists.");

    /*
     * ------------------------------------------------------------
     * CHECK ELECTION TIME
     * ------------------------------------------------------------
     *
     * We decode the Election account directly instead of relying
     * on program.account.election because Anchor's generated
     * TypeScript types may not expose account namespaces cleanly.
     *
     * Election account layout:
     *
     * discriminator       8 bytes
     * admin               32 bytes
     * election_id         8 bytes
     * name                4 + variable
     * description         4 + variable
     * start_unix          8 bytes
     * end_unix            8 bytes
     * bump                1 byte
     * status              1 byte
     *
     * We therefore parse the strings to find start/end.
     * ------------------------------------------------------------
     */

    const electionData = electionAccount.data;

    let offset = 8; // Anchor discriminator

    // admin
    offset += 32;

    // election_id
    offset += 8;

    // name string length
    const nameLength = electionData.readUInt32LE(offset);
    offset += 4;

    // name
    offset += nameLength;

    // description string length
    const descriptionLength =
        electionData.readUInt32LE(offset);

    offset += 4;

    // description
    offset += descriptionLength;

    // start_unix
    const startUnix =
        Number(electionData.readBigInt64LE(offset));

    offset += 8;

    // end_unix
    const endUnix =
        Number(electionData.readBigInt64LE(offset));

    offset += 8;

    // bump
    const electionBump =
        electionData.readUInt8(offset);

    offset += 1;

    // status
    const electionStatus =
        electionData.readUInt8(offset);

    console.log("");
    console.log("Election start:", startUnix);
    console.log("Election end:", endUnix);
    console.log("Election status:", electionStatus);
    console.log("Election bump:", electionBump);

    const nowUnix =
        Math.floor(Date.now() / 1000);

    console.log("");
    console.log("Current time:", nowUnix);

    if (nowUnix < startUnix) {
        console.error("");
        console.error(
            "ERROR: The election has not started yet."
        );
        process.exit(1);
    }

    if (nowUnix >= endUnix) {
        console.error("");
        console.error(
            "ERROR: The election has already ended."
        );
        process.exit(1);
    }

    /*
     * ------------------------------------------------------------
     * CHECK VOTER ACCOUNT DATA
     * ------------------------------------------------------------
     *
     * Voter layout:
     *
     * discriminator  8
     * election        32
     * wallet          32
     * registered_at   8
     * voted           1
     * bump            1
     * ------------------------------------------------------------
     */

    const voterData = voterAccount.data;

    let voterOffset = 8;

    const voterElection =
        new PublicKey(
            voterData.subarray(
                voterOffset,
                voterOffset + 32
            )
        );

    voterOffset += 32;

    const voterWallet =
        new PublicKey(
            voterData.subarray(
                voterOffset,
                voterOffset + 32
            )
        );

    voterOffset += 32;

    const registeredAt =
        Number(
            voterData.readBigInt64LE(voterOffset)
        );

    voterOffset += 8;

    const voted =
        voterData.readUInt8(voterOffset) !== 0;

    voterOffset += 1;

    const voterBump =
        voterData.readUInt8(voterOffset);

    console.log("");
    console.log("Voter election:", voterElection.toBase58());
    console.log("Voter wallet:", voterWallet.toBase58());
    console.log("Registered at:", registeredAt);
    console.log("Already voted:", voted);
    console.log("Voter bump:", voterBump);

    if (!voterWallet.equals(wallet)) {
        console.error("");
        console.error(
            "ERROR: Voter account does not belong to this wallet."
        );
        process.exit(1);
    }

    if (!voterElection.equals(electionPda)) {
        console.error("");
        console.error(
            "ERROR: Voter is registered for another election."
        );
        process.exit(1);
    }

    if (voted) {
        console.error("");
        console.error(
            "ERROR: This wallet has already voted."
        );
        process.exit(1);
    }

    /*
     * ------------------------------------------------------------
     * READ ELECTION CRYPTO PUBLIC KEY
     * ------------------------------------------------------------
     */

    const [electionCryptoPda] =
        PublicKey.findProgramAddressSync(
            [
                Buffer.from("election_crypto"),
                electionIdBuffer,
            ],
            program.programId
        );

    console.log("");
    console.log(
        "ElectionCrypto PDA:",
        electionCryptoPda.toBase58()
    );

    const cryptoAccount =
        await provider.connection.getAccountInfo(
            electionCryptoPda
        );

    if (!cryptoAccount) {
        console.error("");
        console.error(
            "ERROR: Election encryption key has not been initialized."
        );
        console.error("");
        console.error(
            "Run:"
        );
        console.error(
            `npx ts-node tests/init_election_crypto.ts ${electionId}`
        );
        process.exit(1);
    }

    /*
     * ElectionCrypto layout:
     *
     * discriminator  8
     * election       32
     * public_key     32
     * bump           1
     *
     * Therefore public_key starts at byte 40.
     */

    const cryptoData = cryptoAccount.data;

    const cryptoElection =
        new PublicKey(
            cryptoData.subarray(
                8,
                8 + 32
            )
        );

    if (!cryptoElection.equals(electionPda)) {
        console.error("");
        console.error(
            "ERROR: ElectionCrypto belongs to another election."
        );
        process.exit(1);
    }

    const encryptionPublicKeyBytes =
        cryptoData.subarray(
            8 + 32,
            8 + 32 + 32
        );

    if (encryptionPublicKeyBytes.length !== 32) {
        console.error("");
        console.error(
            "ERROR: Invalid election encryption public key."
        );
        process.exit(1);
    }

    const encryptionPublicKey =
        new Uint8Array(encryptionPublicKeyBytes);

    console.log("");
    console.log(
        "Encryption Public Key:",
        Buffer.from(
            encryptionPublicKey
        ).toString("base64")
    );

    console.log(
        "Encryption Public Key (Base58):",
        new PublicKey(
            encryptionPublicKey
        ).toBase58()
    );

    /*
     * ------------------------------------------------------------
     * CREATE BALLOT
     * ------------------------------------------------------------
     *
     * The selected party ID is converted into 8 bytes.
     *
     * This data will NEVER be passed directly to the Solana
     * vote instruction.
     *
     * It will be encrypted first.
     * ------------------------------------------------------------
     */

    const ballot = Buffer.alloc(8);

    ballot.writeBigUInt64LE(
        BigInt(partyId),
        0
    );

    console.log("");
    console.log(
        "Plaintext ballot length:",
        ballot.length
    );

    /*
     * ------------------------------------------------------------
     * ENCRYPT BALLOT
     * ------------------------------------------------------------
     *
     * TweetNaCl box:
     *
     * ephemeral secret key
     * ephemeral public key
     * election public key
     * nonce
     * plaintext ballot
     *
     * Result:
     *
     * [ephemeralPublicKey 32]
     * [nonce              24]
     * [ciphertext          8 + 16]
     *
     * Total:
     *
     * 32 + 24 + 24 = 80 bytes
     * ------------------------------------------------------------
     */

    const ephemeralKeypair =
        nacl.box.keyPair();

    const nonce =
        nacl.randomBytes(
            nacl.box.nonceLength
        );

    const ciphertext =
        nacl.box(
            new Uint8Array(ballot),
            nonce,
            encryptionPublicKey,
            ephemeralKeypair.secretKey
        );

    if (!ciphertext) {
        console.error("");
        console.error(
            "ERROR: Failed to encrypt ballot."
        );
        process.exit(1);
    }

    const encryptedVote =
        Buffer.concat([
            Buffer.from(
                ephemeralKeypair.publicKey
            ),
            Buffer.from(nonce),
            Buffer.from(ciphertext),
        ]);

    console.log("");
    console.log(
        "Encrypted vote length:",
        encryptedVote.length
    );

    console.log(
        "Encrypted vote:",
        encryptedVote.toString("base64")
    );

    /*
     * ------------------------------------------------------------
     * DERIVE VOTE PDA
     * ------------------------------------------------------------
     */

    const [votePda] =
        PublicKey.findProgramAddressSync(
            [
                Buffer.from("vote"),
                electionIdBuffer,
                wallet.toBuffer(),
            ],
            program.programId
        );

    console.log("");
    console.log("Vote PDA:", votePda.toBase58());

    /*
     * ------------------------------------------------------------
     * CHECK WHETHER VOTE PDA ALREADY EXISTS
     * ------------------------------------------------------------
     */

    const existingVote =
        await provider.connection.getAccountInfo(
            votePda
        );

    if (existingVote) {
        console.error("");
        console.error(
            "ERROR: Vote account already exists."
        );
        console.error(
            "Vote PDA:",
            votePda.toBase58()
        );
        process.exit(1);
    }

    /*
     * ------------------------------------------------------------
     * SEND VOTE
     * ------------------------------------------------------------
     *
     * IMPORTANT:
     *
     * The instruction now receives ONLY:
     *
     *   election_id
     *   encrypted_vote
     *
     * party_id is NOT included.
     *
     * The party PDA is NOT included.
     *
     * Therefore the blockchain receives no plaintext party ID.
     * ------------------------------------------------------------
     */

    console.log("");
    console.log("Submitting encrypted vote...");

    const tx =
        await program.methods
            .vote(
                new anchor.BN(electionId),
                encryptedVote
            )
            .accounts({
                voterWallet: wallet,
            })
            .rpc();

    /*
     * ------------------------------------------------------------
     * SUCCESS
     * ------------------------------------------------------------
     */

    console.log("");
    console.log("========================================");
    console.log("              VOTE SUCCESS");
    console.log("========================================");

    console.log("");
    console.log("Election ID:");
    console.log(electionId);

    console.log("");
    console.log("Party ID:");
    console.log(partyId);

    console.log("");
    console.log(
        "Vote PDA:",
        votePda.toBase58()
    );

    console.log("");
    console.log(
        "Transaction:",
        tx
    );

    console.log("");
    console.log(
        "Encrypted vote length:",
        encryptedVote.length
    );

    console.log("");
    console.log(
        "The plaintext party ID was NOT sent to the vote instruction."
    );

    console.log("");
    console.log(
        "Only the encrypted ballot was submitted to Solana."
    );
}

main().catch((err) => {
    console.error("");
    console.error("========================================");
    console.error("                ERROR");
    console.error("========================================");
    console.error("");
    console.error(err);
    process.exit(1);
});