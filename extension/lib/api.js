class ApiError extends Error {}

async function postFormData(url, formData) {
  let response;
  try {
    response = await fetch(url, { method: "POST", body: formData });
  } catch (e) {
    throw new ApiError(`Could not reach backend at ${url}`);
  }
  return handleResponse(response);
}

async function postJSON(url, body) {
  let response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch (e) {
    throw new ApiError(`Could not reach backend at ${url}`);
  }
  return handleResponse(response);
}

async function handleResponse(response) {
  if (!response.ok) {
    let detail = response.statusText;
    try {
      const data = await response.json();
      detail = data.detail || detail;
    } catch (e) {
      // ignore body parse failure, fall back to statusText
    }
    throw new ApiError(detail);
  }
  return response.json();
}
