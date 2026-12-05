use axum::extract::State;
use axum::http::StatusCode;
use axum::Json;

use lib_api::auth::generate_jwt::generate_jwt;
use lib_api::auth::types::UserToken;
use lib_api::db::db_error::DbError;
use lib_api::db::password::verify;
use lib_api::error::api_error::ApiError;

use lib_api::error::helpers::check_bad_form;
use lib_api::util::json_extractor::StJson;
use lib_types::dto::auth::login_dto::{LoginDto, LoginResponse};
use lib_types::shared::api_error::ApiErrorCode;
use validator::Validate;

use crate::api_context::ApiContext;

fn to_api_response(user_token: UserToken) -> Json<LoginResponse> {
    let auth_token = match user_token.token {
        Some(token) => token,
        None => String::new(),
    };

    Json(LoginResponse { auth_token })
}

fn login_error() -> ApiError {
    ApiError::unauthorized()
        .code(ApiErrorCode::InvalidAuth)
        .message("Login failed".to_string())
}

pub async fn login_user(
    State(context): State<ApiContext>,
    StJson(dto): StJson<LoginDto>,
) -> Result<(StatusCode, Json<LoginResponse>), ApiError> {
    check_bad_form(dto.validate())?;
    static LIMIT: crate::app::helpers::MinuteLimit<120> = crate::app::helpers::MinuteLimit::new();
    LIMIT.check()?;

    // Check if user exists and password is valid
    let user = context
        .repo
        .user
        .find_user_by_email(dto.email)
        .await
        .map_err(|e| match e {
            DbError::EntityNotFound() => login_error(),
            _ => ApiError::internal_error().message(format!("Internal Error: {}", e)),
        })?;

    // Reject credentials shipped with earlier seed data, including existing databases.
    let old_fixture_password = match user.id.as_u128() {
        0x083fb9afa2fd41b8bfa24747cc87b604 => "admin.password1",
        0x2213d9fc369347eda495cd5e7fc6dd0e => "password1",
        0x749a72a814cd489398eb45bed891463d => "password2",
        0x028ba9f2f360423b83b644863b69e211 => "password3",
        _ => "",
    };
    if user.user_status != lib_types::shared::user::UserStatus::Active
        || dto.password == old_fixture_password
    {
        return Err(login_error());
    }

    let verified = verify(dto.password, &user.password_hash)
        .await
        .map_err(|_| login_error())?;
    if !verified {
        return Err(login_error());
    }

    // Generate auth token
    let jwt = generate_jwt(
        user.id,
        user.user_type,
        1440,
        &context.config.app_auth_secret,
    )?;

    // Return response to client
    let response = to_api_response(jwt);

    Ok((StatusCode::CREATED, response))
}
