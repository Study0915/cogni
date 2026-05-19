use tauri::Manager;
use serde::{Deserialize, Serialize};

#[derive(Serialize, Deserialize)]
struct HealthResponse {
    status: String,
    version: String,
    service: String,
}

#[derive(Serialize, Deserialize)]
struct GreetResponse {
    message: String,
}

// Learn more about Tauri commands at https://tauri.app/develop/calling-rust/
#[tauri::command]
fn greet(name: &str) -> String {
    format!("Hello, {}! You've been greeted from Rust!", name)
}

#[tauri::command]
async fn check_sidecar_health() -> Result<HealthResponse, String> {
    let client = reqwest::Client::new();
    let resp = client
        .get("http://127.0.0.1:8000/health")
        .send()
        .await
        .map_err(|e| format!("Failed to connect to sidecar: {}", e))?;
    
    let health: HealthResponse = resp
        .json()
        .await
        .map_err(|e| format!("Failed to parse response: {}", e))?;
    
    Ok(health)
}

#[tauri::command]
async fn call_sidecar_greet(name: String) -> Result<GreetResponse, String> {
    let client = reqwest::Client::new();
    let resp = client
        .post("http://127.0.0.1:8000/api/greet")
        .query(&[("name", &name)])
        .send()
        .await
        .map_err(|e| format!("Failed to connect to sidecar: {}", e))?;
    
    let greet_resp: GreetResponse = resp
        .json()
        .await
        .map_err(|e| format!("Failed to parse response: {}", e))?;
    
    Ok(greet_resp)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .invoke_handler(tauri::generate_handler![
            greet,
            check_sidecar_health,
            call_sidecar_greet
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
