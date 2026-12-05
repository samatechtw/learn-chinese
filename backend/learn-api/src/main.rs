use std::sync::Arc;

use axum::http::{header, HeaderValue, Method};
use axum::Router;
use base64::{engine::general_purpose::STANDARD, Engine};
use clap::Parser;
use learn_api::api_context::ApiContext;
use learn_api::app::app_router::app_router;
use learn_api::config::Config;
use learn_api::db::app_repo::AppRepo;
use lib_api::clients::azure_tts_client::AzureTtsClient;
use lib_api::clients::openai_tts_client::OpenAiTtsClient;
use lib_api::clients::s3_client::S3Client;
use lib_api::clients::vieneu_tts_client::VieneuTtsClient;
use lib_api::util::log::{create_trace_layer, setup_logging};
use tower::ServiceBuilder;
use tower_http::cors::CorsLayer;

#[tokio::main]
async fn main() {
    sqlx::any::install_default_drivers();

    // Allows running from workspace root, or crate directory
    let manifest_dir = std::env::var("CARGO_MANIFEST_DIR").unwrap_or(".".into());
    let _ = dotenvy::from_path(format!("{manifest_dir}/.env"));

    const CRATE_NAME: &str = env!("CARGO_CRATE_NAME");

    let config = Config::parse();
    let retired_keys = [
        "hj+7Dvc5QxP6nLCO814q1FuLDpMgg7sAe79cieSMIqs=",
        "9V+nTEFjyHimQBAHqseuB3+VKnvJ/YRZnHOVo8ytAHU=",
    ];
    for key in [&config.app_auth_secret, &config.confirm_shared_secret] {
        assert!(
            STANDARD.decode(key).is_ok_and(|bytes| bytes.len() >= 32)
                && !retired_keys.contains(&key.as_str()),
            "Configure fresh signing keys with at least 32 random bytes encoded as base64"
        );
    }
    assert!(
        config.app_auth_secret != config.confirm_shared_secret,
        "Session and confirmation signing keys must differ"
    );
    let host = config.api_host.clone();
    let port = config.api_port.clone();

    let origins: Vec<HeaderValue> = config
        .api_cors
        .clone()
        .into_iter()
        .map(|origin| origin.parse::<HeaderValue>().unwrap())
        .collect();

    let api_url = format!("{}:{}", host, port);

    // Setup tracing
    let _guard = setup_logging(CRATE_NAME);

    let app_repo = AppRepo::new(&config.database_url, &config.db_name)
        .await
        .unwrap();

    let s3_client = S3Client::new(
        config.s3_url.clone(),
        config.s3_access_key_id.clone(),
        config.s3_secret_access_key.clone(),
    );

    let azure_tts_client = AzureTtsClient::new(
        config.azure_tts_subscription_key.clone(),
        config.azure_tts_region.clone(),
    );
    let openai_tts_client = OpenAiTtsClient::new(
        config.openai_tts_base_url.clone(),
        config.openai_tts_api_key.clone(),
        config.openai_tts_model.clone(),
        config.openai_tts_voice.clone(),
    );
    let vieneu_tts_client = VieneuTtsClient::new(
        config.vieneu_tts_base_url.clone(),
        Some(config.vieneu_tts_model_key.clone()),
    );
    vieneu_tts_client.configure_model().await;

    let context = ApiContext {
        config: Arc::new(config),
        repo: app_repo,
        s3_client,
        azure_tts_client,
        openai_tts_client,
        vieneu_tts_client,
    };

    // Setup CORS
    let cors = CorsLayer::new()
        .allow_credentials(true)
        .allow_origin(origins)
        .allow_headers(vec![
            header::ACCEPT,
            header::ACCEPT_LANGUAGE,
            header::AUTHORIZATION,
            header::CONTENT_LANGUAGE,
            header::CONTENT_TYPE,
        ])
        .allow_methods(vec![
            Method::GET,
            Method::POST,
            Method::PUT,
            Method::PATCH,
            Method::HEAD,
            Method::OPTIONS,
            Method::DELETE,
        ]);

    // Run server
    let mut app = Router::new()
        .merge(app_router(&context))
        .with_state(context)
        .layer(ServiceBuilder::new().layer(cors));
    // Enables logging. Use `RUST_LOG=trace`
    app = create_trace_layer(app);

    let listener = tokio::net::TcpListener::bind(api_url).await.unwrap();
    tracing::debug!("listening on {}", listener.local_addr().unwrap());
    axum::serve(listener, app).await.unwrap();
}
