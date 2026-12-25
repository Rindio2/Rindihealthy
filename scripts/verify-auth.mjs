import assert from "node:assert/strict";

const args = process.argv.slice(2);
const expectGoogle = args.includes("--expect-google");
const fullLogin = args.includes("--full-login");
const targetArg = args.find((arg) => !arg.startsWith("--"));
const target = new URL(targetArg || "http://127.0.0.1:3000");

async function requestJson(path, init) {
  const url = new URL(path, target);
  const response = await fetch(url, {
    redirect: "manual",
    ...init,
    headers: {
      Accept: "application/json",
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...init?.headers,
    },
  });
  const contentType = response.headers.get("content-type") || "";
  const bodyText = await response.text();
  assert.match(
    contentType,
    /application\/json/i,
    `${url} returned ${response.status} ${contentType || "without Content-Type"}: ${bodyText.slice(0, 160)}`,
  );
  let body;
  try {
    body = JSON.parse(bodyText);
  } catch {
    assert.fail(`${url} returned invalid JSON: ${bodyText.slice(0, 160)}`);
  }
  return { response, body };
}

const health = await requestJson("/api/health");
assert.equal(health.response.status, 200, "Health endpoint must return 200");
assert.equal(health.body.ok, true, "Health endpoint must report ok=true");

const passwordLogin = await requestJson("/api/auth/login", {
  method: "POST",
  body: JSON.stringify({
    emailOrUsername: "missing-user@example.test",
    password: "invalid-password",
  }),
});
assert.equal(passwordLogin.response.status, 401, "Invalid password login must return 401");
assert.equal(passwordLogin.body?.error?.code, "INVALID_CREDENTIALS");

const googleLogin = await requestJson("/api/auth/google", {
  method: "POST",
  body: JSON.stringify({ credential: "invalid-google-credential" }),
});
assert.ok(
  googleLogin.response.status >= 400 && googleLogin.response.status < 600,
  "Invalid Google login must return a JSON error response",
);

if (expectGoogle) {
  assert.equal(
    health.body?.features?.googleAuth,
    true,
    "Google Sign-In is not enabled on the backend",
  );
  assert.notEqual(
    googleLogin.body?.error?.code,
    "GOOGLE_AUTH_NOT_CONFIGURED",
    "Backend is missing GOOGLE_CLIENT_ID",
  );
  assert.ok(
    googleLogin.response.status < 500,
    "Google Sign-In endpoint returned a server/configuration error",
  );
}

let successfulLogin;
if (fullLogin) {
  const testUser = {
    name: "Local Auth Check",
    email: "local-auth-check@example.test",
    password: "LocalVerifyPassword123!",
  };
  const registration = await requestJson("/api/auth/register", {
    method: "POST",
    body: JSON.stringify(testUser),
  });
  assert.ok(
    registration.response.status === 201 || registration.response.status === 409,
    "Local verification user could not be registered",
  );

  const login = await requestJson("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({
      emailOrUsername: testUser.email,
      password: testUser.password,
    }),
  });
  assert.equal(login.response.status, 200, "Valid local login must return 200");

  const setCookies =
    typeof login.response.headers.getSetCookie === "function"
      ? login.response.headers.getSetCookie()
      : [login.response.headers.get("set-cookie") || ""];
  const sessionHeader = [...setCookies]
    .reverse()
    .find((value) => /^gs_session=[^;]/.test(value));
  assert.ok(sessionHeader, "Valid login must set the user session cookie");
  const sessionCookie = sessionHeader.split(";", 1)[0];

  const me = await requestJson("/api/auth/me", {
    headers: { Cookie: sessionCookie },
  });
  assert.equal(me.response.status, 200, "Session cookie must authenticate /api/auth/me");
  assert.equal(me.body?.data?.user?.email, testUser.email);
  successfulLogin = login.response.status;
}

console.log(
  JSON.stringify(
    {
      ok: true,
      target: target.origin,
      health: health.response.status,
      passwordLogin: passwordLogin.response.status,
      googleLogin: googleLogin.response.status,
      googleAuthEnabled: health.body?.features?.googleAuth === true,
      ...(successfulLogin ? { successfulLogin } : {}),
    },
    null,
    2,
  ),
);
