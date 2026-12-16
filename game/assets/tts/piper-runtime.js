/* IDOL PINGUIN — live Piper VITS browser runtime.
 * Speech is synthesized from text with the locally bundled phonemizer and ONNX model.
 * No dialogue WAV/OGG files and no remote TTS service are used.
 */
(() => {
  "use strict";
  const BASE = "./assets/tts/";
  const PHONEMIZER_BASE = BASE + "vendor/phonemize/";
  const ORT_BASE = BASE + "vendor/ort/";
  const PHONEME = { bos: "^", eos: "$" };
  let phonemizerPromise = null;
  const diagnostics = { phase: "idle", lastError: null, phonemizeCalls: 0, inferenceCalls: 0, lastInput: "", lastPhonemeCount: 0, lastOutputSamples: 0 };
  window.IDOL_PIPER_DEBUG = diagnostics;

  if (!window.ort) throw new Error("Local ONNX Runtime Web did not load.");
  // This is the standard WASM-only build. Pin both runtime assets explicitly:
  // JSEP variants are for WebGPU/WebNN and are not used by this CPU inference path.
  // ONNX Runtime requires absolute URLs for its dynamically imported WASM module
  // and binary. Relative strings resolve against the ORT loader module, not the
  // page root, which made Firefox request a duplicated /assets/tts path.
  const ORT_WASM_URL = new URL(ORT_BASE + "ort-wasm-simd-threaded.wasm", document.baseURI).href;
  const ORT_MJS_URL = new URL(ORT_BASE + "ort-wasm-simd-threaded.mjs", document.baseURI).href;
  ort.env.wasm.wasmPaths = {
    wasm: ORT_WASM_URL,
    mjs: ORT_MJS_URL
  };
  ort.env.wasm.numThreads = 1;

  function getPhonemizer() {
    if (phonemizerPromise) return phonemizerPromise;
    if (typeof window.createPiperPhonemize !== "function") {
      throw new Error("Local Piper phonemizer WASM did not load.");
    }
    const output = [];
    diagnostics.phase = "initializing-phonemizer-wasm";
    phonemizerPromise = window.createPiperPhonemize({
      print: line => {
        try { output.push(JSON.parse(line)); }
        catch (error) { console.warn("[Piper phonemizer output]", line, error); }
      },
      printErr: message => console.warn("[Piper phonemizer]", message),
      locateFile: file => PHONEMIZER_BASE + file
    }).then(module => {
      diagnostics.phase = "phonemizer-wasm-ready";
      module.__phonemize = (text, language) => {
        diagnostics.phase = "phonemizing-text";
        diagnostics.phonemizeCalls++;
        diagnostics.lastInput = String(text).slice(0, 160);
        output.length = 0;
        // piper_phonemize's WASM CLI accepts JSON through --input, not stdin.
        // Each item is an object with a text field; output is emitted through print().
        const code = module.callMain([
          "--espeak_data", "/espeak-ng-data",
          "--language", language,
          "--input", JSON.stringify([{ text: String(text).trim() }])
        ]);
        if (code !== 0 || !output.length) {
          throw new Error("Piper eSpeak phonemizer failed with exit code " + code);
        }
        const record = output[output.length - 1];
        diagnostics.lastPhonemeCount = record.phoneme_ids?.length || 0;
        diagnostics.phase = "phonemized";
        if (!Array.isArray(record.phoneme_ids) || !record.phoneme_ids.length) {
          throw new Error("Piper eSpeak phonemizer returned no phoneme_ids.");
        }
        return record.phoneme_ids;
      };
      return module;
    });
    return phonemizerPromise;
  }

  async function fetchJson(url) {
    const response = await fetch(url, { cache: "no-store" });
    if (!response.ok) throw new Error("Cannot load local TTS configuration: " + url + " (" + response.status + ")");
    return response.json();
  }

  async function fetchModel(url, onProgress) {
    const response = await fetch(url, { cache: "no-store" });
    if (!response.ok) throw new Error("Cannot load local Piper model: " + url + " (" + response.status + ")");
    const total = Number(response.headers.get("content-length") || 0);
    if (!response.body || !response.body.getReader) {
      const buffer = await response.arrayBuffer();
      onProgress?.(buffer.byteLength, total || buffer.byteLength);
      return buffer;
    }
    const reader = response.body.getReader();
    const chunks = [];
    let received = 0;
    while (true) {
      const result = await reader.read();
      if (result.done) break;
      chunks.push(result.value);
      received += result.value.byteLength;
      onProgress?.(received, total);
    }
    const buffer = new Uint8Array(received);
    let offset = 0;
    for (const chunk of chunks) { buffer.set(chunk, offset); offset += chunk.byteLength; }
    return buffer.buffer;
  }

  function splitSentences(ids, eosId) {
    const sentences = [];
    let current = [];
    for (const raw of ids) {
      const id = Number(raw);
      current.push(id);
      if (id === eosId) {
        if (current.length > 2) sentences.push(current);
        current = [];
      }
    }
    if (current.length > 2) sentences.push(current);
    if (!sentences.length) throw new Error("Piper returned no phoneme IDs for this dialogue line.");
    return sentences;
  }

  async function createEngine(model, onProgress) {
    diagnostics.phase = "loading-voice-config";
    const config = await fetchJson(BASE + model.config);
    if (!config.phoneme_id_map || !config.audio || !config.espeak) {
      throw new Error("The selected Piper voice configuration is incomplete.");
    }
    diagnostics.phase = "loading-onnx-model";
    const modelBuffer = await fetchModel(BASE + model.model, onProgress);
    diagnostics.phase = "creating-onnx-session";
    const session = await ort.InferenceSession.create(modelBuffer, {
      executionProviders: ["wasm"],
      graphOptimizationLevel: "all"
    });
    diagnostics.phase = "initializing-phonemizer";
    const phonemizer = await getPhonemizer();
    diagnostics.phase = "piper-engine-ready";
    const sampleRate = Number(config.audio.sample_rate || model.sample_rate || 22050);
    const defaults = config.inference || {};
    const eosValues = config.phoneme_id_map[PHONEME.eos] || [2];
    const eosId = Number(eosValues[0]);

    async function infer(sentenceIds, options) {
      const ids = BigInt64Array.from(sentenceIds, value => BigInt(value));
      const feeds = {
        input: new ort.Tensor("int64", ids, [1, ids.length]),
        input_lengths: new ort.Tensor("int64", BigInt64Array.from([BigInt(ids.length)]), [1]),
        scales: new ort.Tensor("float32", Float32Array.from([
          Number(options.noiseScale ?? defaults.noise_scale ?? 0.667),
          Number(options.lengthScale ?? 1.0),
          Number(options.noiseW ?? defaults.noise_w ?? 0.8)
        ]), [3])
      };
      if (config.speaker_id_map && Object.keys(config.speaker_id_map).length) {
        const speakerId = Number(options.speakerId ?? 0);
        feeds.sid = new ort.Tensor("int64", BigInt64Array.from([BigInt(speakerId)]), [1]);
      }
      diagnostics.phase = "onnx-inference";
      diagnostics.inferenceCalls++;
      const result = await session.run(feeds);
      if (!result.output || !result.output.data) {
        throw new Error("Piper ONNX model returned no waveform output.");
      }
      const waveform = Float32Array.from(result.output.data);
      diagnostics.lastOutputSamples = waveform.length;
      diagnostics.phase = "waveform-created";
      return waveform;
    }

    return {
      id: model.id,
      config,
      sampleRate,
      async synthesize(text, options = {}) {
        const clean = String(text || "").trim();
        if (!clean) throw new Error("Cannot synthesize an empty dialogue line.");
        diagnostics.phase = "synthesizing-text";
        const result = phonemizer.__phonemize(clean, config.espeak.voice || "en-us");
        const ids = result;
        const sentences = splitSentences(ids, eosId);
        const silenceSamples = Math.round(sampleRate * Number(options.sentenceSilence ?? 0.16));
        const gap = new Float32Array(Math.max(0, silenceSamples));
        const chunks = [];
        let total = 0;
        for (let index = 0; index < sentences.length; index++) {
          const pcm = await infer(sentences[index], options);
          if (!pcm.length) throw new Error("Piper returned an empty audio waveform.");
          chunks.push(pcm);
          total += pcm.length;
          if (index < sentences.length - 1 && gap.length) {
            chunks.push(gap);
            total += gap.length;
          }
        }
        const output = new Float32Array(total);
        let offset = 0;
        for (const chunk of chunks) { output.set(chunk, offset); offset += chunk.length; }
        diagnostics.phase = "speech-ready";
        return { samples: output, sampleRate };
      },
      dispose() { session.release(); }
    };
  }

  window.IDOL_PIPER = Object.freeze({
    createEngine,
    getPhonemizer,
    version: "Piper VITS / ONNX Runtime Web 1.31.1 / local eSpeak-ng WASM"
  });
})();
