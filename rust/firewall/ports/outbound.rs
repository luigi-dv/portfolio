use std::error::Error;
use std::fmt;

use crate::domain::Case;

/// Where the number behind a new round comes from.
pub trait SeedSource {
    fn seed(&self) -> Result<u32, SeedUnavailable>;
}

/// Every request a round can be made of.
pub trait CaseLibrary {
    fn attacks(&self) -> &[Case];
    fn visitors(&self) -> &[Case];
}

#[derive(Debug)]
pub struct SeedUnavailable(pub Box<dyn Error + Send + Sync>);

impl fmt::Display for SeedUnavailable {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "no seed for a new round: {}", self.0)
    }
}

impl Error for SeedUnavailable {}
