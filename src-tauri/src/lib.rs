mod sidecar;

use serde::{Deserialize, Serialize};
use sidecar::{SidecarState, SidecarStatus};
use std::fs;
use std::sync::Mutex;

#[derive(Serialize, Deserialize)]
struct FileIngestResponse {
    id: String,
    title: String,
    content_type: String,
    status: String,
}

#[tauri::command]
async fn ingest_file(
    file_path: String,
    state: tauri::State<'_, Mutex<SidecarState>>,
) -> Result<FileIngestResponse, String> {
    let base_url = {
        let s = state.lock().map_err(|e| format!("Lock error: {}", e))?;
        s.base_url.clone()
    };

    let content = fs::read(&file_path).map_err(|e| format!("Failed to read file: {}", e))?;

    let filename = std::path::Path::new(&file_path)
        .file_name()
        .and_then(|n| n.to_str())
        .unwrap_or("unknown")
        .to_string();

    let client = reqwest::Client::new();
    let form = reqwest::multipart::Form::new().part(
        "file",
        reqwest::multipart::Part::bytes(content).file_name(filename),
    );

    let resp = client
        .post(format!("{}/api/ingest/file", base_url))
        .multipart(form)
        .send()
        .await
        .map_err(|e| format!("Failed to connect to sidecar: {}", e))?;

    let ingest_resp: FileIngestResponse = resp
        .json()
        .await
        .map_err(|e| format!("Failed to parse response: {}", e))?;

    Ok(ingest_resp)
}

#[tauri::command]
async fn get_knowledge_items(
    state: tauri::State<'_, Mutex<SidecarState>>,
) -> Result<Vec<serde_json::Value>, String> {
    let base_url = {
        let s = state.lock().map_err(|e| format!("Lock error: {}", e))?;
        s.base_url.clone()
    };

    let client = reqwest::Client::new();
    let resp = client
        .get(format!("{}/api/items", base_url))
        .send()
        .await
        .map_err(|e| format!("Failed to connect to sidecar: {}", e))?;

    let items: Vec<serde_json::Value> = resp
        .json()
        .await
        .map_err(|e| format!("Failed to parse response: {}", e))?;

    Ok(items)
}

#[tauri::command]
async fn search_knowledge(
    query: String,
    n_results: Option<usize>,
    state: tauri::State<'_, Mutex<SidecarState>>,
) -> Result<serde_json::Value, String> {
    let base_url = {
        let s = state.lock().map_err(|e| format!("Lock error: {}", e))?;
        s.base_url.clone()
    };

    let client = reqwest::Client::new();
    let n = n_results.unwrap_or(5);

    let resp = client
        .post(format!("{}/api/search", base_url))
        .json(&serde_json::json!({
            "query": query,
            "n_results": n
        }))
        .send()
        .await
        .map_err(|e| format!("Failed to connect to sidecar: {}", e))?;

    let result: serde_json::Value = resp
        .json()
        .await
        .map_err(|e| format!("Failed to parse response: {}", e))?;

    Ok(result)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .manage(Mutex::new(SidecarState::default()))
        .invoke_handler(tauri::generate_handler![
            sidecar::check_sidecar_health,
            sidecar::get_sidecar_status,
            sidecar::call_sidecar_greet,
            ingest_file,
            get_knowledge_items,
            search_knowledge,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
