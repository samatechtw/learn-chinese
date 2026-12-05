use lib_api::db::db_error::DbError;
use lib_api::db::db_setup::wait_db;
use lib_types::shared::core::ExecEnv;
use sqlx::{AssertSqlSafe, PgPool};

pub async fn db_setup(env_str: &str, db_url: &str, db_name: &str) -> Result<(), DbError> {
    let env: ExecEnv = env_str
        .to_owned()
        .parse()
        .map_err(|e: strum::ParseError| DbError::Parse(e.to_string()))?;

    let setup_db_url = format!("{}postgres", db_url);

    // Wait for DB to exist
    wait_db(&setup_db_url, "postgres").await;

    let setup_conn = PgPool::connect(&setup_db_url).await?;
    // Postgres identifiers cannot be bound. Quote the identifier and bind the lookup value.
    if db_name.is_empty() || db_name.len() > 63 || db_name.contains('\0') {
        return Err(DbError::Create("Invalid database name".into()));
    }
    let identifier = format!("\"{}\"", db_name.replace('"', "\"\""));
    let mut exists: bool =
        sqlx::query_scalar("SELECT EXISTS(SELECT 1 FROM pg_database WHERE datname = $1)")
            .bind(db_name)
            .fetch_one(&setup_conn)
            .await?;

    if exists && env == ExecEnv::Dev {
        sqlx::query(AssertSqlSafe(format!(
            "DROP DATABASE {identifier} WITH (FORCE)"
        )))
        .execute(&setup_conn)
        .await?;
        exists = false;
    }
    if !exists {
        println!("[INFO] Create database {}...", db_name);
        sqlx::query(AssertSqlSafe(format!("CREATE DATABASE {identifier}")))
            .execute(&setup_conn)
            .await?;
    }

    println!("[INFO] Database is initialized");
    Ok(())
}
