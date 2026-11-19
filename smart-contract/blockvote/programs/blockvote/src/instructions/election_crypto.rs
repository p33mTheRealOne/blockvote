use anchor_lang::prelude::*;

use crate::{BlockVoteError, Election};

#[derive(Accounts)]
#[instruction(election_id: u64)]
pub struct InitializeElectionCrypto<'info> {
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
        space = ElectionCrypto::SPACE,
        seeds = [
            b"election_crypto",
            election_id.to_le_bytes().as_ref(),
        ],
        bump
    )]
    pub election_crypto: Account<'info, ElectionCrypto>,

    pub system_program: Program<'info, System>,
}

impl<'info> InitializeElectionCrypto<'info> {
    pub fn initialize(
        &mut self,
        election_id: u64,
        public_key: [u8; 32],
        bump: u8,
    ) -> Result<()> {
        require!(
            self.admin.key() == crate::ADMIN_PUBKEY,
            BlockVoteError::Unauthorized
        );

        require!(
            self.election.election_id == election_id,
            BlockVoteError::InvalidElection
        );

        let election_crypto = &mut self.election_crypto;

        election_crypto.election = self.election.key();
        election_crypto.public_key = public_key;
        election_crypto.bump = bump;

        Ok(())
    }
}

#[account]
pub struct ElectionCrypto {
    /// Election ที่ key นี้ใช้สำหรับ
    pub election: Pubkey,

    /// Public key สำหรับเข้ารหัส ballot
    pub public_key: [u8; 32],

    /// PDA bump
    pub bump: u8,
}

impl ElectionCrypto {
    pub const SPACE: usize =
        8 +       // discriminator
        32 +      // election
        32 +      // public_key
        1;        // bump
}