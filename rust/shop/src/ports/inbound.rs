use crate::domain::firewall::{Range, Rule, RuleError};
use crate::domain::host::{Port, PortError, Process, StartError};
use crate::domain::report::{Status, Tick};
use crate::domain::traffic::{Access, BreakIn, Log};

/// A server under attack, for whoever is in charge of it. Looking at the log,
/// the processes or the ports changes what it suggests next, so those need
/// `&mut self`.
pub trait Server {
    /// Lets five seconds pass: requests arrive, and the attackers react.
    fn tick(&mut self) -> Tick;
    fn status(&self) -> Status;

    fn access_log(&mut self) -> &Log<Access>;
    fn break_ins(&self) -> &Log<BreakIn>;
    fn processes(&mut self) -> &[Process];
    fn ports(&mut self) -> &[Port];
    fn rules(&self) -> &[Rule];

    /// Stops a process by name or number, and returns its name.
    fn stop(&mut self, target: &str) -> Option<&'static str>;
    fn start(&mut self, service: &str) -> Result<(), StartError>;
    fn set_port(&mut self, number: u16, is_open: bool) -> Result<(), PortError>;
    fn add_rule(&mut self, rule: Rule) -> Result<(), RuleError>;
    /// Whether there was such a rule
    fn remove_block(&mut self, range: Range) -> bool;
    fn remove_limit(&mut self, path: &str) -> bool;
}
