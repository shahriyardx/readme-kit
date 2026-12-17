import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "../../../../lib/auth";

const unavailable = () =>
  Response.json(
    { error: "GitHub sign-in is not configured." },
    { status: 503 },
  );
export const { GET, POST } = auth
  ? toNextJsHandler(auth)
  : { GET: unavailable, POST: unavailable };
