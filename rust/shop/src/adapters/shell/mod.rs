//! The commands of the simulated server. It turns lines into calls to the
//! `Server` port, and the answers into text.

mod files;
mod parse;
pub mod view;
mod words;

use crate::domain::firewall::Rule;
use crate::domain::host::{PortError, StartError};
use crate::ports::inbound::Server;
use files::{ACCESS_LOG, AUTH_LOG, HOME, children, resolve};
use view::{Reply, Status, Tick};

const MAX_LINE: usize = 200;
const DEFAULT_LINES: usize = 10;

const HELP: &str = "\
Look around
  ls, cd, cat, tail, head    files; the logs are in /var/log
  grep WORD FILE             lines that contain a word
  ps                         what is running
  ports                      which doors are open
Act
  block ADDRESS              refuse an address, or a range like 192.0.2.0/24
  limit PATH N/min           at most N requests a minute from each address
  unblock, unlimit, rules    undo a rule, or list them
  kill PID, start NAME       stop or start a program
  close PORT, open PORT      close or open a door";

type Output = Result<Vec<String>, String>;

pub struct Shell<S> {
    server: S,
    folder: String,
    /// How many the player has given
    commands: u32,
}

impl<S: Server> Shell<S> {
    pub fn new(server: S) -> Self {
        Self {
            server,
            folder: HOME.to_owned(),
            commands: 0,
        }
    }

    pub fn status(&self) -> Status {
        Status::new(&self.server.status(), self.commands)
    }

    pub fn tick(&mut self) -> Tick {
        Tick::new(&self.server.tick(), self.commands)
    }

    pub fn run(&mut self, line: &str) -> Reply {
        let is_clear = line.trim() == "clear";
        let output = if line.chars().count() > MAX_LINE {
            Err("That line is too long for this small machine.".to_owned())
        } else if is_clear {
            Ok(Vec::new())
        } else {
            self.pipeline(line)
        };
        let is_error = output.is_err();
        Reply {
            lines: output.unwrap_or_else(|message| vec![message]),
            is_error,
            is_clear,
            folder: self.folder.replacen(HOME, "~", 1),
            status: self.status(),
        }
    }

    fn pipeline(&mut self, line: &str) -> Output {
        let stages = parse::split(line)?;
        if stages.len() == 1 && stages[0].is_empty() {
            return Ok(Vec::new());
        }
        self.commands += 1;
        let mut input = None;
        for words in &stages {
            let words: Vec<_> = words.iter().map(String::as_str).collect();
            input = Some(self.command(&words, input)?);
        }
        Ok(input.unwrap_or_default())
    }

    fn command(&mut self, words: &[&str], input: Option<Vec<String>>) -> Output {
        let Some((&name, args)) = words.split_first() else {
            return Err("There is nothing on one side of the |.".to_owned());
        };
        match (name, args) {
            ("help", _) => Ok(text(HELP)),
            ("pwd", _) => Ok(vec![self.folder.clone()]),
            ("whoami", _) => Ok(vec!["guest, and in charge for now".to_owned()]),
            ("echo", _) => Ok(vec![args.join(" ")]),
            ("ls", _) => self.list(args),
            ("cd", _) => self.change_folder(args.first().copied().unwrap_or("~")),
            ("cat", _) => self.read(args, input),
            ("head" | "tail", _) => self.part(name, args, input),
            ("grep", _) => self.search(args, input),
            ("wc", _) => {
                let files: Vec<_> = args.iter().copied().filter(|arg| *arg != "-l").collect();
                Ok(vec![self.read(&files, input)?.len().to_string()])
            }
            ("ps" | "top", _) => Ok(self.list_processes()),
            ("ports" | "netstat" | "ss", _) => Ok(self.list_ports()),
            ("rules", _) => Ok(self.list_rules()),
            ("kill", [.., target]) => self.kill(target),
            ("start", [name]) => self.start(name),
            ("close", [port]) => self.change_port(port, false),
            ("open", [port]) => self.change_port(port, true),
            ("block", [range]) => {
                let rule = Rule::Block(parse::range(range)?);
                self.add_rule(rule)
            }
            ("unblock", [range]) => {
                let range = parse::range(range)?;
                removed(self.server.remove_block(range))
            }
            ("limit", [path, amount]) => {
                let rule = parse::limit(path, amount)?;
                self.add_rule(rule)
            }
            ("unlimit", [path]) => removed(self.server.remove_limit(path)),
            ("sudo", [_, ..]) => self.command(args, input),
            ("rm", _) => Err("Nothing gets deleted here. You may need it as evidence.".to_owned()),
            ("exit" | "logout", _) => Err("The shop still needs you.".to_owned()),
            ("kill", _) => Err("Which one? For example: kill 340".to_owned()),
            ("start", _) => Err("Which one? For example: start shop".to_owned()),
            ("close" | "open", _) => Err(format!("Which port? For example: {name} 443")),
            ("block" | "unblock", _) => {
                Err(format!("Which address? For example: {name} 192.0.2.99"))
            }
            ("limit", _) => Err("For example: limit /cart 30/min".to_owned()),
            ("unlimit", _) => Err("For example: unlimit /cart".to_owned()),
            _ => Err(format!("{name}: this machine doesn't know that. Try help.")),
        }
    }

