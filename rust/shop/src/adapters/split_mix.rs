use crate::ports::outbound::Chance;

/// SplitMix64: small, and the same on every machine.
pub struct SplitMix(u64);

impl SplitMix {
    pub fn new(seed: u32) -> Self {
        Self(u64::from(seed))
    }
}

impl Chance for SplitMix {
    fn below(&mut self, limit: u32) -> u32 {
        self.0 = self.0.wrapping_add(0x9E37_79B9_7F4A_7C15);
        let mut z = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58_476D_1CE4_E5B9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D0_49BB_1331_11EB);
        ((z ^ (z >> 31)) % u64::from(limit)) as u32
    }
}
