// Live backend base URL: HTTPS, no final slash.
// TODO: replace with the Render URL of the IT Helpdesk backend.
const LIVE_API_URL = "https://your-helpdesk-backend.onrender.com";

// When this page is opened from your own computer (Live Server etc.),
// talk to the local backend instead so you can test before deploying.
const isLocal = ["localhost", "127.0.0.1"].includes(window.location.hostname);

export const API_BASE_URL = isLocal ? "http://localhost:3000" : LIVE_API_URL;
