import { repository } from "../../../lib/github";
export async function GET(req: Request) {
  const result = await repository(
    new URL(req.url).searchParams.get("repo") || "",
  );
  if ("error" in result)
    return Response.json(result, { status: result.status });
  return Response.json(result, {
    headers: { "Cache-Control": "public,max-age=60,s-maxage=600" },
  });
}
