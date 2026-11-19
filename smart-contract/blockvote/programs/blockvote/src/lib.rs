use anchor_lang::prelude::*;

pub mod instructions;

use instructions::*;

declare_id!("28Pb8bp4T6Eb1pRNVYe6BUS3PRHjyr1wsha2PA4sn9Lj");

/// ============================================================
/// ADMIN WALLET
/// ============================================================
///
/// ใส่ Public Key ของ wallet ที่เป็น Admin ตรงนี้
///
/// ตัวอย่าง:
/// pub const ADMIN_PUBKEY: Pubkey = pubkey!("ABC...");
///
/// ห้ามใส่ private key เด็ดขาด
///
///
pub const ADMIN_PUBKEY: Pubkey = pubkey!("Fo2UJytmzSxKCV9gnu1YE2aWsZqDBN6XaKDdhwckiTYV");

#[program]
pub mod blockvote {
    use super::*;

    pub fn create_election(
        ctx: Context<CreateElection>,
        election_id: u64,
        name: String,
        description: String,
        start_unix: i64,
        end_unix: i64,
    ) -> Result<()> {
        let bump = ctx.bumps.election;

        ctx.accounts.create_election(
            election_id,
            name,
            description,
            start_unix,
            end_unix,
            bump,
        )
    }

    pub fn create_party(
        ctx: Context<CreateParty>,
        election_id: u64,
        party_id: u64,
        logo_url: String,
        party_name: String,
    ) -> Result<()> {
        let bump = ctx.bumps.party;

        ctx.accounts.create_party(
            election_id,
            party_id,
            logo_url,
            party_name,
            bump,
        )
    }

    pub fn register_voter(
        ctx: Context<RegisterVoter>,
        election_id: u64,
        voter_wallet: Pubkey,
    ) -> Result<()> {
        let bump = ctx.bumps.voter;

        ctx.accounts.register_voter(
            election_id,
            voter_wallet,
            bump,
        )
    }

    pub fn vote(
        ctx: Context<CastVote>,
        election_id: u64,
        encrypted_vote: Vec<u8>,
    ) -> Result<()> {
        let bump = ctx.bumps.vote;

        ctx.accounts.cast_vote(
            election_id,
            encrypted_vote,
            bump,
        )
    }

    pub fn initialize_election_crypto(
        ctx: Context<InitializeElectionCrypto>,
        election_id: u64,
        public_key: [u8; 32],
    ) -> Result<()> {
        let bump = ctx.bumps.election_crypto;

        ctx.accounts.initialize(
            election_id,
            public_key,
            bump,
        )
    }

    /// Admin เท่านั้น: บันทึกผลคะแนนที่ถอดรหัสแล้วลงเชน (ทำได้ครั้งเดียว หลังหมดเวลาโหวต)
    pub fn reveal_results(
        ctx: Context<RevealResults>,
        election_id: u64,
        tallies: Vec<PartyTally>,
    ) -> Result<()> {
        let bump = ctx.bumps.election_result;

        ctx.accounts.reveal_results(
            election_id,
            tallies,
            bump,
        )
    }
}
