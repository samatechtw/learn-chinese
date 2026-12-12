use axum::extract::State;
use axum::http::StatusCode;

use lib_api::error::api_error::ApiError;
use lib_api::{
    auth::types::{ResetClaims, ResetPurpose},
    db::db_error::DbError,
};

use lib_api::error::helpers::check_bad_form;
use lib_api::util::json_extractor::StJson;
use lib_types::dto::auth::reset_password_dto::ResetPasswordDto;
use tracing::{error, info};
use validator::Validate;

use crate::api_context::ApiContext;

pub async fn reset_password(
    State(context): State<ApiContext>,
    StJson(dto): StJson<ResetPasswordDto>,
) -> Result<StatusCode, ApiError> {
    let email = dto.email.clone();
    check_bad_form(dto.validate())?;
    static LIMIT: crate::app::helpers::MinuteLimit<60> = crate::app::helpers::MinuteLimit::new();
    LIMIT.check()?;

    let user_result = context.repo.user.find_user_by_email(dto.email).await;

    let user = match user_result {
        Ok(user) => Some(user),
        Err(DbError::EntityNotFound()) => None,
        Err(e) => return Err(ApiError::internal_error().message(format!("Internal Error: {}", e))),
    };

    if let Some(user) = user {
        let claims = ResetClaims {
            sub: user.id,
            updated_at: user.updated_at,
            purpose: ResetPurpose::PasswordReset,
            exp: (time::OffsetDateTime::now_utc() + time::Duration::minutes(30)).unix_timestamp(),
        };
        let key = jsonwebtoken::EncodingKey::from_base64_secret(&context.config.app_auth_secret)
            .map_err(|_| ApiError::internal_error())?;
        let _reset_token = jsonwebtoken::encode(&jsonwebtoken::Header::default(), &claims, &key)
            .map_err(|_| ApiError::internal_error())?;

        /*
        match send_password_reset::password_reset(
            &email,
            &context.config.sendgrid_api_key,
            &context.config.app_web_url,
            &_reset_token,
        )
        .await
        {
            Ok(_) => info!("Sent reset password mail to: {}", email),
            Err(e) => error!(err = e.to_string(), "Failed to send mail"),
        }
        */
    }

    Ok(StatusCode::ACCEPTED)
}
