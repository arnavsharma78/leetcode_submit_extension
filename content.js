(function () {
  const script = document.createElement("script");
  script.src = chrome.runtime.getURL("inject.js");
  (document.head || document.documentElement).appendChild(script);
  script.onload = () => script.remove();
})();

window.addEventListener("message", (event) => {
  if (
    event.source === window &&
    event.data?.source === "LEETCODE_EXTENSION" &&
    event.data.type === "SUBMISSION_READY"
  ) {
    chrome.runtime.sendMessage({
      type: "LEETCODE_GRAPHQL",
      data: event.data.payload,
    });
  }
});
