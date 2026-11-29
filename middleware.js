import { next, rewrite } from "@vercel/functions";
import { inSeason, pageFile } from "./seasonal/og-share.mjs";

export const config = {
  matcher: ["/((?!api/|seasonal/|assets/|brand_assets/|guides/|chat/|tools/).*)"],
};

export default function middleware(request) {
  const url = new URL(request.url);
  // Old link /coaching?plan=Physique OS. Case sensitive, same as serve.mjs and .htaccess.
  // %20 and + both decode to a space. vercel.json cannot drop the whole query string,
  // so this response sets Location to /rebuild with no query.
  // /coaching/ is handled here too. The old vercel.json rule ran first and kept the query.
  if (request.method === "GET" || request.method === "HEAD") {
    if (url.pathname === "/coaching/" || url.pathname === "/coaching") {
      if (url.searchParams.get("plan") === "Physique OS") {
        return new Response(null, {
          status: 308,
          headers: { Location: "/rebuild" },
        });
      }
    }
    if (url.pathname === "/coaching/") {
      return new Response(null, {
        status: 308,
        headers: { Location: "/coaching" + url.search },
      });
    }
  }
  if (request.method !== "GET" && request.method !== "HEAD") return next();
  if (url.pathname.includes(".")) return next();
  if (!inSeason() || !pageFile(url.pathname)) return next();

  const dest = new URL(request.url);
  dest.pathname = "/api/season-html";
  dest.search = "";
  dest.searchParams.set("path", url.pathname);
  return rewrite(dest);
}
