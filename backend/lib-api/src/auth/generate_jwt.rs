use jsonwebtoken::{EncodingKey, Header};
use lib_types::shared::user::UserType;
use time::{Duration, OffsetDateTime};
use uuid::Uuid;

use crate::error::api_error::ApiError;

use super::types::{ConfirmClaims, JwtClaims, UserToken};

pub fn generate_jwt(
    user_id: Uuid,
    user_type: UserType,
    // TTL in minutes
    ttl: i64,
    secret: &str,
) -> Result<UserToken, ApiError> {
    let now = OffsetDateTime::now_utc();
    let mut token_details = UserToken {
        user_id,
        user_type,
        expires_in: Some((now + Duration::minutes(ttl)).unix_timestamp()),
        token: None,
    };

    let claims = JwtClaims {
        sub: token_details.user_id.to_string(),
        user_type: user_type.to_string(),
        exp: token_details.expires_in.ok_or(ApiError::internal_error())?,
    };

    let header = jsonwebtoken::Header::new(jsonwebtoken::Algorithm::HS256);
    let token = jsonwebtoken::encode(
        &header,
        &claims,
        &jsonwebtoken::EncodingKey::from_base64_secret(secret)
            .map_err(|_| ApiError::internal_error())?,
    )
    .map_err(|_| ApiError::internal_error())?;
    token_details.token = Some(token);
    Ok(token_details)
}

pub fn generate_confirm_token(
    user_id: Uuid,
    email: &str,
    // TTL in minutes
    ttl: i64,
    secret: String,
) -> Result<String, ApiError> {
    let key = &EncodingKey::from_base64_secret(&secret).map_err(|_| ApiError::internal_error())?;

    let claims = ConfirmClaims {
        email: email.to_owned(),
        sub: user_id.to_string(),
        exp: (OffsetDateTime::now_utc() + Duration::minutes(ttl)).unix_timestamp(),
    };

    let token = jsonwebtoken::encode(&Header::default(), &claims, key)
        .map_err(|_| ApiError::internal_error().message("Failed to encode confirm token"))?;

    Ok(token)
}
