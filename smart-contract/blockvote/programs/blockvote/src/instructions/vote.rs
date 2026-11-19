use anchor_lang::prelude::*;

use crate::{BlockVoteError, Election, Voter};

#[derive(Accounts)]
#[instruction(election_id: u64)]
pub struct CastVote<'info> {
    #[account(mut)]
    pub voter_wallet: Signer<'info>,

    #[account(
        seeds = [
            b"election",
            election_id.to_le_bytes().as_ref()
        ],
        bump = election.bump,
    )]
    pub election: Account<'info, Election>,

    #[account(
        mut,
        seeds = [
            b"voter",
            election_id.to_le_bytes().as_ref(),
            voter_wallet.key().as_ref(),
        ],
        bump = voter.bump,
    )]
    pub voter: Account<'info, Voter>,

    #[account(
        init,
        payer = voter_wallet,
        space = Vote::SPACE,
        seeds = [
            b"vote",
            election_id.to_le_bytes().as_ref(),
            voter_wallet.key().as_ref(),
        ],
        bump
    )]
    pub vote: Account<'info, Vote>,

    pub system_program: Program<'info, System>,
}

impl<'info> CastVote<'info> {
    pub fn cast_vote(
        &mut self,
        election_id: u64,
        encrypted_vote: Vec<u8>,
        bump: u8,
    ) -> Result<()> {
        require!(
            self.election.election_id == election_id,
            BlockVoteError::InvalidElection
        );

        require!(
            self.voter.wallet == self.voter_wallet.key(),
            BlockVoteError::UnauthorizedVoter
        );

        require!(
            self.voter.election == self.election.key(),
            BlockVoteError::InvalidVoter
        );

        require!(
            !self.voter.voted,
            BlockVoteError::AlreadyVoted
        );

        let clock = Clock::get()?;

        require!(
            clock.unix_timestamp >= self.election.start_unix,
            BlockVoteError::ElectionNotStarted
        );

        require!(
            clock.unix_timestamp < self.election.end_unix,
            BlockVoteError::ElectionEnded
        );

        require!(
            !encrypted_vote.is_empty(),
            BlockVoteError::InvalidEncryptedVote
        );

        require!(
            encrypted_vote.len() <= Vote::MAX_ENCRYPTED_VOTE_LENGTH,
            BlockVoteError::EncryptedVoteTooLong
        );

        let vote = &mut self.vote;

        vote.election = self.election.key();
        vote.encrypted_vote = encrypted_vote;
        vote.submitted_at = clock.unix_timestamp;
        vote.bump = bump;

        self.voter.voted = true;

        Ok(())
    }
}

#[account]
pub struct Vote {
    pub election: Pubkey,
    pub encrypted_vote: Vec<u8>,
    pub submitted_at: i64,
    pub bump: u8,
}

impl Vote {
    pub const MAX_ENCRYPTED_VOTE_LENGTH: usize = 128;

    pub const SPACE: usize =
        8 +
        32 +
        4 + Self::MAX_ENCRYPTED_VOTE_LENGTH +
        8 +
        1;
}