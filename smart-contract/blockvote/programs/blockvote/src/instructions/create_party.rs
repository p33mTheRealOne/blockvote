use anchor_lang::prelude::*;
use crate::{BlockVoteError, Election};

#[derive(Accounts)]
#[instruction(election_id: u64, party_id: u64)]
pub struct CreateParty<'info> {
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
        space = Party::SPACE,
        seeds = [
            b"party",
            election_id.to_le_bytes().as_ref(),
            party_id.to_le_bytes().as_ref(),
        ],
        bump
    )]
    pub party: Account<'info, Party>,

    pub system_program: Program<'info, System>,
}

impl<'info> CreateParty<'info> {
    pub fn create_party(
        &mut self,
        election_id: u64,
        party_id: u64,
        logo_url: String,
        party_name: String,
        bump: u8,
    ) -> Result<()> {
        require!(
            self.admin.key() == crate::ADMIN_PUBKEY,
            BlockVoteError::Unauthorized
        );

        require!(
            !party_name.is_empty(),
            BlockVoteError::EmptyPartyName
        );

        require!(
            party_name.len() <= Party::MAX_NAME_LENGTH,
            BlockVoteError::PartyNameTooLong
        );

        require!(
            logo_url.len() <= Party::MAX_LOGO_URL_LENGTH,
            BlockVoteError::LogoUrlTooLong
        );

        require!(
            self.election.election_id == election_id,
            BlockVoteError::InvalidElection
        );

        let party = &mut self.party;

        party.election = self.election.key();
        party.party_id = party_id;
        party.name = party_name;
        party.logo_url = logo_url;
        party.bump = bump;

        Ok(())
    }
}

#[account]
pub struct Party {
    pub election: Pubkey,
    pub party_id: u64,
    pub name: String,
    pub logo_url: String,
    pub bump: u8,
}

impl Party {
    pub const MAX_NAME_LENGTH: usize = 100;
    pub const MAX_LOGO_URL_LENGTH: usize = 500;

    pub const SPACE: usize =
        8 +
        32 +
        8 +
        4 + Self::MAX_NAME_LENGTH +
        4 + Self::MAX_LOGO_URL_LENGTH +
        1;
}