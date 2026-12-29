/// Decides what is left to chance: who visits, and where the attacker goes.
pub trait Chance {
    /// A number from 0 up to, but not including, `limit`.
    fn below(&mut self, limit: u32) -> u32;

    fn pick<T: Copy>(&mut self, items: &[T]) -> T {
        items[self.below(items.len() as u32) as usize]
    }
}
