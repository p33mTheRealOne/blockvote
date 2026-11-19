use anchor_lang::prelude::*;

#[derive(Accounts)]
#[instruction(election_id: u64)]
pub struct CreateElection<'info> {
    #[account(mut)]
    pub admin: Signer<'info>,

    #[account(
        init,
        payer = admin,
        space = Election::SPACE,
        seeds = [
            b"election",
            election_id.to_le_bytes().as_ref()
        ],
        bump
    )]
    pub election: Account<'info, Election>,

    pub system_program: Program<'info, System>,
}

impl<'info> CreateElection<'info> {
    pub fn create_election(
        &mut self,
        election_id: u64,
        name: String,
        description: String,
        start_unix: i64,
        end_unix: i64,
        bump: u8,
    ) -> Result<()> {
        require!(
            self.admin.key() == crate::ADMIN_PUBKEY,
            BlockVoteError::Unauthorized
        );

        require!(
            !name.is_empty(),
            BlockVoteError::EmptyElectionName
        );

        require!(
            name.len() <= Election::MAX_NAME_LENGTH,
            BlockVoteError::ElectionNameTooLong
        );

        require!(
            description.len() <= Election::MAX_DESCRIPTION_LENGTH,
            BlockVoteError::ElectionDescriptionTooLong
        );

        require!(
            start_unix < end_unix,
            BlockVoteError::InvalidElectionTime
        );

        let clock = Clock::get()?;

        require!(
            end_unix > clock.unix_timestamp,
            BlockVoteError::EndTimeMustBeFuture
        );

        let election = &mut self.election;

        election.admin = self.admin.key();
        election.election_id = election_id;
        election.name = name;
        election.description = description;
        election.start_unix = start_unix;
        election.end_unix = end_unix;
        election.bump = bump;
        election.status = ElectionStatus::Created as u8;

        Ok(())
    }
}

#[account]
pub struct Election {
    pub admin: Pubkey,

    pub election_id: u64,

    pub name: String,

    pub description: String,

    pub start_unix: i64,

    pub end_unix: i64,

    pub bump: u8,

    /// 0 = Created
    /// 1 = Active
    /// 2 = Ended
    pub status: u8,
}

impl Election {
    pub const MAX_NAME_LENGTH: usize = 100;
    pub const MAX_DESCRIPTION_LENGTH: usize = 1000;

    pub const SPACE: usize =
        8 + // discriminator
        32 + // admin
        8 + // election_id
        4 + Self::MAX_NAME_LENGTH +
        4 + Self::MAX_DESCRIPTION_LENGTH +
        8 + // start_unix
        8 + // end_unix
        1 + // bump
        1; // status
}

#[repr(u8)]
pub enum ElectionStatus {
    Created = 0,
    Active = 1,
    Ended = 2,
}

#[error_code]
pub enum BlockVoteError {
    #[msg("Only the admin wallet can create an election.")]
    Unauthorized,

    #[msg("Election name cannot be empty.")]
    EmptyElectionName,

    #[msg("Election name is too long.")]
    ElectionNameTooLong,

    #[msg("Election description is too long.")]
    ElectionDescriptionTooLong,

    #[msg("Start time must be before end time.")]
    InvalidElectionTime,

    #[msg("Election end time must be in the future.")]
    EndTimeMustBeFuture,

    #[msg("Party name cannot be empty.")]
    EmptyPartyName,

    #[msg("Party name is too long.")]
    PartyNameTooLong,

    #[msg("Logo URL is too long.")]
    LogoUrlTooLong,

    #[msg("The specified election is invalid.")]
    InvalidElection,

    #[msg("The election has not started yet.")]
    ElectionNotStarted,

    // -------------------------
    // VOTE ERRORS
    // -------------------------

    #[msg("This wallet is not authorized to vote.")]
    UnauthorizedVoter,

    #[msg("This voter is not registered for this election.")]
    InvalidVoter,

    #[msg("This voter has already voted in this election.")]
    AlreadyVoted,

    #[msg("The election has already ended.")]
    ElectionEnded,

    #[msg("The specified party is invalid.")]
    InvalidParty,

    #[msg("Encrypted vote is invalid.")]
    InvalidEncryptedVote,

    #[msg("Encrypted vote is too long.")]
    EncryptedVoteTooLong,

    // -------------------------
    // REVEAL ERRORS
    // -------------------------

    #[msg("The election has not ended yet.")]
    ElectionNotEnded,

    #[msg("Reveal results are invalid.")]
    InvalidResults,

    #[msg("Too many parties in reveal results.")]
    TooManyParties,
}
