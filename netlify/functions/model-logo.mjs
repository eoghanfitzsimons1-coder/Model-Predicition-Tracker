import { getStore } from "@netlify/blobs";

const STORE_NAME = "model-logos";
const MAX_BYTES = 2 * 1024 * 1024; // 2 MB
const ALLOWED_TYPES = new Set(["image/png", "image/jpeg"]);

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });

export default async (req, context) => {
  const id = context.params?.id;
  if (!id || !/^[a-zA-Z0-9_-]{1,120}$/.test(id)) {
    return json({ error: "Invalid model id" }, 404);
  }

  const store = getStore({ name: STORE_NAME, consistency: "strong" });

  if (req.method === "GET") {
    const entry = await store.getWithMetadata(id, { type: "arrayBuffer" });
    if (!entry) return new Response("Not found", { status: 404 });
    return new Response(entry.data, {
      status: 200,
      headers: {
        "Content-Type": entry.metadata?.contentType || "image/png",
        // URLs carry a version query param, so the image can be cached long-term
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  }

  if (req.method === "PUT") {
    const contentType = (req.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
    if (!ALLOWED_TYPES.has(contentType)) {
      return json({ error: "Only PNG or JPG images are allowed" }, 415);
    }
    const data = await req.arrayBuffer();
    if (!data.byteLength) return json({ error: "Empty file" }, 400);
    if (data.byteLength > MAX_BYTES) return json({ error: "Image must be 2 MB or smaller" }, 413);

    await store.set(id, data, { metadata: { contentType } });
    const version = Date.now().toString(36);
    return json({ ok: true, url: `/api/model-logo/${id}?v=${version}` });
  }

  if (req.method === "DELETE") {
    await store.delete(id);
    return json({ ok: true });
  }

  return json({ error: "Method not allowed" }, 405);
};

export const config = {
  path: "/api/model-logo/:id",
};
