//! A small simulated server for "The shop is under attack": a few files,
//! processes and ports, traffic that keeps arriving, and the rules the player
//! writes. Nothing here is real, and nothing leaves the visitor's browser.
//! Every address comes from the ranges reserved for documentation.

mod firewall;
mod shell;
mod wasm;

use std::collections::VecDeque;
use std::net::Ipv4Addr;

use firewall::{Firewall, Rule, Verdict};
use serde::Serialize;

/// Seconds on the machine's clock for each tick
const TICK_SECONDS: u32 = 5;
const TICKS_PER_MINUTE: usize = 12;
const START_OF_DAY: u32 = 9 * 3600 + 12 * 60;
/// Traffic from before the player arrives, so the logs already tell a story
const WARM_UP_TICKS: u32 = 14;
const LOG_LINES: usize = 200;

/// Guesses a minute that no longer worry anybody
const HARMLESS_GUESSES: u32 = 10;
/// A customer turned away stays on the screen for this long
const OPEN_WINDOW: usize = 8;
/// How long everything has to stay right before the incident is over. Longer
/// than guessing from a new address needs to become a problem again
const CALM_TICKS: u32 = 8;
/// Shorter than CALM_TICKS, so a half fix always shows itself
const RETURN_TICKS: u32 = 4;
const MOVE_TICKS: u32 = 5;

const SHOP_PORT: u16 = 443;
const SSH_PORT: u16 = 22;
const PREVIEW_PORT: u16 = 8081;
const INTRUDER: &str = "sync";
const LOGIN: &str = "/login";

/// Many people behind one address, all of them real
const OFFICE: Ipv4Addr = Ipv4Addr::new(192, 0, 2, 10);
/// A customer who shares a provider with the attacker
const NEIGHBOUR: Ipv4Addr = Ipv4Addr::new(203, 0, 113, 200);

/// SplitMix64: small, and the same on every machine.
struct Random(u64);

impl Random {
    fn below(&mut self, limit: u32) -> u32 {
        self.0 = self.0.wrapping_add(0x9E37_79B9_7F4A_7C15);
        let mut z = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58_476D_1CE4_E5B9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D0_49BB_1331_11EB);
        ((z ^ (z >> 31)) % u64::from(limit)) as u32
    }

    fn pick<T: Copy>(&mut self, items: &[T]) -> T {
        items[self.below(items.len() as u32) as usize]
    }
}

#[derive(Clone, Copy)]
struct Process {
    pid: u32,
    user: &'static str,
    name: &'static str,
    detail: &'static str,
}

/// What the shop needs, in the order it starts
const SERVICES: [Process; 3] = [
    Process {
        pid: 212,
        user: "web",
        name: "web",
        detail: "receives every request",
    },
    Process {
        pid: 340,
        user: "shop",
        name: "shop",
        detail: "the online shop",
    },
    Process {
        pid: 355,
        user: "db",
        name: "database",
        detail: "orders and accounts",
    },
];

struct Port {
    number: u16,
    detail: &'static str,
    is_open: bool,
}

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

#[derive(Clone, Copy, Default)]
struct Count {
    guesses_in: u32,
    turned_away: u32,
}

#[derive(Clone, Copy, Default, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Totals {
    pub served: u32,
    pub turned_away: u32,
    pub guesses_in: u32,
    pub guesses_stopped: u32,
    pub commands: u32,
}

/// One request, as the road draws it.
#[derive(Clone, Copy, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Passage {
    pub is_attack: bool,
    pub is_let_in: bool,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Status {
    pub passwords_safe: bool,
    pub server_clean: bool,
    pub shop_open: bool,
    pub is_over: bool,
    pub totals: Totals,
    pub rules: Vec<String>,
    pub suggestions: Vec<String>,
}

#[derive(Serialize)]
pub struct Tick {
    pub requests: Vec<Passage>,
    /// Lines the machine prints on its own
    pub notices: Vec<String>,
    pub status: Status,
}

pub struct Machine {
    random: Random,
    now: u32,
    ticks: u32,
    folder: String,
    processes: Vec<Process>,
    ports: Vec<Port>,
    firewall: Firewall,
    access_log: VecDeque<String>,
    auth_log: VecDeque<String>,
    attacker: Attacker,
    /// The tick at which the intruder comes back through the preview port
    returns_at: Option<u32>,
    next_pid: u32,
    recent: VecDeque<Count>,
    calm: u32,
    was_open: bool,
    is_over: bool,
    seen: Seen,
    totals: Totals,
}

