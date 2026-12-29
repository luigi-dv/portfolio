use crate::ports::outbound::{SeedSource, SeedUnavailable};

/// Seeds from the operating system's random numbers.
pub struct SystemSeeds;

impl SeedSource for SystemSeeds {
    fn seed(&self) -> Result<u32, SeedUnavailable> {
        getrandom::u32().map_err(|error| SeedUnavailable(error.into()))
    }
}