    /// The lines of a file, or `None` if there is no such file.
    fn open_file(&mut self, path: &str) -> Option<Vec<String>> {
        match path {
            ACCESS_LOG => Some(self.server.access_log().iter().map(words::access).collect()),
            AUTH_LOG => Some(
                self.server
                    .break_ins()
                    .iter()
                    .map(words::break_in)
                    .collect(),
            ),
            _ => files::fixed(path).map(text),
        }
    }

    fn list(&self, args: &[&str]) -> Output {
        let (flags, paths): (Vec<&str>, Vec<&str>) =
            args.iter().partition(|arg| arg.starts_with('-'));
        let shows_hidden = flags.iter().any(|flag| flag.contains('a'));
        let path = resolve(&self.folder, paths.first().copied().unwrap_or("."));
        if files::is_file(&path) {
            return Ok(vec![path]);
        }
        let Some(mut names) = children(&path) else {
            return Err(format!("{path}: there is nothing there."));
        };
        let has_hidden = names.iter().any(|name| name.starts_with('.'));
        names.retain(|name| shows_hidden || !name.starts_with('.'));
        if names.is_empty() && has_hidden {
            names.push("Nothing to see, except hidden files. Try ls -a.".to_owned());
        }
        Ok(names)
    }

    fn change_folder(&mut self, path: &str) -> Output {
        let path = resolve(&self.folder, path);
        if children(&path).is_none() {
            return Err(format!("{path}: that is not a folder."));
        }
        self.folder = path;
        Ok(Vec::new())
    }

    fn read(&mut self, paths: &[&str], input: Option<Vec<String>>) -> Output {
        if paths.is_empty() {
            return input.ok_or_else(|| "Which file? For example: cat notes.txt".to_owned());
        }
        let mut lines = Vec::new();
        for path in paths {
            let path = resolve(&self.folder, path);
            match self.open_file(&path) {
                Some(file) => lines.extend(file),
                None if children(&path).is_some() => {
                    return Err(format!("{path} is a folder. Try ls {path}"));
                }
                None => return Err(format!("{path}: there is no such file.")),
            }
        }
        Ok(lines)
    }

    /// `head` and `tail`, with `-n 5`, `-n5` or `-5`.
    fn part(&mut self, name: &str, args: &[&str], input: Option<Vec<String>>) -> Output {
        let mut count = DEFAULT_LINES;
        let mut paths = Vec::new();
        let mut args = args.iter();
        while let Some(arg) = args.next() {
            let amount = match arg.strip_prefix('-') {
                Some("n") => args.next().copied().unwrap_or_default(),
                // There is always something new here, so following is implied
                Some("f") => continue,
                Some(flag) => flag.strip_prefix('n').unwrap_or(flag),
                None => {
                    paths.push(*arg);
                    continue;
                }
            };
            count = amount
                .parse()
                .map_err(|_| format!("For example: {name} -n 20 {ACCESS_LOG}"))?;
        }
        let mut lines = self.read(&paths, input)?;
        if name == "tail" {
            lines.drain(..lines.len().saturating_sub(count));
        } else {
            lines.truncate(count);
        }
        Ok(lines)
    }

    fn search(&mut self, args: &[&str], input: Option<Vec<String>>) -> Output {
        let args: Vec<_> = args
            .iter()
            .copied()
            .filter(|arg| !matches!(*arg, "-i" | "-n" | "-r"))
            .collect();
        let Some((word, paths)) = args.split_first() else {
            return Err(format!("For example: grep login {ACCESS_LOG}"));
        };
        let word = word.to_lowercase();
        let mut lines = self.read(paths, input)?;
        lines.retain(|line| line.to_lowercase().contains(&word));
        Ok(lines)
    }

    fn list_processes(&mut self) -> Vec<String> {
        let mut lines = vec![format!("{:<6}{:<6}{:<10}DETAIL", "PID", "USER", "NAME")];
        lines.extend(self.server.processes().iter().map(|process| {
            let (pid, user, name) = (process.pid, process.user, process.name);
            format!("{pid:<6}{user:<6}{name:<10}{}", process.detail)
        }));
        lines
    }

    fn list_ports(&mut self) -> Vec<String> {
        let mut lines = vec![format!("{:<6}{:<8}DETAIL", "PORT", "STATE")];
        lines.extend(self.server.ports().iter().map(|port| {
            let state = if port.is_open { "open" } else { "closed" };
            format!("{:<6}{state:<8}{}", port.number, port.detail)
        }));
        lines
    }

