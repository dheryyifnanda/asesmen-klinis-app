import { readFile, mkdir, writeFile } from "node:fs/promises";
import { runDrawingAiParallel } from "./drawing-ai-parallel.js";

const SYNTHETIC_WEBP = "UklGRiAMAABXRUJQVlA4IBQMAADwSwCdASqAAQABPm02mEikIqKhIhIJ8IANiWlu/HyZMF+PPG2W8UfyP8gPA3+mfkh143gf1q/cvoBPI/Wv6j+XP5GfiT7YPB38H8QL8g/k/9n/L72qHwminoBevXyb/ifyv+tfr159P9J+JvuB4gH8v/pv+x/UT9bvdb+T/9j+8+R99Y/yP6H/AB/EP5h/uful+j78z/2X+F/Jn2HfjX8q/6H+g+AL+Mfyn/b/2z/K/td8m/qU9A/9ZfvfGhltML4Kh6mVDIQEqHUyoZCAlQ6mVDIQEqHUyoZCAlQ6mVDIQEqHUyoZCAlQ6mVDH931B+6/uXlm2X/x07YWh5sjQGbI6l2vofOwg6nbfNq27HV4HEgG9Cqae7CkKQMWKXIx/8viEUBHwFKtABM+W7BNOXxiCqBgFWlsXWnZgUGId9s4f+2ty5EdrwwN4Tlw5MgGI3IQMzzoqZfrX+lO4aKova1uUOx/+S2/5UDxJChBMLhUE8j9t1rvDG7KZrXfSNrYYv2mPARNqRa8dchMaRR6ZdCxGN6kMoSKRLPKwI96ExcQYGkNEmOnP+wolFlfqhNh+9tPOmanbh9v+sxbJ9kPAIZV2oO/ellGUCNIsMC+zZ+bWj4T61TtbXP4x4Avgd/g1MjYJKY7Bzkan1BF9w8KbRur4u2MxIvmSjkrwFMN+ZtZ2j4b/XaYXaQF6TU14HbnzrqOXPi1IiuELz1L1A9Euu0wuyLk5PMcQ3EnMid9JBDC1XrhAMy5YtKVabS8igvetAaL3akHxEuYPc3mPO6zSfBUPUyoZCAlQ6mVDIQEqHUyoZCAlQ6mVDIQEqHUyoZCAlQ6mVDIQEqHUyoZCAlQ6mQgAAP7/ZNAAABTUo9gfTVe8wEvpezQXwgcoWI44mRFLH93GGl/kpAoax9xwxsHxdDR5c4lJhahHponnKNV87EQfDABGRFQz+rUDwuu2adn+m5nNryD5TLBaXD1XLPqjAtksTCYOEf2CHGKYjip8AVLevhGlXa66XZme6MD24+oGNz7/NPB8LfG3GWJy74VntoeQrq6Vnqe/cQWSxZmy2u9CA9cvuY+uu5hV/D42no3/qeWPPMLhpB6ja0S528iIdGPwMgc/1q4iNmCY8ZxCHt+oUs0Q3v3PrCgHdbaPlo9Rj/kmIz4JzMJwKr+r3fOgimjm18/758YMuicwNQ+Ftolpxo6njVJqw0I9K1FLZFBBLl3D1m/F4cP/OfWjJFSHUwjmRsdcucmCmOvhgXWSm4d20jb4xHef4qAikOsvn49J9YKeiOSIUnupxKQJTFUHQ+8jvJTllA7hcK7ZLHu4Jl3YrEqCcWkrYDD3k5HTtlzYW/+UJCM0Tk23rRp3fyI7y4Ow6JP79/JxQj3AQVWLLa6YieJa2JgL7SpC6a9/t3zxOH1RQLSTcjk+jhiWvPrBMFidPYc1MzrpE1KwikQvOgM4moSzADMISLklFgZiH+cSbK9lJnfSmc8D1GfBtZTXesZ7PSgpfb9qCwBidqUnpI4zOvpOlqQEU7KCAWo0l+ctB3RxA1U8l+PP7B9HCIjDRWbkHfG+9tIInYep8hjakQCh0ftQnZfdQaHGTLcE1YUBsIJBuv+D7WzrmJ2FHoxMDLLNPvys0ZOvn5gIZv3iI1+ORXnucqufdx8ZY3xjlnarNHl2XSjoHO0TpU3S5XdcU337c+jczR/RoyeNaOTGCQhz3/1HfOVp5jZooIeJJ9P50XcwcY/KByAcmnjNDfCMR1xL0gkkiC4SUumjAUTF2gEa8FLjHsn3JdcN6M9HxHG5L5gjOQ8yYQmccX8lOCC7OURPEfpoaLgvqzZ8xXHAIcFW8eMERgrc5aLeq0w4ycIGl9tOalYBOxFlRiF8s0IgQ1HZHb5PkBHBg+xzlY7RTiF5h/qSWoeNi/PcY2htsM/BZpUoMVGdYHtbKR2bGJFqLKsUsGIzOnQ6doEKI77JGa0WtuXqcZ22pKo32BnVL7mVmBsxeSi1SnKIH0JXhPPaCGBq6d6GqTv2bAiNyc9xDZJnlaj+YwZBVnTULxbNimHIP14z/C5QtgmBcdgQZn9rSv2OXOmGGrHZu32+WtBDMUk/5F5jPY2ICdqMf2h4sILc6uEcVcb1TMoAZcYkJRDbhjlAGqPVRaTAqTdpzdmUcRxYO2qYeWhNFaVRZp1XXFk3CKai0crfOb5LmevgsNSp9aAJc7eKbynxGr/Oy+PdHGdI3i9+gcIOWbl8Zb6gUgwrv/zo6wuBOUlmEcCIjurmK7oGFxYie5oAE8HmNp8A8zesfLRvPiMez9nRWxdI1Qz+rUEHt/k3mo9zSDhr829jDnDWTOb/cVpZyKdVkg+xbeNjGiYfMDOdVzHxyuiuyzIcbsbIJumAqS1gJ565kgA31S2jVj/atQF3JCEIK4Cio0OAclUfOp4dWq0hMPR0LPak4R/YIcYpiOKnwBUt6+EaVefmj/6HiMLayn5qZswHv0FPvRZvFBhm4KRim55lR0OqKfenYr/zspaio5ReQIioi1hLytDdFB5sd0HoCoaeJiGslFqPG59GSH3uFwNQ32GwBs77Rim2cNIi35LOng291VghFKHCReQOE/4hVNZjKuwRxLfdKgalje2WoE//sqIGPiZYPGq2m+NgvVOFDdc0a7Ka910++Wi6mKoXaWdpZhLLgx+lt3k8F3Uz/T/CzyH9LwkZRaI+OYKi7/wVKtX8Q5/7In7yaFLTQEVT//0NfMsPMafRPbfBYh9oV5SG5vGo720GaheEvOF1IjjyUwqbxSXwjHDW56UEnkbapCEwww/s/6WiMV36SBhtbcUlPPzGhlAkTq7N9kV9kALX9AcSkCUxVBz3pfPUa1H7p95aDujiBqp5CXP8Pu3iZlbVYiDIawUVmaTXVUkhpD04Ksq+w8rSfMADKR19uE2d83AUxDYHrzHhwdpvxqNkJV9HT7nr3maBGOLgQDDHR3R7xEKMFyRyy4GNDwmgXjaTrv7dxyCqbzY2G6oc5WAnyGvr0csnANTbNZs/TQYMn2/ccRMPSASh9d4DIEY4t+KofkdaXEUclviTMGiUYauUIN3+0mIuG6F7IjJyO7+/ndGSJUyC9D8fyCvEISVrIWI1t8q7GtKSzshOW5N/5tadRKZ14KygBAXeaBXyhWXfJRb0f6mOrW7KC8hNl/OcHjBKPZx3t4cVOcYMkkrXwjLDy/3D6GDn0zYHumcAg8k1jaa2+Uy6dKMMPwfqlUnN2fOIXLklEJO+GHFcIJI1T4o+Bz5HiG6Q1eZlgzolhpD5uCicfqNvSRdkcjxjzMRa8W7owPbA3aYUk1YKDcGfHo/cOutO8Tq7Kvm7pU1oypQhBdi5I75gZl0TSoPhd5J24gYwjWEOq2weCmoHzuYq7Hfn7fotk0nrlRIz8jfj2MlJK6DWN5pxKtBDVpooZO7CiA+GZXEBaNYTuJn7chPEZM4dy8YnVe6ndj0Phzv1SYb451pOormNKxGmYWvwxb2JngGeGjBk26xx7+2w3DT+zWjErQOYPJOTx5FicIBPlcP7n4CoarJ9kzQualQ5Hwlm9mRpXs50jLDLrZugRZ0521gioV3nrnHYesA2gCY1v2H4kNL9nfrDw07VzIZCfUzzmO5cd4zUfvINJjEd1Obn7kGuZQmL6496j1WXUZzQFKatgRgXjlWCji9CAgITATDCu8/SBCzOzcWymFzvMNyhNsIgjDu7iKBJcdWKe1Rzow1Pd2GwagfqvM32e5UgTqkhp9DuhiO/gYaBJD4II76ig2znHygoS3DNos2Lb3XcORB//yXqirj6F7MfbXIp5kc5X1ii7ZN42k2J7Hi/L2a0zK7l/CL3ZRAC7A9SGhFPv9J4ZL+GpxCQd1gJtLGqJzQVFusedwncOfs2MdWS6ti2pj9DQYtsOL5EL1JoUD7qMEqa797zUJzfQa0MPsUN3VrfHKzScCJT74B1CP1/AepurwlcUB5hBbPoqAHWnjXgB1yzs2cYl/WGNp2J5DHNfVRP3h50bIovLErAT0u8uvXfT8IDdQ41FvlDdv4JfZZpnDPm7k/pwOnmwrEt587oXITVccMzadn73q2CWQD9PaLsTeq8UmT97NSXiBPP/eSLfHzpMWY4U9AlE/DtmHp3dix8lcOK39NgjmUySqTAUuwO72fPQAAAAA==";
const marker = "SYNTHETIC_CLIENT_MARKER_MUST_NOT_BE_SENT";
const wrangler = await readFile(new URL("./wrangler.toml", import.meta.url), "utf8");
const accountId = wrangler.match(/CLOUDFLARE_ACCOUNT_ID\s*=\s*"([^"]+)"/)?.[1];
if (!accountId) throw new Error("CLOUDFLARE_ACCOUNT_ID tidak ditemukan pada wrangler.toml.");

