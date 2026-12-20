use crate::api_context::ApiContext;
use axum::{
    extract::{Path, State},
    Extension, Json,
};
use lib_api::error::api_error::ApiError;
use lib_types::shared::user::RequestUser;
use serde::{Deserialize, Serialize};
use sqlx::types::Json as DbJson;
use std::collections::{BTreeMap, HashSet};
use std::sync::LazyLock;
use uuid::Uuid;

#[derive(Deserialize, Serialize, Clone)]
pub struct Word {
    word: String,
    reading: String,
    #[serde(default)]
    meaning: String,
}

#[derive(Deserialize, Serialize)]
pub struct List {
    name: String,
    public: bool,
    words: Vec<Word>,
}

#[derive(Serialize, sqlx::FromRow)]
pub struct Summary {
    id: Uuid,
    name: String,
    public: bool,
    mine: bool,
    count: i32,
}

static BUILTINS: LazyLock<Vec<List>> = LazyLock::new(builtin_lists);

#[derive(Serialize)]
pub struct BuiltinSummary {
    name: &'static str,
    count: usize,
}

pub async fn builtins() -> Json<Vec<BuiltinSummary>> {
    Json(
        BUILTINS
            .iter()
            .map(|list| BuiltinSummary {
                name: &list.name,
                count: list.words.len(),
            })
            .collect(),
    )
}

pub async fn read_builtin(Path(name): Path<String>) -> Result<Json<&'static [Word]>, ApiError> {
    let list = BUILTINS
        .iter()
        .find(|list| list.name == name)
        .ok_or_else(ApiError::not_found)?;
    Ok(Json(&list.words))
}

fn builtin_lists() -> Vec<List> {
    #[derive(Deserialize)]
    struct Entry {
        z: String,
        e: String,
    }
    let entries: BTreeMap<String, Entry> = serde_json::from_str(include_str!(
        "../../../../web/learn-chinese/src/util/characters/hsk1.json"
    ))
    .expect("Invalid HSK vocabulary");
    let words: Vec<_> = entries
        .into_iter()
        .map(|(word, entry)| Word {
            word,
            reading: entry.z,
            meaning: entry.e,
        })
        .collect();
    let group = |name: &str, keys: &str| List {
        name: name.into(),
        public: true,
        words: keys
            .split_whitespace()
            .map(|key| words.iter().find(|w| w.word == key).unwrap().clone())
            .collect(),
    };
    let tocfl = |name: &str, data: &str| List {
        name: name.into(),
        public: true,
        words: serde_json::from_str(data).expect("Invalid TOCFL vocabulary"),
    };
    vec![
        tocfl(
            "TOCFL Novice 1",
            include_str!("../../data/tocfl-novice-1.json"),
        ),
        tocfl(
            "TOCFL Novice 2",
            include_str!("../../data/tocfl-novice-2.json"),
        ),
        tocfl(
            "TOCFL Level 1",
            include_str!("../../data/tocfl-level-1.json"),
        ),
        tocfl(
            "TOCFL Level 2",
            include_str!("../../data/tocfl-level-2.json"),
        ),
        tocfl(
            "TOCFL Level 3",
            include_str!("../../data/tocfl-level-3.json"),
        ),
        tocfl(
            "TOCFL Level 4",
            include_str!("../../data/tocfl-level-4.json"),
        ),
        tocfl(
            "TOCFL Level 5",
            include_str!("../../data/tocfl-level-5.json"),
        ),
        group("Numbers", "一 二 三 四 五 六 七 八 九 十"),
        group("Food & drink", "茶 水 米飯 菜 蘋果 水果 吃 喝 杯子 飯店"),
        group(
            "Family & friends",
            "爸爸 媽媽 女兒 兒子 朋友 同學 老師 我們 他 她",
        ),
        List {
            name: "HSK 1".into(),
            public: true,
            words,
        },
    ]
}

#[test]
fn builtins_can_be_copied() {
    for list in BUILTINS.iter() {
        assert!(validate(list).is_ok(), "Invalid list {}", list.name);
        assert!(list.words.iter().all(|w| !w.meaning.is_empty()));
    }
}

fn owner(user: RequestUser) -> Result<Uuid, ApiError> {
    user.user_id.ok_or_else(ApiError::unauthorized)
}

