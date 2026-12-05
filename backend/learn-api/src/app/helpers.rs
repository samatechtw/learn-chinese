use std::str::FromStr;

use bigdecimal::BigDecimal;
use lib_api::{db::db_error::DbError, error::api_error::ApiError};
use lib_types::{
    entity::user_entity::UserEntity,
    shared::{
        api_error::ApiErrorCode,
        user::{RequestUser, UserType},
    },
};

use crate::api_context::ApiContext;

// Returns 404 not found if a DB entry does not exist
pub fn not_found_or_internal(e: DbError) -> ApiError {
    match e {
        DbError::EntityNotFound() => ApiError::not_found(),
        _ => ApiError::internal_error().message(e),
    }
}

// Verifies the requester is Admin, or the User that owns the target resource
pub fn verify_admin_or_user(user: &RequestUser, user_id: String) -> Result<(), ApiError> {
    let requester_id = user.user_id.ok_or(ApiError::unauthorized())?.to_string();

    if user.user_type != UserType::Admin && user_id.to_string() != requester_id.to_string() {
        return Err(ApiError::forbidden());
    }
    return Ok(());
}

// Verifies the request user is Admin
pub fn verify_admin(user: &RequestUser) -> Result<(), ApiError> {
    if user.user_type != UserType::Admin {
        return Err(ApiError::forbidden());
    }
    return Ok(());
}

// Validates an User ID against the request user
// Used to ensure an user can only access their resources
// Returns User ID for use in queries
pub fn verify_user(user: &RequestUser, user_id: Option<String>) -> Result<String, ApiError> {
    let requester_id = user.user_id.ok_or(ApiError::unauthorized())?.to_string();

    Ok(if let Some(user_id) = user_id {
        if user_id.to_string() != requester_id.to_string() {
            return Err(ApiError::forbidden());
        } else {
            user_id
        }
    } else {
        requester_id
    })
}

pub async fn get_request_user(
    context: &ApiContext,
    user: &RequestUser,
) -> Result<UserEntity, ApiError> {
    let user_id = user
        .user_id
        .ok_or(ApiError::internal_error().message("Request user not found"))?;

    // Get the request user
    Ok(context
        .repo
        .user
        .get_user_by_id(user_id)
        .await
        .map_err(not_found_or_internal)?)
}

pub fn str_to_bigdecimal(val: &str, field: &str) -> Result<BigDecimal, ApiError> {
    BigDecimal::from_str(val).map_err(|_| {
        ApiError::bad_request()
            .code(ApiErrorCode::InvalidNumber)
            .message(format!("Invalid number for {}", field))
    })
}

pub fn str_opt_to_bigdecimal(
    val_opt: Option<String>,
    field: &str,
) -> Result<Option<BigDecimal>, ApiError> {
    if let Some(val) = val_opt {
        return BigDecimal::from_str(&val).map(|v| Some(v)).map_err(|_| {
            ApiError::bad_request()
                .code(ApiErrorCode::InvalidNumber)
                .message(format!("Invalid number for {}", field))
        });
    }
    Ok(None)
}

/// Limit expensive public requests over a rolling minute, per API process.
pub struct MinuteLimit<const MAX: usize> {
    recent: std::sync::Mutex<std::collections::VecDeque<std::time::Instant>>,
}

impl<const MAX: usize> MinuteLimit<MAX> {
    pub const fn new() -> Self {
        Self {
            recent: std::sync::Mutex::new(std::collections::VecDeque::new()),
        }
    }

    pub fn check(&self) -> Result<(), ApiError> {
        let mut recent = self.recent.lock().unwrap();
        let now = std::time::Instant::now();
        while recent
            .front()
            .is_some_and(|at| now.duration_since(*at).as_secs() >= 60)
        {
            recent.pop_front();
        }
        if recent.len() >= MAX {
            return Err(ApiError::too_many_requests());
        }
        recent.push_back(now);
        Ok(())
    }
}
