//! Runs the simulation: the traffic, the attackers' reactions and the
//! player's changes, through the ports.

use std::net::Ipv4Addr;

use crate::domain::firewall::{Firewall, Range, Rule, RuleError, Verdict};
use crate::domain::host::{
    Host, INTRUDER, PREVIEW_PORT, Port, PortError, Process, SERVICES, SHOP_PORT, StartError,
};
use crate::domain::incident::{Count, HARMLESS_GUESSES, Incident};
use crate::domain::report::{Notice, Passage, Status, Suggestion, Tick};
use crate::domain::traffic::{
    Access, BreakIn, LOGIN, Log, NEIGHBOUR, OFFICE, Outcome, PATHS, Request,
};
use crate::ports::inbound::Server;
use crate::ports::outbound::Chance;

/// Seconds on the machine's clock for each tick
const TICK_SECONDS: u32 = 5;
const START_OF_DAY: u32 = 9 * 3600 + 12 * 60;
/// Traffic from before the player arrives, so the logs already tell a story
const WARM_UP_TICKS: u32 = 14;
/// Shorter than the calm that ends the incident, so a half fix always shows
/// itself
const RETURN_TICKS: u32 = 4;
const MOVE_TICKS: u32 = 5;
const MOST_SUGGESTIONS: usize = 4;

struct Attacker {
    address: Ipv4Addr,
    blocked_ticks: u32,
    has_moved: bool,
}

/// What the player has already looked at, for the suggestions
#[derive(Default)]
struct Seen {
    log: bool,
    ports: bool,
    processes: bool,
}

pub struct Machine<C> {
    chance: C,
    now: u32,
    ticks: u32,
    host: Host,
    firewall: Firewall,
    access_log: Log<Access>,
    break_ins: Log<BreakIn>,
    attacker: Attacker,
    /// The tick at which the intruder comes back through the preview port
    returns_at: Option<u32>,
    incident: Incident,
    was_open: bool,
    seen: Seen,
}

impl<C: Chance> Machine<C> {
    pub fn new(chance: C) -> Self {
        let mut machine = Self {
            chance,
            now: START_OF_DAY,
            ticks: 0,
            host: Host::new(),
            firewall: Firewall::default(),
            access_log: Log::new(),
            break_ins: Log::new(),
            attacker: Attacker {
                address: Ipv4Addr::new(203, 0, 113, 7),
                blocked_ticks: 0,
                has_moved: false,
            },
            returns_at: None,
            incident: Incident::default(),
            was_open: true,
            seen: Seen::default(),
        };
        machine.start_intruder();
        for _ in 0..WARM_UP_TICKS {
            machine.tick();
        }
        machine.incident.forget_totals();
        machine
    }

    fn arrivals(&mut self) -> Vec<Request> {
        let customer = |address, path| Request {
            address,
            path,
            is_attack: false,
        };
        let mut arrivals = Vec::new();
        for _ in 0..=self.chance.below(2) {
            let address = Ipv4Addr::new(198, 51, 100, 30 + self.chance.below(200) as u8);
            arrivals.push(customer(address, self.chance.pick(&PATHS)));
        }
        if self.ticks.is_multiple_of(3) {
            arrivals.push(customer(NEIGHBOUR, self.chance.pick(&PATHS)));
        }
        if self.ticks.is_multiple_of(4) {
            arrivals.push(customer(OFFICE, LOGIN));
        }
        for _ in 0..2 {
            let place = self.chance.below(arrivals.len() as u32 + 1) as usize;
            let guess = Request {
                address: self.attacker.address,
                path: LOGIN,
                is_attack: true,
            };
            arrivals.insert(place, guess);
        }
        arrivals
    }

    fn receive(&mut self, request: &Request) -> Passage {
        let is_attack = request.is_attack;
        // Behind a closed port nobody is listening, so nothing is logged
        if !self.host.is_port_open(SHOP_PORT) {
            return Passage {
                is_attack,
                is_let_in: false,
            };
        }
        let verdict = self.firewall.check(self.now, request.address, request.path);
        let outcome = match verdict {
            Verdict::Blocked => Outcome::Blocked,
            Verdict::Limited => Outcome::Limited,
            Verdict::Pass if !self.host.are_services_up() => Outcome::ShopDown,
            Verdict::Pass if is_attack => Outcome::WrongPassword,
            Verdict::Pass => Outcome::Served,
        };
        self.access_log.add(Access {
            time: self.now,
            address: request.address,
            path: request.path,
            outcome,
        });
        Passage {
            is_attack,
            is_let_in: outcome.is_let_in(),
        }
    }

