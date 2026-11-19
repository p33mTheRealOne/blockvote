use anchor_lang::prelude::*;

use crate::{BlockVoteError, Election};

#[derive(Accounts)]
#[instruction(election_id: u64, voter_wallet: Pubkey)]
pub struct RegisterVoter<'info> {
    #[account(mut)]
    pub admin: Signer<'info>,

    #[account(
        seeds = [
            b"election",
            election_id.to_le_bytes().as_ref()
        ],
        bump = election.bump,
    )]
    pub election: Account<'info, Election>,

    #[account(
        init,
        payer = admin,
        space = Voter::SPACE,
        seeds = [
            b"voter",
            election_id.to_le_bytes().as_ref(),
            voter_wallet.as_ref(),
        ],
        bump
    )]
    pub voter: Account<'info, Voter>,

    pub system_program: Program<'info, System>,
}

impl<'info> RegisterVoter<'info> {
    pub fn register_voter(
        &mut self,
        election_id: u64,
        voter_wallet: Pubkey,
        bump: u8,
    ) -> Result<()> {
        // Only the admin wallet can register voters.
        require!(
            self.admin.key() == crate::ADMIN_PUBKEY,
            BlockVoteError::Unauthorized
        );

        // Make sure the election PDA actually belongs to
        // the election_id supplied to this instruction.
        require!(
            self.election.election_id == election_id,
            BlockVoteError::InvalidElection
        );

        // Registration is only allowed once the election has started.
        let clock = Clock::get()?;

        require!(
            clock.unix_timestamp >= self.election.start_unix,
            BlockVoteError::ElectionNotStarted
        );

        let voter = &mut self.voter;

        voter.election = self.election.key();
        voter.wallet = voter_wallet;
        voter.registered_at = clock.unix_timestamp;
        voter.voted = false;
        voter.bump = bump;

        Ok(())
    }
}

#[account]
pub struct Voter {
    /// Election PDA this voter belongs to.
    pub election: Pubkey,

    /// Wallet address that is allowed to vote.
    pub wallet: Pubkey,

    /// Unix timestamp when this wallet was registered.
    pub registered_at: i64,

    /// Whether this voter has already voted.
    pub voted: bool,

    /// PDA bump.
    pub bump: u8,
}

impl Voter {
    pub const SPACE: usize =
        8 +  // discriminator
        32 + // election
        32 + // wallet
        8 +  // registered_at
        1 +  // voted
        1;   // bump
}