const requiredSecrets = ["OPENAI_API_KEY", "CLOUDFLARE_API_TOKEN"];
for (const name of requiredSecrets) {
  if (!String(process.env[name] || "").trim()) throw new Error("Secret " + name + " belum tersedia; tidak ada permintaan provider yang dikirim.");
}

const originalFetch = globalThis.fetch;
const outbound = [];
globalThis.fetch = async (url, init = {}) => {
  const target = String(url);
  const bodyText = typeof init.body === "string" ? init.body : "";
  if (bodyText) {
    if (bodyText.includes(marker)) throw new Error("Pemeriksaan privasi gagal: marker sintetis masuk ke payload provider.");
    outbound.push({host:new URL(target).host,bodyBytes:Buffer.byteLength(bodyText)});
  }
  return originalFetch(url, init);
};

const bytes = Buffer.from(SYNTHETIC_WEBP, "base64");
const env = {
  AI_CLINICAL_EXTERNAL_PROVIDERS_ENABLED: "true",
  AI_CLINICAL_CLOUDFLARE_LICENSE_APPROVED: "true",
  AI_CLINICAL_CLOUDFLARE_APPROVED: "true",
  AI_CLINICAL_CLOUDFLARE_MODEL_VALIDATED: "true",
  AI_CLINICAL_OPENAI_APPROVED: "true",
  AI_CLINICAL_OPENAI_MODEL_VALIDATED: "true",
  AI_CLINICAL_CLOUDFLARE_MODEL: "@cf/meta/llama-3.2-11b-vision-instruct",
  OPENAI_API_KEY: process.env.OPENAI_API_KEY,
  AI_CLINICAL_OPENAI_MODEL: "gpt-4.1-mini",
  AI: {
    run: async (model, input) => {
      if (String(input.prompt || "").includes(marker)) throw new Error("Synthetic marker must be redacted.");
      const response = await originalFetch(
        "https://api.cloudflare.com/client/v4/accounts/" + accountId + "/ai/run/" + model,
        {
          method:"POST",
          headers:{
            "Authorization":"Bearer " + process.env.CLOUDFLARE_API_TOKEN,
            "Content-Type":"application/json"
          },
          body:JSON.stringify(input)
        }
      );
      if (!response.ok) throw new Error("Cloudflare Workers AI HTTP " + response.status);
      const payload = await response.json();
      if (payload.success === false || !payload.result) throw new Error("Cloudflare Workers AI returned an unsuccessful response.");
      outbound.push({host:"api.cloudflare.com",bodyBytes:Buffer.byteLength(JSON.stringify(input))});
      return payload.result;
    }
  },
  DRAWING_PHOTOS: {
    get: async () => ({
      body:new Response(bytes).body,
      httpMetadata:{contentType:"image/webp"}
    })
  }
};

