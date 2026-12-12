use serde::{Deserialize, Serialize};
use time::OffsetDateTime;
use uuid::Uuid;

#[derive(Debug, Deserialize, Serialize, sqlx::Type)]
pub struct TtsCacheEntity {
    pub id: Uuid,
    pub cache_key: String,
    pub text_content: String,
    pub language: String,
    pub voice_name: String,
    pub speech_rate: String,
    pub s3_key: String,
    pub audio_format: String,
    pub audio_size_bytes: Option<i64>,
    pub request_count: i32,
    #[serde(with = "time::serde::rfc3339")]
    pub last_accessed_at: OffsetDateTime,
    #[serde(with = "time::serde::rfc3339")]
    pub created_at: OffsetDateTime,
    #[serde(with = "time::serde::rfc3339")]
    pub updated_at: OffsetDateTime,
}

pub struct TtsCacheCreateParams {
    pub cache_key: String,
    pub text_content: String,
    pub language: String,
    pub voice_name: String,
    pub speech_rate: String,
    pub s3_key: String,
    pub audio_format: String,
    pub audio_size_bytes: Option<i64>,
}
