use crate::{
    api_context::ApiContext,
    app::{auth, tts, user, word_lists},
    util::auth::{auth_admin, auth_admin_user, auth_admin_user_anonymous},
};
use axum::{
    http::StatusCode,
    middleware::from_fn_with_state,
    response::IntoResponse,
    routing::{get, patch, post},
    Router,
};

use super::health;

pub fn app_router(context: &ApiContext) -> Router<ApiContext> {
    Router::new().nest("/api", api_router(context))
}

pub fn api_router(context: &ApiContext) -> Router<ApiContext> {
    Router::new()
        .route("/healthz", get(health::get_app_health::get_app_health))
        .route(
            "/users",
            get(user::list_users::list_users)
                .route_layer(from_fn_with_state(context.clone(), auth_admin)),
        )
        .route(
            "/users/{user_id}",
            get(user::get_user::get_user)
                .patch(user::update_user::update_user)
                .route_layer(from_fn_with_state(context.clone(), auth_admin_user)),
        )
        .route(
            "/users/registrations",
            post(user::register_user::register_user),
        )
        .route("/auth/logins", post(auth::login_user::login_user))
        .route(
            "/auth/logins/reset-password",
            post(auth::reset_password::reset_password),
        )
        .route(
            "/auth/logins/passwords",
            patch(auth::update_password::update_password),
        )
        .route(
            "/auth/confirm-email",
            post(auth::confirm_email::confirm_email),
        )
        .route(
            "/auth/resend-confirm-email",
            post(auth::resend_confirm_email::resend_confirm_email)
                .route_layer(from_fn_with_state(context.clone(), auth_admin_user)),
        )
        .route(
            "/tts/{language}",
            get(tts::get_tts::get_tts).route_layer(from_fn_with_state(
                context.clone(),
                auth_admin_user_anonymous,
            )),
        )
        .layer(axum::extract::DefaultBodyLimit::max(16 * 1024))
        .route("/word-lists/builtins", get(word_lists::builtins))
        .route("/word-lists/builtins/{name}", get(word_lists::read_builtin))
        .route(
            "/word-lists",
            get(word_lists::index)
                .post(word_lists::create)
                .route_layer(from_fn_with_state(context.clone(), auth_admin_user)),
        )
        .route(
            "/word-lists/{id}",
            get(word_lists::read)
                .put(word_lists::update)
                .delete(word_lists::remove)
                .route_layer(from_fn_with_state(context.clone(), auth_admin_user)),
        )
        .route("/{*path}", get(handler_404)) // Handle unknown routes under /api
}

async fn handler_404() -> impl IntoResponse {
    (StatusCode::NOT_FOUND, "Resource not found")
}
