//! The Donate panel's total (docs/features/donate.md § The total). He sets it on the admin page,
//! DeetsSupport keeps it as a `config` row, and `/config` returns it. The page cannot make this
//! call: `connect-src` does not list the host, and that policy stays as it is (ideas/donations.md
//! §5). The shared public request carries the app version and no user ID.

/// `config.donated` from a `/config` reply: whole dollars, 0 or more. Anything else is no value.
fn total_in(body: &serde_json::Value) -> Option<u64> {
    body.get("config")?.get("donated")?.as_u64()
}

/// The total now, or `None` when `/config` holds no usable one. An error means the worker was not
/// read: the panel keeps the last amount for both.
#[tauri::command]
pub async fn donate_total() -> Result<Option<u64>, String> {
    let config = crate::csp::public_config(false).await?;
    Ok(total_in(&serde_json::json!({ "config": config })))
}

#[cfg(test)]
mod tests {
    use super::total_in;
    use serde_json::json;

    #[test]
    fn reads_whole_dollars() {
        assert_eq!(total_in(&json!({ "config": { "donated": 75 } })), Some(75));
        assert_eq!(total_in(&json!({ "config": { "donated": 0 } })), Some(0));
    }

    #[test]
    fn anything_else_is_no_value() {
        assert_eq!(total_in(&json!({ "config": {} })), None);
        assert_eq!(total_in(&json!({ "config": { "donated": -5 } })), None);
        assert_eq!(total_in(&json!({ "config": { "donated": 7.5 } })), None);
        assert_eq!(total_in(&json!({ "config": { "donated": "75" } })), None);
        assert_eq!(total_in(&json!({})), None);
    }
}
