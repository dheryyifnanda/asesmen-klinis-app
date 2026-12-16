import { readFile, mkdir, writeFile } from "node:fs/promises";
import { runDrawingAiParallel } from "./drawing-ai-parallel.js";

const SYNTHETIC_PNG = "iVBORw0KGgoAAAANSUhEUgAAAIAAAACACAIAAABMXPacAAADwElEQVR42u2dPW4bMRBGl4S6VDlC2kBAruAmSOvGVRo3uUfukSaNKzVqBTe5QoAgbY7gKvWmICJQqzWXyx2SQ+p9na3VmvreDDn8WcuM4zigerJYAAAAIAAAAAEAAKi8dlggKGOM/2PMHAsAktaPvz7N/DKIwTATFnF/Yv3Fq/tTwGTGgLzuu7SYdE0AoAq6mfBfTAIAkAEAQAAAAErSOI5mf1oeq1+fCgCADOg9CcIzYZYixCYEw/Va0P40sBZUHoOfHMtvAQBjAAAQAACAAAAABAAAIAAAAAEAAFIKHIlB2QEYY37cf4RBHQDO/WEYYFABwNl9JxgUBTBxHwZFAcy6D4NCAALuwyA7gEX3YZARQKT7MMgCYJX7MBAGkOA+DMQAJLsPAwEAG92HwaDkMVXHQMkRsdloyNe29I8tEv6+7o7PdRksJmKO5iUCEHe/LgPf+ofvn68vODw+ZcKQAiCT+7UYnN2ftX4Wg2ALrSr3y4/J8e771wi20KpyvzCDVe5nYmC1uV8+D+LdT7teBkBJ98swcDdPc9O9S6R5Vqf7uRlscV+WgVXr/o3Mk61m9zMxUHU3q9z9fHmwfSwVGY2tfvf77ot2gbS6Oz5ra66eNbtCSxGOxN8/x4pNfPPuXnD2v73+mV2fSG4eh3N1V0GozhjQan+6/j8FkAEZ6/Emqibbmfvjf7XCYF0X5AqSgBLqpcA9I+/mu+/3P+73yivX1WPAt98vr7305f3btEbM3nPt3a5dPjOgC0IAuEwUf5O94iyMKogMkAvqieOzIzMASjBwWnR/ey8k0o/10wXNVkGRV8r+3dsdhP0pWCur1jdahm6vhbbXP4kTseTZVuF7xjAwxhwenxL2BqTcH7rckIn57qJJpbSKgewJ0d66oFW1/9nB+L5I/Hyu7dX9SBKrGOQ4HS3fBS2umKbdcPEzb3mypeLzAVl2xL4+fAi9eviZL/AnK6CRa9HuGvfGQCrkKG133XQ7E3f8/YBI73wMBazvAUB4ycE3dNW2zCSDxVO2k0E4crlN+fZkwwCcs/F9i04GbZeh8b1KPC0A1KcFgBsSAAAAAAQAACAAyE6PW3mgrMMM8LfmAVAn/BtKAttf+Gue9/YMYDbeOZ5eJ/wbSgLbcfg3kQQ9nw1tIgls3+GvPwlsx+HfRBLY7sNfeRJEnYqIOWu1SrI3XIxxzY9L5jmYlfMcR3Jc63xgeLcxuNR2/a18kIug4OsUyocO+wGaMgBRhgIAAQAACAAAQAAAAAIAABAAAIAAAAAEgC71D/Fj8VKfDCSNAAAAAElFTkSuQmCC";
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
let cloudflareDiagnostic = null;
globalThis.fetch = async (url, init = {}) => {
  const target = String(url);
  const bodyText = typeof init.body === "string" ? init.body : "";
  if (bodyText) {
    if (bodyText.includes(marker)) throw new Error("Pemeriksaan privasi gagal: marker sintetis masuk ke payload provider.");
    outbound.push({host:new URL(target).host,bodyBytes:Buffer.byteLength(bodyText)});
  }
  return originalFetch(url, init);
};

const bytes = Buffer.from(SYNTHETIC_PNG, "base64");
const env = {
  AI_CLINICAL_EXTERNAL_PROVIDERS_ENABLED: "true",
  AI_CLINICAL_CLOUDFLARE_LICENSE_APPROVED: "true",
  AI_CLINICAL_QWEN_LICENSE_APPROVED: "true",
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
      outbound.push({host:"api.cloudflare.com",bodyBytes:Buffer.byteLength(JSON.stringify(input))});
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
      const payload = await response.json().catch(() => ({}));
      if (!response.ok || payload.success === false || !payload.result) {
        cloudflareDiagnostic = {
          httpStatus:response.status,
          errors:Array.isArray(payload.errors) ? payload.errors.map(item => ({
            code:item?.code ?? null,
            message:String(item?.message || "Unknown provider error").slice(0,300)
          })) : [],
          hasResult:Boolean(payload.result)
        };
        throw new Error("Cloudflare Workers AI request failed; see sanitized diagnostic.");
      }
      return payload.result;
    }
  },
  DRAWING_PHOTOS: {
    get: async () => ({
      body:new Response(bytes).body,
      httpMetadata:{contentType:"image/png"}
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
  syntheticImage:"one generated PNG illustration with a house, tree, and stick figure",
  productionWorkerChanged:false,
  clientDataUsed:false,
  syntheticMarkerSent:false,
  outboundHosts:outbound.map(x=>x.host),
  providerDiagnostics:{cloudflare:cloudflareDiagnostic},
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
  providerDiagnostics:summary.providerDiagnostics,
  clientDataUsed:false,
  manualReviewRequired:true
},null,2));
if (result.status !== "completed" || Object.values(providers).some(p=>!p.result || p.status!=="completed")) {
  process.exitCode=1;
}