fn db_error(error: sqlx::Error) -> ApiError {
    tracing::error!(%error, "Word list query failed");
    ApiError::internal_error()
}

fn validate(list: &List) -> Result<(), ApiError> {
    let mut seen = HashSet::new();
    if list.name.trim().is_empty()
        || list.name.chars().count() > 80
        || !(1..=3000).contains(&list.words.len())
    {
        return Err(ApiError::bad_request());
    }
    for item in &list.words {
        let valid = item.reading.split(' ').all(|s| {
            let body = s
                .strip_prefix('˙')
                .or_else(|| s.strip_suffix(['ˊ', 'ˇ', 'ˋ']))
                .unwrap_or(s);
            (1..=3).contains(&body.chars().count())
                && body.chars().all(|c| ('ㄅ'..='ㄩ').contains(&c))
        });
        if !valid
            || item.word.trim().is_empty()
            || item.word.trim() != item.word
            || item.word.chars().count() > 32
            || item.reading.chars().count() > 160
            || item.meaning.chars().count() > 200
            || !seen.insert(&item.word)
        {
            return Err(ApiError::bad_request());
        }
    }
    Ok(())
}

pub async fn index(
    State(ctx): State<ApiContext>,
    Extension(user): Extension<RequestUser>,
) -> Result<Json<Vec<Summary>>, ApiError> {
    sqlx::query_as(
        "SELECT id,name,public,owner_id=$1 AS mine,jsonb_array_length(words) AS count
        FROM word_lists WHERE owner_id=$1 OR public ORDER BY mine DESC,name,id",
    )
    .bind(owner(user)?)
    .fetch_all(&ctx.repo.db)
    .await
    .map(Json)
    .map_err(db_error)
}

pub async fn read(
    Path(id): Path<Uuid>,
    State(ctx): State<ApiContext>,
    Extension(user): Extension<RequestUser>,
) -> Result<Json<Vec<Word>>, ApiError> {
    let words: DbJson<Vec<Word>> =
        sqlx::query_scalar("SELECT words FROM word_lists WHERE id=$1 AND (owner_id=$2 OR public)")
            .bind(id)
            .bind(owner(user)?)
            .fetch_optional(&ctx.repo.db)
            .await
            .map_err(db_error)?
            .ok_or_else(ApiError::not_found)?;
    Ok(Json(words.0))
}

pub async fn create(
    State(ctx): State<ApiContext>,
    Extension(user): Extension<RequestUser>,
    Json(list): Json<List>,
) -> Result<Json<Uuid>, ApiError> {
    validate(&list)?;
    sqlx::query_scalar(
        "INSERT INTO word_lists(owner_id,name,public,words) VALUES ($1,$2,$3,$4) RETURNING id",
    )
    .bind(owner(user)?)
    .bind(list.name.trim())
    .bind(list.public)
    .bind(DbJson(list.words))
    .fetch_one(&ctx.repo.db)
    .await
    .map(Json)
    .map_err(db_error)
}

pub async fn update(
    Path(id): Path<Uuid>,
    State(ctx): State<ApiContext>,
    Extension(user): Extension<RequestUser>,
    Json(list): Json<List>,
) -> Result<Json<Uuid>, ApiError> {
    validate(&list)?;
    sqlx::query_scalar(
        "UPDATE word_lists SET name=$3,public=$4,words=$5 WHERE id=$1 AND owner_id=$2 RETURNING id",
    )
    .bind(id)
    .bind(owner(user)?)
    .bind(list.name.trim())
    .bind(list.public)
    .bind(DbJson(list.words))
    .fetch_optional(&ctx.repo.db)
    .await
    .map_err(db_error)?
    .map(Json)
    .ok_or_else(ApiError::not_found)
}

pub async fn remove(
    Path(id): Path<Uuid>,
    State(ctx): State<ApiContext>,
    Extension(user): Extension<RequestUser>,
) -> Result<Json<Uuid>, ApiError> {
    sqlx::query_scalar("DELETE FROM word_lists WHERE id=$1 AND owner_id=$2 RETURNING id")
        .bind(id)
        .bind(owner(user)?)
        .fetch_optional(&ctx.repo.db)
        .await
        .map_err(db_error)?
        .map(Json)
        .ok_or_else(ApiError::not_found)
}