    fn list_rules(&self) -> Vec<String> {
        let rules = self.server.rules();
        if rules.is_empty() {
            return vec!["No rules. Everything is allowed.".to_owned()];
        }
        rules.iter().map(Rule::to_string).collect()
    }

    fn kill(&mut self, target: &str) -> Output {
        match self.server.stop(target) {
            Some(name) => Ok(vec![format!("Stopped {name}.")]),
            None => Err(format!("{target} is not running. See ps.")),
        }
    }

    fn start(&mut self, name: &str) -> Output {
        match self.server.start(name) {
            Ok(()) => Ok(vec![format!("Started {name}.")]),
            Err(StartError::AlreadyRunning) => Err(format!("{name} is already running.")),
            Err(StartError::UnknownService) => {
                Err("You can start web, shop and database.".to_owned())
            }
        }
    }

    fn change_port(&mut self, text: &str, is_open: bool) -> Output {
        let unknown = || format!("Nothing uses port {text}. See ports.");
        let number = text.parse().map_err(|_| unknown())?;
        let state = if is_open { "open" } else { "closed" };
        match self.server.set_port(number, is_open) {
            Ok(()) => Ok(vec![format!("Port {number} is {state}.")]),
            Err(PortError::Unknown) => Err(unknown()),
            Err(PortError::OwnConnection) => {
                Err("That is your own connection. You would lock yourself out.".to_owned())
            }
            Err(PortError::Unchanged) => Err(format!("Port {number} is already {state}.")),
        }
    }

    fn add_rule(&mut self, rule: Rule) -> Output {
        let line = format!("Added: {rule}");
        match self.server.add_rule(rule) {
            Ok(()) => Ok(vec![line]),
            Err(error) => Err(words::rule_error(&error)),
        }
    }
}

fn removed(was_there: bool) -> Output {
    if was_there {
        Ok(vec!["Rule removed.".to_owned()])
    } else {
        Err("There is no such rule. See rules.".to_owned())
    }
}

fn text(content: &str) -> Vec<String> {
    content.lines().map(str::to_owned).collect()
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::adapters::split_mix::SplitMix;
    use crate::boot;
    use crate::ports::outbound::Chance;

    fn run(lines: &[&str]) -> Reply {
        let mut machine = boot(7);
        let mut replies: Vec<_> = lines.iter().map(|line| machine.run(line)).collect();
        replies.pop().unwrap()
    }

    #[test]
    fn files_and_folders_can_be_found() {
        assert_eq!(run(&["ls"]).lines, ["notes.txt"]);
        assert_eq!(run(&["ls /"]).lines, ["etc/", "home/", "tmp/", "var/"]);
        assert_eq!(
            run(&["cd /var/log", "ls"]).lines,
            ["access.log", "auth.log"]
        );
        assert_eq!(run(&["cd ../../../..", "pwd"]).lines, ["/"]);
        assert_eq!(run(&["ls -a /tmp"]).lines, [".cache/"]);
        assert!(run(&["cd /nowhere"]).is_error);
        assert!(run(&["cat /var"]).is_error);
    }

    #[test]
    fn the_log_can_be_searched_and_counted() {
        let attacks = run(&["cat /var/log/access.log | grep 203.0.113.7 | tail -3"]);
        assert_eq!(attacks.lines.len(), 3);
        assert!(attacks.lines.iter().all(|line| line.contains("/login 401")));
        let count = run(&["grep '/login 401' /var/log/access.log | wc -l"]);
        assert_eq!(count.lines, ["28"]);
    }

    #[test]
    fn mistakes_get_an_explanation() {
        for line in [
            "block me",
            "limit login 5",
            "limit /login many",
            "kill 9",
            "close 22",
            "| |",
            "cat",
            "tail -n x",
            "grep",
            "cat 'notes.txt",
            "vim",
        ] {
            let reply = run(&[line]);
            assert!(reply.is_error && !reply.lines[0].is_empty(), "{line}");
        }
        assert!(run(&[&"a".repeat(MAX_LINE + 1)]).is_error);
        assert!(run(&["   "]).lines.is_empty());
    }

    /// The buttons are how it is played on a phone, so they have to be enough
    #[test]
    fn following_the_suggestions_ends_it() {
        for seed in 0..50 {
            let mut machine = boot(seed);
            for _ in 0..80 {
                let next = machine.status().suggestions.remove(0);
                machine.run(&next);
                machine.tick();
                machine.tick();
            }
            assert!(machine.status().is_over, "seed {seed}");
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
        let mut machine = boot(3);
        let mut random = SplitMix::new(99);
        for _ in 0..20_000 {
            let line: Vec<_> = (0..random.below(6)).map(|_| random.pick(&words)).collect();
            let glue = random.pick(&["", " "]);
            machine.run(&line.join(glue));
            machine.tick();
        }
    }
}