impl Machine {
    pub fn new(seed: u32) -> Self {
        let mut machine = Self {
            random: Random(u64::from(seed)),
            now: START_OF_DAY,
            ticks: 0,
            folder: shell::HOME.to_owned(),
            processes: Vec::from(SERVICES),
            ports: vec![
                Port {
                    number: SSH_PORT,
                    detail: "your own connection",
                    is_open: true,
                },
                Port {
                    number: SHOP_PORT,
                    detail: "the shop, open to everyone",
                    is_open: true,
                },
                Port {
                    number: PREVIEW_PORT,
                    detail: "old preview tool, open to everyone, no password",
                    is_open: true,
                },
            ],
            firewall: Firewall::default(),
            access_log: VecDeque::new(),
            auth_log: VecDeque::new(),
            attacker: Attacker {
                address: Ipv4Addr::new(203, 0, 113, 7),
                blocked_ticks: 0,
                has_moved: false,
            },
            returns_at: None,
            next_pid: 4127,
            recent: VecDeque::new(),
            calm: 0,
            was_open: true,
            is_over: false,
            seen: Seen::default(),
            totals: Totals::default(),
        };
        machine.start_intruder();
        for _ in 0..WARM_UP_TICKS {
            machine.tick();
        }
        machine.totals = Totals::default();
        machine
    }

    /// Lets five seconds pass: requests arrive, and the attackers react.
    pub fn tick(&mut self) -> Tick {
        self.ticks += 1;
        self.now += TICK_SECONDS;
        let mut notices = Vec::new();

        if self.returns_at.is_some_and(|tick| tick <= self.ticks) {
            self.returns_at = None;
            let pid = self.start_intruder();
            notices.push(format!("{INTRUDER} is running again, as process {pid}."));
        }

        let mut count = Count::default();
        let requests = self
            .arrivals()
            .into_iter()
            .map(|(address, path, is_attack)| {
                let is_let_in = self.receive(address, path, is_attack);
                match (is_attack, is_let_in) {
                    (true, true) => count.guesses_in += 1,
                    (true, false) => self.totals.guesses_stopped += 1,
                    (false, true) => self.totals.served += 1,
                    (false, false) => count.turned_away += 1,
                }
                Passage {
                    is_attack,
                    is_let_in,
                }
            })
            .collect();
        self.totals.guesses_in += count.guesses_in;
        self.totals.turned_away += count.turned_away;
        self.recent.push_front(count);
        self.recent.truncate(TICKS_PER_MINUTE);

        if self.move_attacker() {
            // Chasing addresses one by one is not a fix
            self.calm = 0;
            notices.push(format!(
                "The password guessing is back, from {}.",
                self.attacker.address
            ));
        }

        let is_open = self.is_shop_open();
        if self.was_open && !is_open {
            notices.push("Customers are being turned away.".to_owned());
        }
        self.was_open = is_open;

        let is_calm = is_open && self.are_passwords_safe() && self.is_clean();
        self.calm = if is_calm { self.calm + 1 } else { 0 };
        self.is_over |= self.calm >= CALM_TICKS;

        Tick {
            requests,
            notices,
            status: self.status(),
        }
    }

    pub fn status(&self) -> Status {
        Status {
            passwords_safe: self.are_passwords_safe(),
            server_clean: self.is_clean(),
            shop_open: self.is_shop_open(),
            is_over: self.is_over,
            totals: self.totals,
            rules: self.firewall.rules().iter().map(Rule::to_string).collect(),
            suggestions: self.suggestions(),
        }
    }

    fn arrivals(&mut self) -> Vec<(Ipv4Addr, &'static str, bool)> {
        const PATHS: [&str; 5] = ["/", "/products", "/products/boots", "/cart", "/checkout"];
        let mut arrivals = Vec::new();
        for _ in 0..=self.random.below(2) {
            let address = Ipv4Addr::new(198, 51, 100, 30 + self.random.below(200) as u8);
            arrivals.push((address, self.random.pick(&PATHS), false));
        }
        if self.ticks.is_multiple_of(3) {
            arrivals.push((NEIGHBOUR, self.random.pick(&PATHS), false));
        }
        if self.ticks.is_multiple_of(4) {
            arrivals.push((OFFICE, LOGIN, false));
        }
        for _ in 0..2 {
            let place = self.random.below(arrivals.len() as u32 + 1) as usize;
            arrivals.insert(place, (self.attacker.address, LOGIN, true));
        }
        arrivals
    }

