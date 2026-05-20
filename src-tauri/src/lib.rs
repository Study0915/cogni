use tauri::Manager;
use serde::{Deserialize, Serialize};
use std::fs;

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

#[derive(Serialize, Deserialize)]
struct FileIngestResponse {
    id: String,
    title: String,
    content_type: String,
    status: String,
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

#[tauri::command]
async fn ingest_file(file_path: String) -> Result<FileIngestResponse, String> {
    // Read file content
    let content = fs::read(&file_path)
        .map_err(|e| format!("Failed to read file: {}", e))?;
    
    // Get filename from path
    let filename = std::path::Path::new(&file_path)
        .file_name()
        .and_then(|n| n.to_str())
        .unwrap_or("unknown")
        .to_string();
    
    // Send to Python sidecar
    let client = reqwest::Client::new();
    let form = reqwest::multipart::Form::new()
        .part("file", reqwest::multipart::Part::bytes(content)
            .file_name(filename.clone()));
    
    let resp = client
        .post("http://127.0.0.1:8000/api/ingest/file")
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
async fn get_knowledge_items() -> Result<Vec<serde_json::Value>, String> {
    let client = reqwest::Client::new();
    let resp = client
        .get("http://127.0.0.1:8000/api/items")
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
async fn search_knowledge(query: String, n_results: Option<usize>) -> Result<Vec<serde_json::Value>, String> {
    let client = reqwest::Client::new();
    let n = n_results.unwrap_or(5);
    
    let resp = client
        .post("http://127.0.0.1:8000/api/chat")
        .json(&serde_json::json!({
            "message": query,
            "use_rag": true,
            "n_results": n
        }))
        .send()
        .await
        .map_err(|e| format!("Failed to connect to sidecar: {}", e))?;
    
    let result: serde_json::Value = resp
        .json()
        .await
        .map_err(|e| format!("Failed to parse response: {}", e))?;
    
    // Extract sources from response
    let sources = result.get("sources")
        .and_then(|s| s.as_array())
        .cloned()
        .unwrap_or_default();
    
    Ok(sources)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .invoke_handler(tauri::generate_handler![
            greet,
            check_sidecar_health,
            call_sidecar_greet,
            ingest_file,
            get_knowledge_items,
            search_knowledge
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
