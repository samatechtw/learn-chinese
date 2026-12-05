use tokio::task;

use argon2::password_hash::{self, phc::PasswordHash, PasswordHasher, PasswordVerifier};
use argon2::Argon2;

use super::db_error::DbError;

static PASSWORD_JOBS: tokio::sync::Semaphore = tokio::sync::Semaphore::const_new(4);

async fn password_job<T: Send + 'static>(
    work: impl FnOnce() -> Result<T, DbError> + Send + 'static,
) -> Result<T, DbError> {
    let permit = PASSWORD_JOBS
        .try_acquire()
        .map_err(|_| DbError::Password("Password service busy".into()))?;
    task::spawn_blocking(move || {
        let _permit = permit;
        work()
    })
    .await?
}

pub async fn hash(password: String) -> Result<String, DbError> {
    password_job(move || {
        Ok(Argon2::default()
            .hash_password(password.as_bytes())
            .map_err(|_| DbError::Password("Failed to hash password".into()))?
            .to_string())
    })
    .await
}

pub async fn verify(password: String, hash: &str) -> Result<bool, DbError> {
    let hash = hash.to_owned();
    password_job(move || {
        let hash = PasswordHash::new(&hash)
            .map_err(|_| DbError::Password("Password hash invalid".into()))?;

        let res = Argon2::default().verify_password(password.as_bytes(), &hash);

        match res {
            Ok(()) => Ok(true),
            Err(password_hash::Error::PasswordInvalid) => Ok(false),
            Err(_) => Err(DbError::Password("Failed to verify password".into())),
        }
    })
    .await
}
