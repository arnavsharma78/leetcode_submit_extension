chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === "LEETCODE_GRAPHQL") {
    console.log("📨 Got data from page:", msg.data);

    fetch("http://127.0.0.1:4000/submissions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(msg.data),
    }).catch((err) => console.error("❌ Failed to send:", err));
  }
});
