use serde::{Deserialize, Serialize};
use std::sync::Mutex;
use tauri::Manager;

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "lowercase")]
pub enum SidecarStatus {
    Booting,
    Online,
    Offline,
    Error,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SidecarState {
    pub base_url: String,
    pub status: SidecarStatus,
    pub message: String,
}

impl Default for SidecarState {
    fn default() -> Self {
        Self {
            base_url: "http://127.0.0.1:8000".to_string(),
            status: SidecarStatus::Offline,
            message: "Sidecar not yet checked".to_string(),
        }
    }
}

/// Check if the sidecar health endpoint responds
async fn check_health(base_url: &str) -> Result<HealthPayload, String> {
    let client = reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(5))
        .build()
        .map_err(|e| format!("Failed to create HTTP client: {}", e))?;

    let resp = client
        .get(format!("{}/health", base_url))
        .send()
        .await
        .map_err(|e| format!("Connection failed: {}", e))?;

    if !resp.status().is_success() {
        return Err(format!("Health check returned status {}", resp.status()));
    }

    let health: HealthPayload = resp
        .json()
        .await
        .map_err(|e| format!("Failed to parse health response: {}", e))?;

    Ok(health)
}

#[derive(Debug, Clone, Serialize, Deserialize)]
struct HealthPayload {
    status: String,
    #[serde(default)]
    version: String,
    #[serde(default)]
    service: String,
}

/// Tauri command: check sidecar health and update state
#[tauri::command]
pub async fn check_sidecar_health(
    state: tauri::State<'_, Mutex<SidecarState>>,
) -> Result<SidecarState, String> {
    let base_url = {
        let s = state.lock().map_err(|e| format!("Lock error: {}", e))?;
        s.base_url.clone()
    };

    let result = check_health(&base_url).await;

    let mut s = state.lock().map_err(|e| format!("Lock error: {}", e))?;
    match result {
        Ok(health) => {
            s.status = SidecarStatus::Online;
            s.message = format!("{} - {}", health.service, health.version);
        }
        Err(err) => {
            s.status = SidecarStatus::Offline;
            s.message = err.clone();
        }
    }

    Ok(s.clone())
}

/// Tauri command: get current sidecar state without performing a health check
#[tauri::command]
pub async fn get_sidecar_status(
    state: tauri::State<'_, Mutex<SidecarState>>,
) -> Result<SidecarState, String> {
    let s = state.lock().map_err(|e| format!("Lock error: {}", e))?;
    Ok(s.clone())
}

/// Tauri command: greet (kept for backward compatibility)
#[tauri::command]
pub async fn call_sidecar_greet(
    name: String,
    state: tauri::State<'_, Mutex<SidecarState>>,
) -> Result<serde_json::Value, String> {
    let base_url = {
        let s = state.lock().map_err(|e| format!("Lock error: {}", e))?;
        s.base_url.clone()
    };

    let client = reqwest::Client::new();
    let resp = client
        .post(format!("{}/api/greet", base_url))
        .query(&[("name", &name)])
        .send()
        .await
        .map_err(|e| format!("Failed to connect to sidecar: {}", e))?;

    let greet_resp: serde_json::Value = resp
        .json()
        .await
        .map_err(|e| format!("Failed to parse response: {}", e))?;

    Ok(greet_resp)
}
