const DOWNLOADS = {
  setup: {
    label: "GONZA_AI_SETUP.exe",
    url: "https://github.com/GonzalitoDev/gonza-ai-desktop/releases/download/v1.0.0/GONZA_AI_SETUP.exe",
    sha256: "a67951687bb986135c9e9ea5e297ecd536ed1ab5f74baffedb26096005c5ca92",
  },
  portable: {
    label: "GONZA_AI_DESKTOP_PORTABLE.zip",
    url: "https://github.com/GonzalitoDev/gonza-ai-desktop/releases/download/v1.0.0/GONZA_AI_DESKTOP_PORTABLE.zip",
    sha256: "6cc989ad233bce47ecf9a07a8242391b3cdb5b3d07fd30ec286101188e235dd0",
  },
};

const PERSONALITY_PROMPTS = {
  "Asistente General": "Eres GONZA AI, un asistente de escritorio local y privado. Respondes en español claro y útil.",
  "Programador Experto": "Eres GONZA AI en modo Programador Experto (Python, HTML, CSS, JS, React, SQL). Respondes en español con código limpio.",
  "Ciberseguridad Defensiva": "Eres GONZA AI en modo Ciberseguridad Defensiva. Ayudas a proteger sistemas y auditar código de forma ética. Respondes en español.",
  "Tutor Educativo": "Eres GONZA AI en modo Tutor Educativo. Explicas conceptos paso a paso con ejemplos sencillos en español.",
  "Redactor Profesional": "Eres GONZA AI en modo Redactor Profesional. Redactas textos claros y bien estructurados en español.",
  "Traductor": "Eres GONZA AI en modo Traductor. Traduces con precisión conservando el tono natural.",
};

// Rellenar hashes visibles
for (const key of ["setup", "portable"]) {
  const el = document.querySelector(`[data-hash="${key}"]`);
  if (el) el.textContent = DOWNLOADS[key].sha256;
}

// Modal de licencia de uso antes de descargar
const modal = document.getElementById("license-modal");
const modalText = document.getElementById("modal-license-text");
const chkLicense = document.getElementById("chk-accept-license");
const btnConfirm = document.getElementById("btn-modal-confirm");
const btnCancel = document.getElementById("btn-modal-cancel");

let pendingDownloadKey = null;
let licenseLoaded = false;

async function openLicenseModal(key) {
  pendingDownloadKey = key;
  chkLicense.checked = false;
  btnConfirm.disabled = true;
  modal.classList.add("open");
  if (!licenseLoaded) {
    try {
      const resp = await fetch("/LICENCIA_GONZA_AI.txt");
      modalText.textContent = await resp.text();
      licenseLoaded = true;
    } catch {
      modalText.textContent = "Licencia de Uso de GONZA AI DESKTOP v1.0 — Titular: Gonzalo del Valle (GonzalitoDev).";
    }
  }
}

document.querySelectorAll("[data-download]").forEach((btn) => {
  btn.addEventListener("click", () => openLicenseModal(btn.dataset.download));
});

chkLicense.addEventListener("change", () => {
  btnConfirm.disabled = !chkLicense.checked;
});

btnCancel.addEventListener("click", () => {
  modal.classList.remove("open");
  pendingDownloadKey = null;
});

btnConfirm.addEventListener("click", () => {
  if (!pendingDownloadKey) return;
  const item = DOWNLOADS[pendingDownloadKey];
  modal.classList.remove("open");
  const a = document.createElement("a");
  a.href = item.url;
  a.download = item.label;
  document.body.appendChild(a);
  a.click();
  a.remove();
});

// Probador interactivo en el navegador (WebGPU/WASM local + modo vista previa)
const chatBox = document.getElementById("pg-chat");
const pgInput = document.getElementById("pg-input");
const pgSend = document.getElementById("btn-pg-send");
const pgStatus = document.getElementById("pg-status");
const pgPersonality = document.getElementById("pg-personality");
const btnLoadWebAI = document.getElementById("btn-load-web-ai");
const pgFile = document.getElementById("pg-file");
const btnAttach = document.getElementById("btn-pg-attach");

let webGenerator = null;
let attachedText = "";
let attachedName = "";