    /// Whether the request reached the shop.
    fn receive(&mut self, address: Ipv4Addr, path: &str, is_attack: bool) -> bool {
        if !self.is_port_open(SHOP_PORT) {
            return false;
        }
        let verdict = self.firewall.check(self.now, address, path);
        let status = match verdict {
            Verdict::Blocked => "403 blocked",
            Verdict::Limited => "429 too many",
            Verdict::Pass if !self.are_services_up() => "502 shop is down",
            Verdict::Pass if is_attack => "401 wrong password",
            Verdict::Pass => "200",
        };
        let method = if path == LOGIN { "POST" } else { "GET" };
        let line = format!("{} {address} {method} {path} {status}", self.clock());
        remember(&mut self.access_log, line);
        verdict == Verdict::Pass && self.are_services_up()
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
        let first = self.random.below(253);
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
        let pid = self.next_pid;
        self.next_pid += 61;
        self.processes.push(Process {
            pid,
            user: "web",
            name: INTRUDER,
            detail: "/tmp/.cache/sync, sending to 198.51.100.23",
        });
        let line = format!(
            "{} port {PREVIEW_PORT}: 198.51.100.23 started /tmp/.cache/sync, no password asked",
            self.clock()
        );
        remember(&mut self.auth_log, line);
        pid
    }

    fn stop(&mut self, name: &str) {
        self.processes.retain(|process| process.name != name);
        if name == INTRUDER && self.is_port_open(PREVIEW_PORT) {
            self.returns_at = Some(self.ticks + RETURN_TICKS);
        }
    }

    fn set_port(&mut self, number: u16, is_open: bool) {
        if let Some(port) = self.ports.iter_mut().find(|port| port.number == number) {
            port.is_open = is_open;
        }
        if number == PREVIEW_PORT {
            let is_gone = !self.is_running(INTRUDER);
            self.returns_at = (is_open && is_gone).then_some(self.ticks + RETURN_TICKS);
        }
    }

    fn is_running(&self, name: &str) -> bool {
        self.processes.iter().any(|process| process.name == name)
    }

    fn is_port_open(&self, number: u16) -> bool {
        self.ports
            .iter()
            .any(|port| port.number == number && port.is_open)
    }

    fn are_services_up(&self) -> bool {
        SERVICES.iter().all(|service| self.is_running(service.name))
    }

    fn are_passwords_safe(&self) -> bool {
        self.recent.iter().map(|c| c.guesses_in).sum::<u32>() <= HARMLESS_GUESSES
    }

    fn is_clean(&self) -> bool {
        !self.is_running(INTRUDER)
    }

    fn is_shop_open(&self) -> bool {
        let mut recent = self.recent.iter().take(OPEN_WINDOW);
        self.is_port_open(SHOP_PORT)
            && self.are_services_up()
            && recent.all(|count| count.turned_away == 0)
    }

    fn clock(&self) -> String {
        let (hours, minutes) = (self.now / 3600 % 24, self.now / 60 % 60);
        format!("{hours:02}:{minutes:02}:{:02}", self.now % 60)
    }

    /// Commands worth trying now. Looking comes first: a fix is only
    /// suggested once the player has seen what it is for.
    fn suggestions(&self) -> Vec<String> {
        let mut list = Vec::new();
        if !self.is_port_open(SHOP_PORT) {
            list.push(format!("open {SHOP_PORT}"));
        }
        for service in &SERVICES {
            if !self.is_running(service.name) {
                list.push(format!("start {}", service.name));
            }
        }
        for rule in self.firewall.rules() {
            if let Rule::Block(range) = rule
                && !self.is_shop_open()
                && (range.contains(NEIGHBOUR) || range.contains(OFFICE))
            {
                list.push(format!("unblock {range}"));
            }
        }

        let limit = self.firewall.limit_for(LOGIN);
        let is_limit_wrong = limit.is_some_and(|limit| !(3..=HARMLESS_GUESSES).contains(&limit));
        if !self.seen.log {
            list.push(format!("tail {}", shell::ACCESS_LOG));
        } else if is_limit_wrong || (limit.is_none() && self.attacker.has_moved) {
            list.push(format!("limit {LOGIN} 5/min"));
        } else if limit.is_none() && !self.firewall.is_blocked(self.attacker.address) {
            list.push(format!("block {}", self.attacker.address));
        }

        let intruder = self.processes.iter().find(|p| p.name == INTRUDER);
        if !self.seen.processes {
            list.push("ps".to_owned());
        } else if let Some(process) = intruder {
            list.push(format!("kill {}", process.pid));
        }
        if !self.seen.ports {
            list.push("ports".to_owned());
        } else if self.is_port_open(PREVIEW_PORT) {
            list.push(format!("close {PREVIEW_PORT}"));
        }
        if self.firewall.rules().is_empty() {
            list.push("help".to_owned());
        } else {
            list.push("rules".to_owned());
        }
        list.truncate(4);
        list
    }
}

