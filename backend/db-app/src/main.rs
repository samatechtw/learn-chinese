use std::{env, time::Duration};

use db_app::db_setup::db_setup;
use lib_api::db::db_error::DbError;
use sqlx::postgres::PgPoolOptions;
use tokio::time::sleep;

#[tokio::main]
async fn main() -> Result<(), DbError> {
    sqlx::any::install_default_drivers();

    // Allows running from workspace root, or crate directory
    let manifest_dir = std::env::var("CARGO_MANIFEST_DIR").unwrap_or(".".into());
    let _ = dotenvy::from_path(format!("{manifest_dir}/.env"));
    let db_url = env::var("DATABASE_URL").expect("Missing env DATABASE_URL");
    let db_name = env::var("DB_NAME").expect("Missing env DB_NAME");
    let exec_env = env::var("EXEC_ENV").expect("Missing env EXEC_ENV");

    db_setup(&exec_env, &db_url, &db_name).await?;

    let db = PgPoolOptions::new()
        .max_connections(10)
        .acquire_timeout(Duration::from_secs(30))
        .connect(&format!("{}{}", db_url, db_name))
        .await?;
    println!("[INFO] Migrate database...");
    sqlx::migrate!()
        .run(&db)
        .await
        .map_err(|e| DbError::Migrate(e.to_string()))?;
    // Sleep forever to avoid container restart
    loop {
        println!("[INFO] Sleeping for a few years");
        sleep(Duration::from_millis(68719476734)).await;
    }
}
