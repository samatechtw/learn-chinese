use axum::{
    extract::State,
    http::{HeaderMap, StatusCode},
};
use db_app::seeds::seed_all;
use lib_api::error::api_error::ApiError;

use crate::{api_context::ApiContext, db::api_helper_repo::ApiHelperRepo};

async fn reset_app(
    repo: ApiHelperRepo,
    admin_password: &str,
    user_password: &str,
) -> Result<(), ApiError> {
    repo.app
        .reset()
        .await
        .map_err(|e| ApiError::internal_error().message(e))?;

    seed_all(repo.app.get_db(), admin_password, user_password)
        .await
        .map_err(|e| ApiError::internal_error().message(e))
}

pub async fn reset(
    State(context): State<ApiContext>,
    headers: HeaderMap,
) -> Result<StatusCode, ApiError> {
    use subtle::ConstantTimeEq;
    let key = headers
        .get("x-reset-key")
        .ok_or_else(ApiError::unauthorized)?;
    if !bool::from(key.as_bytes().ct_eq(context.config.reset_key.as_bytes())) {
        return Err(ApiError::unauthorized());
    }
    reset_app(
        context.repo,
        &context.config.admin_password,
        &context.config.user_password,
    )
    .await?;
    Ok(StatusCode::NO_CONTENT)
}
