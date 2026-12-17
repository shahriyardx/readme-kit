import { account } from "../../../lib/account";
export async function GET(req: Request) {
  const result = await account(new URL(req.url).searchParams.get("user") || "");
  if ("error" in result)
    return Response.json(result, { status: result.status });
  return Response.json(result, {
    headers: { "Cache-Control": "public,max-age=60,s-maxage=600" },
  });
}
