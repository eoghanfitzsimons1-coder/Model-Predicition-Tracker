import { getStore } from "@netlify/blobs";

const STORE_NAME = "prediction-tracker";
const STATE_KEY = "dashboard-state-wdl-v1";

const JSON_HEADERS = {
  "Content-Type": "application/json",
  "Cache-Control": "no-store",
};

export default async (req) => {
  const store = getStore({
    name: STORE_NAME,
    consistency: "strong",
  });

  if (req.method === "GET") {
    try {
      const data = await store.get(STATE_KEY, { type: "json" });
      if (data === null) {
        return new Response(JSON.stringify({ exists: false, data: null }), {
          status: 200,
          headers: JSON_HEADERS,
        });
      }
      return new Response(JSON.stringify({ exists: true, data }), {
        status: 200,
        headers: JSON_HEADERS,
      });
    } catch (err) {
      return new Response(
        JSON.stringify({ error: "Failed to read from Netlify Blobs", details: err.message }),
        { status: 500, headers: JSON_HEADERS }
      );
    }
  }

  if (req.method === "PUT") {
    try {
      const body = await req.json();
      if (!body || !Array.isArray(body.models) || !Array.isArray(body.matches)) {
        return new Response(
          JSON.stringify({ error: "Invalid payload: expected { models: [], matches: [] }" }),
          { status: 400, headers: JSON_HEADERS }
        );
      }

      const payload = {
        models: body.models,
        matches: body.matches,
        updatedAt: new Date().toISOString(),
      };

      await store.setJSON(STATE_KEY, payload);

      return new Response(JSON.stringify({ ok: true, updatedAt: payload.updatedAt }), {
        status: 200,
        headers: JSON_HEADERS,
      });
    } catch (err) {
      return new Response(
        JSON.stringify({ error: "Failed to save to Netlify Blobs", details: err.message }),
        { status: 500, headers: JSON_HEADERS }
      );
    }
  }

  return new Response(JSON.stringify({ error: "Method not allowed" }), {
    status: 405,
    headers: JSON_HEADERS,
  });
};

export const config = {
  path: "/api/tracker",
};