    /// A blocked attacker tries another address of the same provider.
    fn move_attacker(&mut self) -> bool {
        if !self.firewall.is_blocked(self.attacker.address) {
            self.attacker.blocked_ticks = 0;
            return false;
        }
        self.attacker.blocked_ticks += 1;
        if self.attacker.blocked_ticks < MOVE_TICKS {
            return false;
        }
        let first = self.chance.below(253);
        let free = (0..253)
            .map(|step| Ipv4Addr::new(203, 0, 113, (2 + (first + step) % 253) as u8))
            .find(|address| *address != NEIGHBOUR && !self.firewall.is_blocked(*address));
        let Some(address) = free else {
            return false;
        };
        self.attacker = Attacker {
            address,
            blocked_ticks: 0,
            has_moved: true,
        };
        true
    }

    fn start_intruder(&mut self) -> u32 {
        self.break_ins.add(BreakIn { time: self.now });
        self.host.start_intruder()
    }

    fn is_shop_open(&self) -> bool {
        self.host.is_port_open(SHOP_PORT)
            && self.host.are_services_up()
            && self.incident.is_everyone_welcome()
    }

    /// Looking comes first: a fix is only suggested once the player has seen
    /// what it is for.
    fn suggestions(&self) -> Vec<Suggestion> {
        let mut list = Vec::new();
        if !self.host.is_port_open(SHOP_PORT) {
            list.push(Suggestion::OpenPort(SHOP_PORT));
        }
        for service in &SERVICES {
            if !self.host.is_running(service.name) {
                list.push(Suggestion::StartService(service.name));
            }
        }
        for rule in self.firewall.rules() {
            if let Rule::Block(range) = rule
                && !self.is_shop_open()
                && (range.contains(NEIGHBOUR) || range.contains(OFFICE))
            {
                list.push(Suggestion::Unblock(*range));
            }
        }

        let limit = self.firewall.limit_for(LOGIN);
        let is_limit_wrong = limit.is_some_and(|limit| !(3..=HARMLESS_GUESSES).contains(&limit));
        if !self.seen.log {
            list.push(Suggestion::ReadAccessLog);
        } else if is_limit_wrong || (limit.is_none() && self.attacker.has_moved) {
            list.push(Suggestion::LimitLogin);
        } else if limit.is_none() && !self.firewall.is_blocked(self.attacker.address) {
            list.push(Suggestion::Block(self.attacker.address));
        }

        let mut processes = self.host.processes().iter();
        if !self.seen.processes {
            list.push(Suggestion::ListProcesses);
        } else if let Some(process) = processes.find(|process| process.name == INTRUDER) {
            list.push(Suggestion::Stop { pid: process.pid });
        }
        if !self.seen.ports {
            list.push(Suggestion::ListPorts);
        } else if self.host.is_port_open(PREVIEW_PORT) {
            list.push(Suggestion::ClosePort(PREVIEW_PORT));
        }
        if self.firewall.rules().is_empty() {
            list.push(Suggestion::GetHelp);
        } else {
            list.push(Suggestion::ListRules);
        }
        list.truncate(MOST_SUGGESTIONS);
        list
    }
}

impl<C: Chance> Server for Machine<C> {
    fn tick(&mut self) -> Tick {
        self.ticks += 1;
        self.now += TICK_SECONDS;
        let mut notices = Vec::new();

        if self.returns_at.is_some_and(|tick| tick <= self.ticks) {
            self.returns_at = None;
            let pid = self.start_intruder();
            notices.push(Notice::IntruderReturned { pid });
        }

        let mut count = Count::default();
        let mut requests = Vec::new();
        for request in self.arrivals() {
            let passage = self.receive(&request);
            count.add(passage.is_attack, passage.is_let_in);
            requests.push(passage);
        }
        self.incident.record(count);

        if self.move_attacker() {
            // Chasing addresses one by one is not a fix
            self.incident.start_calm_again();
            let address = self.attacker.address;
            notices.push(Notice::AttackerMoved { address });
        }

        let is_open = self.is_shop_open();
        if self.was_open && !is_open {
            notices.push(Notice::CustomersTurnedAway);
        }
        self.was_open = is_open;
        self.incident
            .settle(is_open && self.incident.are_passwords_safe() && self.host.is_clean());

        Tick {
            requests,
            notices,
            status: self.status(),
        }
    }

    fn status(&self) -> Status {
        Status {
            passwords_safe: self.incident.are_passwords_safe(),
            server_clean: self.host.is_clean(),
            shop_open: self.is_shop_open(),
            is_over: self.incident.is_over(),
            totals: self.incident.totals(),
            rules: self.firewall.rules().to_vec(),
            suggestions: self.suggestions(),
        }
    }

    fn access_log(&mut self) -> &Log<Access> {
        self.seen.log = true;
        &self.access_log
    }

    fn break_ins(&self) -> &Log<BreakIn> {
        &self.break_ins
    }

    fn processes(&mut self) -> &[Process] {
        self.seen.processes = true;
        self.host.processes()
    }

    fn ports(&mut self) -> &[Port] {
        self.seen.ports = true;
        self.host.ports()
    }

    fn rules(&self) -> &[Rule] {
        self.firewall.rules()
    }

