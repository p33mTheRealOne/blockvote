use anchor_lang::prelude::*;

use crate::{BlockVoteError, Election, ElectionStatus};

/// คะแนนของพรรคหนึ่งพรรคหลัง reveal
#[derive(AnchorSerialize, AnchorDeserialize, Clone, Debug)]
pub struct PartyTally {
    pub party_id: u64,
    pub votes: u64,
}

impl PartyTally {
    pub const SIZE: usize = 8 + 8;
}

#[derive(Accounts)]
#[instruction(election_id: u64)]
pub struct RevealResults<'info> {
    #[account(mut)]
    pub admin: Signer<'info>,

    #[account(
        mut,
        seeds = [
            b"election",
            election_id.to_le_bytes().as_ref()
        ],
        bump = election.bump,
    )]
    pub election: Account<'info, Election>,

    /// สร้างได้ครั้งเดียวต่อ election (init) -> reveal ซ้ำไม่ได้
    #[account(
        init,
        payer = admin,
        space = ElectionResult::SPACE,
        seeds = [
            b"election_result",
            election_id.to_le_bytes().as_ref(),
        ],
        bump
    )]
    pub election_result: Account<'info, ElectionResult>,

    pub system_program: Program<'info, System>,
}

impl<'info> RevealResults<'info> {
    pub fn reveal_results(
        &mut self,
        election_id: u64,
        tallies: Vec<PartyTally>,
        bump: u8,
    ) -> Result<()> {
        // เฉพาะ admin wallet เท่านั้นที่ reveal ได้
        require!(
            self.admin.key() == crate::ADMIN_PUBKEY,
            BlockVoteError::Unauthorized
        );

        require!(
            self.election.election_id == election_id,
            BlockVoteError::InvalidElection
        );

        // reveal ได้หลังการเลือกตั้งสิ้นสุดเท่านั้น
        let clock = Clock::get()?;

        require!(
            clock.unix_timestamp >= self.election.end_unix,
            BlockVoteError::ElectionNotEnded
        );

        require!(
            !tallies.is_empty(),
            BlockVoteError::InvalidResults
        );

        require!(
            tallies.len() <= ElectionResult::MAX_PARTIES,
            BlockVoteError::TooManyParties
        );

        // party_id ต้องไม่ซ้ำกัน
        for i in 0..tallies.len() {
            for j in (i + 1)..tallies.len() {
                require!(
                    tallies[i].party_id != tallies[j].party_id,
                    BlockVoteError::InvalidResults
                );
            }
        }

        let mut total_votes: u64 = 0;

        for tally in tallies.iter() {
            total_votes = total_votes
                .checked_add(tally.votes)
                .ok_or(BlockVoteError::InvalidResults)?;
        }

        let result = &mut self.election_result;

        result.election = self.election.key();
        result.revealed_by = self.admin.key();
        result.revealed_at = clock.unix_timestamp;
        result.total_votes = total_votes;
        result.tallies = tallies;
        result.bump = bump;

        self.election.status = ElectionStatus::Ended as u8;

        Ok(())
    }
}

/// ผลคะแนนที่ถูก reveal แล้ว (ทุกคนอ่านได้)
#[account]
pub struct ElectionResult {
    /// Election PDA
    pub election: Pubkey,

    /// wallet ที่ reveal (admin)
    pub revealed_by: Pubkey,

    /// เวลาที่ reveal
    pub revealed_at: i64,

    /// คะแนนรวมทุกพรรค
    pub total_votes: u64,

    /// คะแนนแยกตามพรรค
    pub tallies: Vec<PartyTally>,

    pub bump: u8,
}

impl ElectionResult {
    pub const MAX_PARTIES: usize = 50;

    pub const SPACE: usize =
        8 +  // discriminator
        32 + // election
        32 + // revealed_by
        8 +  // revealed_at
        8 +  // total_votes
        4 + Self::MAX_PARTIES * PartyTally::SIZE +
        1;   // bump
}