let result;
try {
  result = await runDrawingAiParallel({
    env,
    record:{
      clientName:marker,
      answers:{
        story:"Gambar sintetis berisi rumah sederhana, pohon, dan satu figur manusia. " + marker,
        household:"Tidak ada informasi klien nyata.",
        treeDescription:"Pohon digambar dengan batang dan tajuk.",
        personDescription:"Figur manusia sederhana.",
        firstDrawn:"Rumah.",
        feeling:"Netral.",
        anythingElse:"Uji teknis gambar sintetis saja. " + marker
      },
      photos:{house:"synthetic-house",tree:"synthetic-tree",person:"synthetic-person"}
    }
  });
} finally {
  globalThis.fetch = originalFetch;
}

const providers = Object.fromEntries(Object.entries(result.providers).map(([name,p])=>[name,{
  status:p.status,model:p.model,error:p.error,result:p.result
}]));
const summary = {
  mode:"LIVE SYNTHETIC VISION TEST",
  date:new Date().toISOString(),
  syntheticImage:"one generated WebP illustration with a house, tree, and stick figure",
  productionWorkerChanged:false,
  clientDataUsed:false,
  syntheticMarkerSent:false,
  outboundHosts:outbound.map(x=>x.host),
  providers,
  manualReviewRequired:true,
  activationAllowed:false,
  qualityStatus:"requires_manual_rubric_review",
  qualityValidated:false
};
await mkdir("validation-output",{recursive:true});
await writeFile("validation-output/drawing-vision-validation.json",JSON.stringify(summary,null,2),"utf8");
console.log(JSON.stringify({
  status:result.status,
  providers:Object.fromEntries(Object.entries(providers).map(([name,p])=>[name,{status:p.status,model:p.model,error:p.error}])),
  outboundHosts:summary.outboundHosts,
  clientDataUsed:false,
  manualReviewRequired:true
},null,2));
if (result.status !== "completed" || Object.values(providers).some(p=>!p.result || p.status!=="completed")) {
  process.exitCode=1;
}