fn remember(log: &mut VecDeque<String>, line: String) {
    if log.len() == LOG_LINES {
        log.pop_front();
    }
    log.push_back(line);
}

#[cfg(test)]
mod tests {
    use super::*;

    fn play(commands: &[&str], ticks: u32) -> Machine {
        let mut machine = Machine::new(7);
        for command in commands {
            machine.run(command);
        }
        for _ in 0..ticks {
            machine.tick();
        }
        machine
    }

    #[test]
    fn it_starts_open_and_under_attack() {
        let status = Machine::new(1).status();
        assert!(status.shop_open && !status.passwords_safe && !status.server_clean);
    }

    #[test]
    fn doing_nothing_never_ends_it() {
        assert!(!play(&[], 500).is_over);
    }

    #[test]
    fn a_limit_a_closed_port_and_a_stopped_process_end_it() {
        let commands = ["limit /login 5/min", "close 8081", "kill sync"];
        let machine = play(&commands, 30);
        assert!(machine.is_over);
        assert_eq!(machine.totals.turned_away, 0);
    }

    #[test]
    fn blocking_one_address_only_moves_the_attack() {
        let commands = ["block 203.0.113.7", "close 8081", "kill sync"];
        let machine = play(&commands, 60);
        assert!(!machine.is_over && machine.attacker.has_moved);
    }

    #[test]
    fn chasing_every_new_address_does_not_end_it() {
        let mut machine = play(&["close 8081", "kill sync"], 0);
        for _ in 0..200 {
            machine.run(&format!("block {}", machine.attacker.address));
            machine.tick();
        }
        assert_eq!(
            (machine.firewall.rules().len(), machine.is_over),
            (20, false)
        );
    }

    #[test]
    fn blocking_the_whole_range_locks_a_customer_out() {
        let commands = ["block 203.0.113.0/24", "close 8081", "kill sync"];
        let machine = play(&commands, 60);
        assert!(!machine.is_over && machine.totals.turned_away > 0);
    }

    #[test]
    fn a_limit_that_is_too_strict_locks_the_office_out() {
        let commands = ["limit /login 1/min", "close 8081", "kill sync"];
        let machine = play(&commands, 60);
        assert!(!machine.is_over && machine.totals.turned_away > 0);
    }

    #[test]
    fn the_intruder_returns_while_the_port_is_open() {
        let machine = play(&["limit /login 5/min", "kill sync"], 60);
        assert!(!machine.is_over && machine.is_running(INTRUDER));
    }

    #[test]
    fn a_shop_that_was_switched_off_can_be_started_again() {
        let mut machine = play(&["kill shop", "close 443"], 3);
        assert!(!machine.is_shop_open());
        machine.run("start shop");
        machine.run("open 443");
        for _ in 0..OPEN_WINDOW {
            machine.tick();
        }
        assert!(machine.is_shop_open());
    }

    /// The buttons are how it is played on a phone, so they have to be enough
    #[test]
    fn following_the_suggestions_ends_it() {
        for seed in 0..50 {
            let mut machine = Machine::new(seed);
            for _ in 0..80 {
                let next = machine.suggestions().remove(0);
                machine.run(&next);
                machine.tick();
                machine.tick();
            }
            assert!(machine.is_over, "seed {seed}");
        }
    }

    #[test]
    fn nothing_typed_can_break_it() {
        let words = [
            "block",
            "limit",
            "cat",
            "tail",
            "-n",
            "-",
            "|",
            "grep",
            "é",
            "'",
            "\"",
            "/",
            "..",
            "/login",
            "5/min",
            "99999999999",
            "0",
            "kill",
            "ls",
            "-a",
            "~",
            "🛒",
            "cd",
            "sudo",
            "203.0.113.0/0",
            "close",
            "head",
            "wc",
            "unblock",
            "unlimit",
            "start",
            "open",
            "\\",
        ];
        let mut machine = Machine::new(3);
        let mut random = Random(99);
        for _ in 0..20_000 {
            let line: Vec<_> = (0..random.below(6)).map(|_| random.pick(&words)).collect();
            let glue = random.pick(&["", " "]);
            machine.run(&line.join(glue));
            machine.tick();
        }
    }
}
