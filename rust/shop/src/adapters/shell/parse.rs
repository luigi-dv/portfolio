//! Reads what the player typed.

use crate::domain::firewall::{Range, Rule};

pub fn range(text: &str) -> Result<Range, String> {
    Range::parse(text).ok_or_else(|| format!("{text} is not an address. They look like 192.0.2.99"))
}

pub fn limit(path: &str, amount: &str) -> Result<Rule, String> {
    let number = amount.strip_suffix("/min").unwrap_or(amount).parse();
    match number {
        Ok(per_minute) if path.starts_with('/') => Ok(Rule::Limit {
            path: path.to_owned(),
            per_minute,
        }),
        _ => Err("A limit needs a path and a number: limit /cart 30/min".to_owned()),
    }
}

/// Words of each stage between pipes. Quotes keep words together.
pub fn split(line: &str) -> Result<Vec<Vec<String>>, String> {
    let mut stages = vec![Vec::new()];
    let mut word: Option<String> = None;
    let mut quote = None;
    for letter in line.chars() {
        match quote {
            Some(open) if letter == open => quote = None,
            Some(_) => word.get_or_insert_default().push(letter),
            None if letter == '\'' || letter == '"' => {
                quote = Some(letter);
                word.get_or_insert_default();
            }
            None if letter == '|' || letter.is_whitespace() => {
                if let Some(stage) = stages.last_mut() {
                    stage.extend(word.take());
                }
                if letter == '|' {
                    stages.push(Vec::new());
                }
            }
            None => word.get_or_insert_default().push(letter),
        }
    }
    if quote.is_some() {
        return Err("A quote is still open.".to_owned());
    }
    if let Some(stage) = stages.last_mut() {
        stage.extend(word);
    }
    Ok(stages)
}
