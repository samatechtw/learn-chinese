/// App configuration
///
/// Passed via command line, or environment variables.
use clap::{builder::NonEmptyStringValueParser, Parser};
use lib_types::shared::core::ExecEnv;

#[derive(clap::ValueEnum, Clone, Copy, Debug, PartialEq, Eq)]
pub enum TtsProvider {
    Azure,
    Vieneu,
    OpenaiCompatible,
}

#[derive(Parser, Debug)]
#[command(author, version, about, long_about = None)]
pub struct Config {
    #[clap(long, env = "EXEC_ENV")]
    pub exec_env: ExecEnv,

    /// The postgres connection URL without database name
    #[clap(long, env = "DATABASE_URL", hide_env_values = true, value_parser = NonEmptyStringValueParser::new())]
    pub database_url: String,

    /// The app database name
    #[clap(long, env = "DB_NAME", value_parser = NonEmptyStringValueParser::new())]
    pub db_name: String,

    /// The API host
    #[clap(long, env = "APP_API_HOST", value_parser = NonEmptyStringValueParser::new())]
    pub api_host: String,

    /// The API port
    #[clap(long, env = "APP_API_PORT", value_parser = clap::value_parser!(u16).range(1..))]
    pub api_port: u16,

    /// Comma separated list of authorized referrers allowed to access the API
    #[clap(long, env = "APP_API_CORS", value_parser = NonEmptyStringValueParser::new(), value_delimiter = ',')]
    pub api_cors: Vec<String>,

    #[clap(long, env = "APP_WEB_URL", value_parser = NonEmptyStringValueParser::new())]
    pub app_web_url: String,

    /// Secret used for generating auth tokens
    #[clap(long, env = "APP_AUTH_SECRET", hide_env_values = true, value_parser = NonEmptyStringValueParser::new())]
    pub app_auth_secret: String,

    /// Shared secret for confirmation tokens
    #[clap(long, env = "CONFIRM_SHARED_SECRET", hide_env_values = true, value_parser = NonEmptyStringValueParser::new())]
    pub confirm_shared_secret: String,

    /// API key for sending email via SendGrid
    #[clap(long, env = "SENDGRID_API_KEY", hide_env_values = true, value_parser = NonEmptyStringValueParser::new())]
    pub sendgrid_api_key: String,

    /// S3 endpoint
    #[clap(long, env = "S3_URL", value_parser = NonEmptyStringValueParser::new())]
    pub s3_url: String,

    /// S3 access key ID
    #[clap(long, env = "S3_ACCESS_KEY_ID", value_parser = NonEmptyStringValueParser::new())]
    pub s3_access_key_id: String,

    /// S3 secret key
    #[clap(long, env = "S3_SECRET_ACCESS_KEY", hide_env_values = true, value_parser = NonEmptyStringValueParser::new())]
    pub s3_secret_access_key: String,

    /// Azure TTS subscription key
    #[clap(long, env = "AZURE_TTS_SUBSCRIPTION_KEY", hide_env_values = true, value_parser = NonEmptyStringValueParser::new())]
    pub azure_tts_subscription_key: String,

    /// Azure TTS region
    #[clap(long, env = "AZURE_TTS_REGION", value_parser = NonEmptyStringValueParser::new())]
    pub azure_tts_region: String,

    /// TTS provider used for vietnamese synthesis
    #[clap(long, env = "APP_TTS_PROVIDER", value_enum, default_value = "vieneu")]
    pub tts_provider: TtsProvider,

    /// VieNeu TTS server base URL (used when APP_TTS_PROVIDER=vieneu)
    #[clap(long, env = "VIENEU_TTS_BASE_URL", default_value = "http://127.0.0.1:3000", value_parser = NonEmptyStringValueParser::new())]
    pub vieneu_tts_base_url: String,

    /// VieNeu model key to set on startup
    #[clap(long, env = "VIENEU_TTS_MODEL_KEY", default_value = "pnnbao-ump/VieNeu-TTS-q8-gguf", value_parser = NonEmptyStringValueParser::new())]
    pub vieneu_tts_model_key: String,

    /// Default VieNeu voice_id if request voice is not provided (optional)
    #[clap(long, env = "VIENEU_TTS_VOICE_ID")]
    pub vieneu_tts_voice_id: Option<String>,

    /// OpenAI-compatible TTS server base URL for Chinese synthesis
    #[clap(long, env = "OPENAI_TTS_BASE_URL")]
    pub openai_tts_base_url: Option<String>,

    /// Optional bearer token for the OpenAI-compatible TTS server
    #[clap(long, env = "OPENAI_TTS_API_KEY", hide_env_values = true)]
    pub openai_tts_api_key: Option<String>,

    /// Default model for the OpenAI-compatible Chinese TTS server
    #[clap(long, env = "OPENAI_TTS_MODEL", default_value = "MediaTek-Research/BreezyVoice-300M", value_parser = NonEmptyStringValueParser::new())]
    pub openai_tts_model: String,

    /// Default voice for the OpenAI-compatible Chinese TTS server
    #[clap(long, env = "OPENAI_TTS_VOICE", default_value = "default", value_parser = NonEmptyStringValueParser::new())]
    pub openai_tts_voice: String,
}
