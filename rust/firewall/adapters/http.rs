//! `/api/firewall`: GET deals a round, POST scores one. It keeps no data, so
//! there is nothing here to steal; the limits below are about not wasting
//! time on requests that cannot be a game.

use http_body_util::{BodyExt, Limited};
use serde::{Deserialize, Serialize};
use serde_json::json;
use vercel_runtime::{Error, Request, Response, ResponseBody};

use crate::domain::{Card, Decision, Score, Verdict};
use crate::ports::inbound::{Hand, PlayFirewall};

/// A finished round is about 150 bytes
const MAX_BODY_BYTES: usize = 1024;

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct AnswersBody {
    seed: u32,
    decisions: Vec<DecisionBody>,
}

#[derive(Deserialize)]
#[serde(rename_all = "lowercase")]
enum DecisionBody {
    Allow,
    Block,
    Missed,
}

#[derive(Serialize)]
struct RoundBody {
    seed: u32,
    cards: Vec<CardBody>,
}

#[derive(Serialize)]
struct CardBody {
    request: &'static str,
    clue: &'static str,
}

#[derive(Serialize)]
struct ScoreBody {
    attacks: usize,
    stopped: usize,
    visitors: usize,
    welcomed: usize,
    verdicts: Vec<VerdictBody>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct VerdictBody {
    is_attack: bool,
    is_correct: bool,
    reason: &'static str,
}

impl From<DecisionBody> for Decision {
    fn from(body: DecisionBody) -> Self {
        match body {
            DecisionBody::Allow => Self::Allow,
            DecisionBody::Block => Self::Block,
            DecisionBody::Missed => Self::Missed,
        }
    }
}

impl From<Hand> for RoundBody {
    fn from(Hand { cards, seed }: Hand) -> Self {
        let cards = cards
            .into_iter()
            .map(|Card { request, clue }| CardBody { request, clue })
            .collect();
        Self { seed, cards }
    }
}

impl From<Score> for ScoreBody {
    fn from(score: Score) -> Self {
        Self {
            attacks: score.attacks,
            stopped: score.stopped,
            visitors: score.visitors,
            welcomed: score.welcomed,
            verdicts: score.verdicts.into_iter().map(Into::into).collect(),
        }
    }
}

impl From<Verdict> for VerdictBody {
    fn from(verdict: Verdict) -> Self {
        Self {
            is_attack: verdict.is_attack,
            is_correct: verdict.is_correct,
            reason: verdict.reason,
        }
    }
}

pub async fn handle(
    game: &impl PlayFirewall,
    request: Request,
) -> Result<Response<ResponseBody>, Error> {
    let (head, body) = request.into_parts();
    let content_type = head
        .headers
        .get("content-type")
        .and_then(|value| value.to_str().ok());
    respond(game, head.method.as_str(), content_type, body).await
}

async fn respond<B>(
    game: &impl PlayFirewall,
    method: &str,
    content_type: Option<&str>,
    body: B,
) -> Result<Response<ResponseBody>, Error>
where
    B: BodyExt,
    B::Error: Into<Error>,
{
    match method {
        "GET" => reply(200, &RoundBody::from(game.deal()?)),
        "POST" => score_round(game, content_type, body).await,
        _ => refuse(405, "Use GET for a new round and POST to score it."),
    }
}

async fn score_round<B>(
    game: &impl PlayFirewall,
    content_type: Option<&str>,
    body: B,
) -> Result<Response<ResponseBody>, Error>
where
    B: BodyExt,
    B::Error: Into<Error>,
{
    if !content_type.is_some_and(|value| value.starts_with("application/json")) {
        return refuse(415, "Send JSON.");
    }
    let Ok(body) = Limited::new(body, MAX_BODY_BYTES).collect().await else {
        return refuse(413, "That is too long to be a round.");
    };
    // What was wrong stays vague on purpose: the game never sends a bad round
    let score = serde_json::from_slice::<AnswersBody>(&body.to_bytes())
        .ok()
        .and_then(|answers| {
            let decisions: Vec<_> = answers.decisions.into_iter().map(Into::into).collect();
            game.score(answers.seed, &decisions)
        });
    match score {
        Some(score) => reply(200, &ScoreBody::from(score)),
        None => refuse(400, "That is not a finished round."),
    }
}

fn refuse(status: u16, message: &str) -> Result<Response<ResponseBody>, Error> {
    reply(status, &json!({ "error": message }))
}

fn reply(status: u16, body: &impl Serialize) -> Result<Response<ResponseBody>, Error> {
    let mut response = Response::builder()
        .status(status)
        .header("content-type", "application/json; charset=utf-8")
        .header("cache-control", "no-store")
        .header("x-content-type-options", "nosniff");
    if status == 405 {
        response = response.header("allow", "GET, POST");
    }
    Ok(response.body(ResponseBody::from(serde_json::to_string(body)?))?)
}

#[cfg(test)]
mod tests {
    use http_body_util::Full;

