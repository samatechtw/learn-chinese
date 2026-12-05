use axum::extract::State;
use axum::http::StatusCode;
use axum_extra::{
    headers::{authorization::Bearer, Authorization},
    TypedHeader,
};
use lib_api::{auth::types::ResetClaims, db::password::hash};

use lib_api::error::api_error::ApiError;

use lib_api::error::helpers::check_bad_form;
use lib_api::util::json_extractor::StJson;
use lib_types::dto::auth::update_password_dto::UpdatePasswordDto;
use validator::Validate;

use crate::api_context::ApiContext;

pub async fn update_password(
    State(context): State<ApiContext>,
    auth: Option<TypedHeader<Authorization<Bearer>>>,
    StJson(dto): StJson<UpdatePasswordDto>,
) -> Result<StatusCode, ApiError> {
    check_bad_form(dto.validate())?;
    let token = auth.ok_or_else(ApiError::unauthorized)?;
    let key = jsonwebtoken::DecodingKey::from_base64_secret(&context.config.app_auth_secret)
        .map_err(|_| ApiError::internal_error())?;
    let claims = jsonwebtoken::decode::<ResetClaims>(
        token.token(),
        &key,
        &jsonwebtoken::Validation::default(),
    )
    .map_err(|_| ApiError::unauthorized())?
    .claims;
    let password_hash = hash(dto.password)
        .await
        .map_err(|_| ApiError::internal_error())?;
    let result = sqlx::query(
        "UPDATE users SET password_hash = $1
         WHERE id = $2 AND updated_at = $3 AND user_status = 'Active'",
    )
    .bind(password_hash)
    .bind(claims.sub)
    .bind(claims.updated_at)
    .execute(&context.repo.db)
    .await
    .map_err(|_| ApiError::internal_error())?;
    if result.rows_affected() == 0 {
        return Err(ApiError::unauthorized());
    }

    Ok(StatusCode::NO_CONTENT)
}
