import { cookies } from "next/headers";
import { api, sessionName } from "@/components/auth/session";

async function proxy(
  req: Request,
  ctx: { params: Promise<{ path: string[] }> },
) {
  const token = (await cookies()).get(sessionName("admin"))?.value;
  if (!token) return Response.json({ error: "Sesi berakhir" }, { status: 401 });
  const { path } = await ctx.params;
  if (
    ![
      "admin",
      "laporan",
      "siswa",
      "lokasi",
      "kategori",
      "lantai",
      "gedung",
      "ruang-kelas",
      "peta",
    ].includes(path[0]) ||
    path.some((p) => !p || p === "." || p === ".." || p.includes("/"))
  )
    return new Response(null, { status: 404 });
  const method = req.method;
  if (method !== "GET" && req.headers.get("x-facilink") !== "admin")
    return new Response(null, { status: 403 });
  const headers = new Headers({ Authorization: "Bearer " + token });
  const type = req.headers.get("content-type");
  if (type) headers.set("content-type", type);
  try {
    const res = await fetch(
      api +
        "/api/" +
        path.map(encodeURIComponent).join("/") +
        new URL(req.url).search,
      {
        method,
        headers,
        cache: "no-store",
        redirect: "error",
        body: method === "GET" ? undefined : await req.arrayBuffer(),
        signal: AbortSignal.timeout(60000),
      },
    );
    const out = new Headers({
      "cache-control": "private, no-store",
      "x-content-type-options": "nosniff",
    });
    for (const key of ["content-type", "content-disposition"])
      if (res.headers.has(key)) out.set(key, res.headers.get(key)!);
    return new Response(res.body, { status: res.status, headers: out });
  } catch {
    return Response.json(
      { error: "Server FaciLink tidak dapat dijangkau." },
      { status: 502 },
    );
  }
}
export {
  proxy as GET,
  proxy as PATCH,
  proxy as PUT,
  proxy as POST,
  proxy as DELETE,
};