    use super::*;
    use crate::domain::ROUND_LENGTH;
    use crate::ports::outbound::SeedUnavailable;

    /// Stands in for the real game: this file is only about HTTP
    struct FakeGame;

    impl PlayFirewall for FakeGame {
        fn deal(&self) -> Result<Hand, SeedUnavailable> {
            let (request, clue) = ("GET /", "clue");
            let cards = vec![Card { request, clue }];
            Ok(Hand { seed: 9, cards })
        }

        fn score(&self, seed: u32, decisions: &[Decision]) -> Option<Score> {
            (seed == 9 && decisions.len() == ROUND_LENGTH).then(|| Score {
                attacks: 1,
                stopped: 1,
                visitors: 0,
                welcomed: 0,
                verdicts: vec![Verdict {
                    is_attack: true,
                    is_correct: true,
                    reason: "reason",
                }],
            })
        }
    }

    async fn send(method: &str, content_type: Option<&str>, body: String) -> (u16, String) {
        let body = Full::new(std::io::Cursor::new(body));
        let response = respond(&FakeGame, method, content_type, body)
            .await
            .unwrap();
        let status = response.status().as_u16();
        let bytes = response.into_body().0.collect().await.unwrap().to_bytes();
        (status, String::from_utf8(bytes.to_vec()).unwrap())
    }

    #[tokio::test]
    async fn a_card_does_not_give_the_answer_away() {
        let (status, body) = send("GET", None, String::new()).await;
        assert_eq!(status, 200);
        assert_eq!(
            body,
            r#"{"seed":9,"cards":[{"request":"GET /","clue":"clue"}]}"#
        );
    }

    #[tokio::test]
    async fn a_finished_round_is_scored() {
        let decisions = vec!["block"; ROUND_LENGTH];
        let body = json!({ "seed": 9, "decisions": decisions }).to_string();
        let (status, body) = send("POST", Some("application/json"), body).await;
        assert_eq!(status, 200);
        assert_eq!(
            body,
            r#"{"attacks":1,"stopped":1,"visitors":0,"welcomed":0,"verdicts":[{"isAttack":true,"isCorrect":true,"reason":"reason"}]}"#
        );
    }

    #[tokio::test]
    async fn anything_else_is_refused() {
        let json = Some("application/json");
        for (method, content_type, body, expected) in [
            ("DELETE", None, "", 405),
            ("POST", None, "{}", 415),
            ("POST", Some("text/plain"), "{}", 415),
            ("POST", json, "{}", 400),
            ("POST", json, r#"{"seed":9,"decisions":["allow"]}"#, 400),
            ("POST", json, r#"{"seed":9,"decisions":[],"x":1}"#, 400),
        ] {
            let (status, _) = send(method, content_type, body.to_owned()).await;
            assert_eq!(status, expected, "{method} {body}");
        }
        let long = " ".repeat(MAX_BODY_BYTES + 1);
        assert_eq!(send("POST", json, long).await.0, 413);
    }
}
