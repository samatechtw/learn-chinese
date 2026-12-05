use lib_api::db::db_error::DbError;
use sqlx::PgPool;

pub mod s010_users;

pub async fn seed_all(
    db: &PgPool,
    admin_password: &str,
    user_password: &str,
) -> Result<(), DbError> {
    s010_users::seed(db, admin_password, user_password).await?;
    Ok(())
}
