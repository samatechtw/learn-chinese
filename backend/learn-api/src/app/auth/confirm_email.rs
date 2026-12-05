use axum::extract::State;

use lib_api::auth::verify_jwt::verify_confirm_token;
use lib_api::error::api_error::ApiError;
use lib_api::util::json_extractor::StJson;
use lib_types::dto::auth::confirm_email_dto::ConfirmEmailDto;

use crate::api_context::ApiContext;

pub async fn confirm_email(
    State(context): State<ApiContext>,
    StJson(dto): StJson<ConfirmEmailDto>,
) -> Result<(), ApiError> {
    let secret = &context.config.confirm_shared_secret;

    let (user_id, email) = verify_confirm_token(secret, &dto.code)?;

    let result =
        sqlx::query("UPDATE users SET email_confirmed = true WHERE id = $1 AND email = $2")
            .bind(user_id)
            .bind(email)
            .execute(&context.repo.db)
            .await
            .map_err(|_| ApiError::internal_error())?;
    if result.rows_affected() == 0 {
        return Err(ApiError::bad_request().message("User not found"));
    }

    Ok(())
}
