import axios from "axios";

export async function runCheck(monitor) {
  const start = performance.now();
  try {
    const res = await axios.get(monitor.url, {
      timeout: monitor.timeoutMs,
      validateStatus: () => true,
      maxRedirects: 5,
    });
    return {
      statusCode: res.status,
      latencyMs: Math.round(performance.now() - start),
      up: res.status >= 200 && res.status < 400,
      error: null,
    };
  } catch (err) {
    return {
      statusCode: null,
      latencyMs: Math.round(performance.now() - start),
      up: false,
      error: err.code || err.message,
    };
  }
}