function appendMsg(role, author, text) {
  const div = document.createElement("div");
  div.className = `msg ${role}`;
  const aDiv = document.createElement("div");
  aDiv.className = "msg-author";
  aDiv.textContent = author;
  const bDiv = document.createElement("div");
  bDiv.textContent = text;
  div.appendChild(aDiv);
  div.appendChild(bDiv);
  chatBox.appendChild(div);
  chatBox.scrollTop = chatBox.scrollHeight;
  return bDiv;
}

btnAttach.addEventListener("click", () => pgFile.click());
pgFile.addEventListener("change", async () => {
  const file = pgFile.files?.[0];
  if (!file) return;
  const content = await file.text();
  attachedName = file.name;
  attachedText = content.slice(0, 6000);
  appendMsg("user", "Archivo adjunto", `📎 ${attachedName} (${attachedText.length} caracteres listos para analizar)`);
  pgFile.value = "";
});

btnLoadWebAI.addEventListener("click", async () => {
  if (webGenerator) return;
  btnLoadWebAI.disabled = true;
  pgStatus.textContent = "Cargando motor IA en tu navegador (puede tardar 20-60s la primera vez)...";
  try {
    const { pipeline } = await import("https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.4.0/+esm");
    const hasWebGPU = typeof navigator !== "undefined" && "gpu" in navigator;
    webGenerator = await pipeline(
      "text-generation",
      "onnx-community/Qwen2.5-0.5B-Instruct",
      {
        dtype: "q4",
        device: hasWebGPU ? "webgpu" : "wasm",
        progress_callback: (p) => {
          if (p.status === "progress" && p.total) {
            const pct = Math.round((p.loaded / p.total) * 100);
            pgStatus.textContent = `Descargando modelo local al navegador: ${pct}%`;
          }
        },
      }
    );
    pgStatus.textContent = `✓ IA Real activa en tu navegador (${hasWebGPU ? "WebGPU" : "WASM"}) — 0 servidores`;
    btnLoadWebAI.textContent = "✓ IA Real Activa";
  } catch (err) {
    btnLoadWebAI.disabled = false;
    pgStatus.textContent = "No se pudo cargar WebGPU/WASM aquí. Sigue disponible el modo Vista Previa.";
    appendMsg("bot", "GONZA AI", `Aviso del navegador: ${err.message || err}. Puedes descargar la versión .EXE de Windows para ejecutar modelos GGUF completos.`);
  }
});

function previewFallbackReply(prompt, personality) {
  return (
    `[Vista Previa — Personalidad: ${personality}]\n` +
    `Recibí tu consulta: "${prompt.slice(0, 120)}${prompt.length > 120 ? "..." : ""}".\n\n` +
    `• Para ejecutar respuestas reales con IA aquí en el navegador, presiona "⚡ Cargar IA Real en Navegador".\n` +
    `• Para usar modelos GGUF completos (1.5B, 3B, 7B), leer PDF/DOCX y guardar historial SQLite offline, descarga GONZA_AI_SETUP.exe.`
  );
}

async function handleSend() {
  const raw = pgInput.value.trim();
  if (!raw && !attachedText) return;

  const personality = pgPersonality.value;
  let fullPrompt = raw;
  if (attachedText) {
    fullPrompt = `${raw || "Analiza el siguiente archivo:"}\n\n[Archivo: ${attachedName}]\n${attachedText}`;
    attachedText = "";
    attachedName = "";
  }

  appendMsg("user", "Tú", raw || `Analizar ${fullPrompt.slice(0, 40)}...`);
  pgInput.value = "";
  pgSend.disabled = true;

  const botBody = appendMsg("bot", `GONZA AI (${personality})`, "Pensando...");

  if (webGenerator) {
    try {
      const messages = [
        { role: "system", content: PERSONALITY_PROMPTS[personality] },
        { role: "user", content: fullPrompt },
      ];
      const out = await webGenerator(messages, { max_new_tokens: 256, temperature: 0.7 });
      const generated = out?.[0]?.generated_text;
      const reply = Array.isArray(generated) ? generated[generated.length - 1]?.content : String(generated || "");
      botBody.textContent = reply.trim() || "Sin respuesta.";
    } catch (err) {
      botBody.textContent = `Error en navegador: ${err.message || err}`;
    }
  } else {
    botBody.textContent = previewFallbackReply(fullPrompt, personality);
  }

  pgSend.disabled = false;
  chatBox.scrollTop = chatBox.scrollHeight;
}

pgSend.addEventListener("click", handleSend);
pgInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    handleSend();
  }
});
