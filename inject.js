(function () {
  console.log("🚀 LeetCode extension injected");

  const originalFetch = window.fetch;

  // Store data until both GraphQL details & status are available
  const submissionCache = {};

  window.fetch = async (...args) => {
    const response = await originalFetch(...args);
    const clonedResponse = response.clone();

    try {
      // ✅ Detect actual "submit"
      if (args[0].includes("/problems/") && args[0].includes("/submit/")) {
        const data = await clonedResponse.json();
        if (data.submission_id) {
          console.log("📥 Raw submission response:", data);
          console.log("✅ Got submission ID:", data.submission_id);
          fetchSubmissionDetails(data.submission_id);
        }
      }

      // ✅ Detect "check" endpoint → status comes here
      if (
        args[0].includes("/submissions/detail/") &&
        args[0].includes("/check/")
      ) {
        const data = await clonedResponse.json();
        console.log("📥 Check response:", data);

        if (data && data.submission_id && data.status_msg) {
          submissionCache[data.submission_id] =
            submissionCache[data.submission_id] || {};
          submissionCache[data.submission_id].status = data.status_msg;

          maybeSendToServer(data.submission_id);
        }
      }
    } catch (err) {
      console.error("❌ Error parsing fetch response:", err);
    }

    return response;
  };

  // GraphQL query for submissionDetails
  const submissionQuery = `
    query submissionDetails($submissionId: Int!) {
      submissionDetails(submissionId: $submissionId) {
        id
        timestamp
        lang {
          name
        }
        question {
          questionId
          title
          titleSlug
        }
        user {
          username
        }
      }
    }
  `;

  async function fetchSubmissionDetails(submissionId) {
    try {
      const response = await fetch("https://leetcode.com/graphql", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-csrftoken": getCsrfToken(),
        },
        body: JSON.stringify({
          query: submissionQuery,
          variables: { submissionId: Number(submissionId) },
        }),
        credentials: "include",
      });

      const result = await response.json();
      console.log("📊 GraphQL Response:", result);

      if (result.data && result.data.submissionDetails) {
        const details = result.data.submissionDetails;

        // Convert UNIX timestamp -> YYYY-MM-DD HH:MM:SS
        const date = new Date(details.timestamp * 1000);
        const formattedTime = `${date.getFullYear()}-${String(
          date.getMonth() + 1
        ).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")} ${String(
          date.getHours()
        ).padStart(2, "0")}:${String(date.getMinutes()).padStart(
          2,
          "0"
        )}:${String(date.getSeconds()).padStart(2, "0")}`;

        submissionCache[submissionId] = submissionCache[submissionId] || {};
        submissionCache[submissionId].details = {
          username: details.user.username,
          problemTitle: details.question.title,
          problemLink: `https://leetcode.com/problems/${details.question.titleSlug}/description/`,
          platform: "leetcode",
          timestamp: formattedTime,
        };

        maybeSendToServer(submissionId);
      }
    } catch (err) {
      console.error("❌ GraphQL request failed:", err);
    }
  }

  // ✅ Send to server only when we have BOTH details + status
  async function maybeSendToServer(submissionId) {
    const cached = submissionCache[submissionId];
    if (cached.details && cached.status) {
      const payload = { ...cached.details, status: cached.status };

      console.log("🎯 Sending to server:", payload);

      // await fetch("http://localhost:4000/submissions", {
      //   method: "POST",
      //   headers: { "Content-Type": "application/json" },
      //   body: JSON.stringify(payload),
      // });

      window.postMessage(
        {
          source: "LEETCODE_EXTENSION",
          type: "SUBMISSION_READY",
          payload,
        },
        "*"
      );

      // Cleanup cache
      delete submissionCache[submissionId];
    }
  }

  function getCsrfToken() {
    const match = document.cookie.match(/csrftoken=([^;]+)/);
    return match ? match[1] : "";
  }
})();
