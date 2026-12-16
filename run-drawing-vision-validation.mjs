import { readFile, mkdir, writeFile } from "node:fs/promises";
import { runDrawingAiParallel } from "./drawing-ai-parallel.js";

const SYNTHETIC_WEBP = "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";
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
  AI_CLINICAL_CLOUDFLARE_MODEL: "@cf/qwen/qwen3.8-27b",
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
