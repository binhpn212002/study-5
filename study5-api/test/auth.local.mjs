// Run locally after npm run seed with node --env-file=.env --test test/auth.local.mjs
import { test } from "node:test";
import assert from "node:assert/strict";

const request = (path, body, token) =>
  fetch("http://localhost:3001/api/v1/" + path, {
    method: body ? "POST" : "GET",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    body: JSON.stringify(body),
  });

test("local admin login, authorization and token separation", async () => {
  const email = "admin";
  const password = process.env.SEED_ADMIN_PASSWORD;
  assert.ok(password);
  assert.equal(
    (await request("auth/login", { email, password: "wrong" })).status,
    401,
  );
  const login = await request("auth/login", { email, password });
  assert.equal(login.status, 200);
  const { accessToken, refreshToken } = await login.json();
  assert.equal((await request("users/me")).status, 401);
  assert.equal(
    (await request("users/me", undefined, refreshToken)).status,
    401,
  );
  assert.equal(
    (await request("auth/refresh-token", { refreshToken: accessToken })).status,
    401,
  );
  const refreshed = await request("auth/refresh-token", { refreshToken });
  assert.equal(refreshed.status, 200);
  const profile = await request(
    "users/me",
    undefined,
    (await refreshed.json()).accessToken,
  );
  assert.equal(profile.status, 200);
  const user = await profile.json();
  assert.equal(user.role, "admin");
  assert.ok(!("passwordHash" in user));
  assert.equal((await request("users", undefined, accessToken)).status, 200);
});