    fn stop(&mut self, target: &str) -> Option<&'static str> {
        let name = self.host.stop(target)?;
        if name == INTRUDER && self.host.is_port_open(PREVIEW_PORT) {
            self.returns_at = Some(self.ticks + RETURN_TICKS);
        }
        Some(name)
    }

    fn start(&mut self, service: &str) -> Result<(), StartError> {
        self.host.start(service)
    }

    fn set_port(&mut self, number: u16, is_open: bool) -> Result<(), PortError> {
        self.host.set_port(number, is_open)?;
        if number == PREVIEW_PORT {
            let returns = is_open && self.host.is_clean();
            self.returns_at = returns.then_some(self.ticks + RETURN_TICKS);
        }
        Ok(())
    }

    fn add_rule(&mut self, rule: Rule) -> Result<(), RuleError> {
        self.firewall.add(rule)
    }

    fn remove_block(&mut self, range: Range) -> bool {
        self.firewall.remove_block(range)
    }

    fn remove_limit(&mut self, path: &str) -> bool {
        self.firewall.remove_limit(path)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::domain::incident::OPEN_WINDOW;

    /// Counts up, so every test plays out the same way
    struct Counter(u32);

    impl Chance for Counter {
        fn below(&mut self, limit: u32) -> u32 {
            self.0 += 1;
            self.0 % limit
        }
    }

    fn machine() -> Machine<Counter> {
        Machine::new(Counter(0))
    }

    fn limit(per_minute: u32) -> Rule {
        Rule::Limit {
            path: LOGIN.to_owned(),
            per_minute,
        }
    }

    fn block(range: &str) -> Rule {
        Rule::Block(Range::parse(range).unwrap())
    }

    /// Everything right except the guessing, which `rule` has to solve
    fn play(rule: Rule, ticks: u32) -> Machine<Counter> {
        let mut machine = machine();
        machine.add_rule(rule).unwrap();
        machine.set_port(PREVIEW_PORT, false).unwrap();
        machine.stop(INTRUDER).unwrap();
        for _ in 0..ticks {
            machine.tick();
        }
        machine
    }

    #[test]
    fn it_starts_open_and_under_attack() {
        let status = machine().status();
        assert!(status.shop_open && !status.passwords_safe && !status.server_clean);
    }

    #[test]
    fn doing_nothing_never_ends_it() {
        let mut machine = machine();
        for _ in 0..500 {
            assert!(!machine.tick().status.is_over);
        }
    }

    #[test]
    fn a_limit_a_closed_port_and_a_stopped_process_end_it() {
        let status = play(limit(5), 30).status();
        assert!(status.is_over);
        assert_eq!(status.totals.turned_away, 0);
    }

    #[test]
    fn blocking_one_address_only_moves_the_attack() {
        let machine = play(block("203.0.113.7"), 60);
        assert!(!machine.status().is_over && machine.attacker.has_moved);
    }

    #[test]
    fn chasing_every_new_address_does_not_end_it() {
        let mut machine = play(block("192.0.2.99"), 0);
        for _ in 0..200 {
            let address = machine.attacker.address.to_string();
            // Fails for an address that is blocked already, or without space
            let _ = machine.add_rule(block(&address));
            machine.tick();
        }
        assert_eq!(machine.rules().len(), 20);
        assert!(!machine.status().is_over);
    }

    #[test]
    fn blocking_the_whole_range_locks_a_customer_out() {
        let status = play(block("203.0.113.0/24"), 60).status();
        assert!(!status.is_over && status.totals.turned_away > 0);
    }

    #[test]
    fn a_limit_that_is_too_strict_locks_the_office_out() {
        let status = play(limit(1), 60).status();
        assert!(!status.is_over && status.totals.turned_away > 0);
    }

    #[test]
    fn the_intruder_returns_while_the_port_is_open() {
        let mut machine = machine();
        machine.add_rule(limit(5)).unwrap();
        machine.stop(INTRUDER).unwrap();
        for _ in 0..60 {
            machine.tick();
        }
        let status = machine.status();
        assert!(!status.is_over && !status.server_clean);
    }

    #[test]
    fn a_shop_that_was_switched_off_can_be_started_again() {
        let mut machine = play(limit(5), 0);
        machine.stop("shop").unwrap();
        machine.set_port(SHOP_PORT, false).unwrap();
        machine.tick();
        assert!(!machine.is_shop_open());
        machine.start("shop").unwrap();
        machine.set_port(SHOP_PORT, true).unwrap();
        for _ in 0..OPEN_WINDOW {
            machine.tick();
        }
        assert!(machine.is_shop_open());
    }

    #[test]
    fn a_fix_is_suggested_only_after_looking() {
        let mut machine = machine();
        assert_eq!(machine.suggestions()[0], Suggestion::ReadAccessLog);
        machine.access_log();
        let address = machine.attacker.address;
        assert_eq!(machine.suggestions()[0], Suggestion::Block(address));
    }
}
