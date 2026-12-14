(() => {
  "use strict";
  const { illustrations, methods, budgets, stats, parse, experiment, defaults, parents, influences, peak, hash, viewport, WorkerClass } = WyvernLab;
  const recordings = [
    { name: "opening-uniform", time: 0, peak: 0.09286471152369243 },
    { name: "opening-direct", time: 0, peak: 0.3584095553744297 },
    { name: "opening-direct-32", time: 0, peak: 0.09334797572901025 },
    { name: "opening-uniform-32", time: 0, peak: 0.02122657452202297 },
    { name: "peak-uniform", time: 0.9666666666666667, peak: 0.21731109706398644 },
    { name: "peak-direct", time: 0.9666666666666667, peak: 0.367993339734584 },
    { name: "peak-direct-32", time: 0.9666666666666667, peak: 0.1659563802621083 },
    { name: "peak-uniform-32", time: 0.9666666666666667, peak: 0.012176980366390297 },
  ];
  const $ = (id) => document.getElementById(id);
  const select = (id) => $(id);
  const index = (id) => select(id).selectedIndex;
  const list = (id, items, initial = 0) => {
    select(id).replaceChildren(...items.map((v) => new Option(String(v))));
    select(id).selectedIndex = initial;
  };
  const set = (id, v) => ($(id).textContent = String(v));
  const fmt = (x) => Number(x.toPrecision(4)).toString();
  const num = (x) => x.toLocaleString("en-US", { maximumFractionDigits: 3 });
  const clipName = (name) => name.replace(/^metarig\|/, "");
  illustrations();
  list("codec", [methods[0], methods[1], "Adaptive Smallest Three"]);
  list("bits", budgets, 1);
  let model, exp, scene, parent;
  let s = { ...defaults },
    time = 0,
    playing = !matchMedia("(prefers-reduced-motion: reduce)").matches,
    dirty = true,
    selected = -1,
    isBone = true;
  let worker;
  let lastMetrics = 0;
  const names = ["Vertex error", "Local °", "World °", "Joint shift"];
  const play = (value) => {
    playing = value;
    dirty = true;
    set("play", value ? "Pause" : "Play");
  };
  function seek(t) {
    play(false);
    time = Math.max(0, Math.min(exp.duration, t));
    dirty = true;
  }
  function pick(bone, i) {
    isBone = bone;
    selected = i;
    if (bone) select("bone").selectedIndex = i + 1;
    else select("bone").selectedIndex = 0;
    dirty = true;
  }
  function inspect() {
    if (selected < 0) {
      set("inspect", "Select a joint or click a vertex to see its influences and error.");
      return;
    }
    const line = (a) => Array.from(a).map(fmt).join(", ");
    if (isBone) {
      const id = model.joints[selected],
        a = exp.a.local[id],
        b = exp.b.local[id],
        path = [];
      for (let i = id; i >= 0; i = parent[i]) path.unshift(model.nodes[i].name);
      const children = model.nodes[id].children?.map((i) => model.nodes[i].name).join(", ") || "none";
      set(
        "inspect",
        path.join(" › ") +
          "\nDepth " +
          exp.depths[id] +
          " · Children · " +
          children +
          "\nLocal XYZW · " +
          line(a.rotation.toArray()) +
          " → " +
          line(b.rotation.toArray()) +
          "\nWorld position · " +
          line(a.world.elements.slice(12, 15)) +
          " → " +
          line(b.world.elements.slice(12, 15)) +
          "\nLocal " +
          fmt(exp.metrics[1][selected]) +
          "° · World " +
          fmt(exp.metrics[2][selected]) +
          "° · Shift " +
          fmt(exp.metrics[3][selected]) +
          " · " +
          (model.clips[s.clip].tracks.some((t) => t.id === id && t.path === "rotation") ? exp.widths[id] + " bits" : "No rotation track")
      );
    } else {
      const k = selected * 3;
      set(
        "inspect",
        "Vertex " +
          selected +
          " · " +
          fmt(exp.metrics[0][selected]) +
          " scene units\nWorld position · " +
          line(exp.a.xyz.subarray(k, k + 3)) +
          " → " +
          line(exp.b.xyz.subarray(k, k + 3)) +
          "\nInfluences · " +
          influences(model, selected)
            .map((a) => model.nodes[a.id].name + " " + fmt(100 * a.w) + "%")
            .join(", ")
      );
    }
  }
  function settings() {
    stopSearch();
    const clip = index("clip"),
      adaptive = index("codec") === 2,
      method = adaptive ? 0 : index("codec");
    if (!exp || s.clip !== clip) time = 0;

    const options = adaptive ? budgets.slice(1, -1) : budgets;
    const requested = +$("bits").value;
    const bits = options.reduce((best, n) => (Math.abs(n - requested) < Math.abs(best - requested) ? n : best));
    list("bits", options, options.indexOf(bits));
    set("bitsLabel", adaptive ? "Target bits / key" : "Bits / key");
    s = { clip, method, bits, precision: 15, allocation: adaptive ? 1 : 0, sample: false, fps: +$("fps").value };
    exp = experiment(model, s);
    exp.frame(time);
    $("tiers").hidden = !adaptive;
    if (adaptive) {
      const tiers = new Map();
      exp.allocated.forEach((width, id) => {
        if (!width) return;
        const levels = tiers.get(width) ?? [];
        levels.push(exp.depths[id]);
        tiers.set(width, levels);
      });
      const summary = Array.from(tiers)
        .sort(([a], [b]) => b - a)
        .map(([width, levels]) => {
          const lo = Math.min(...levels),
            hi = Math.max(...levels);
          return "Depth " + lo + (hi > lo ? "–" + hi : "") + " → " + width + " bits";
        });
      set("tiers", summary.length ? summary.join("  ·  ") : "No rotation tracks in this clip.");
    }
    $("time").max = String(exp.duration);
    set(
      "payload",
      exp.count
        ? fmt(100 * (1 - exp.buffer.length / (16 * exp.count))) +
            "% smaller rotation payload · " +
            num(exp.buffer.length) +
            " bytes vs " +
            num(exp.count * 16) +
            " bytes in FP32"
        : "No rotation keys in this clip"
    );
    dirty = true;
  }
  function stopSearch() {
    worker?.terminate();
    worker = undefined;
    set("worstBoneClip", "Worst bone in clip");
    set("worstVertexClip", "Worst vertex in clip");
    $("worstBoneClip").disabled = $("worstVertexClip").disabled = false;
  }
  function searchClip(bone) {
    stopSearch();
    play(false);
    const task = new WorkerClass();
    worker = task;
    const id = bone ? "worstBoneClip" : "worstVertexClip";
    $(id).disabled = true;
    set(id, "Searching…");
    task.onmessage = ({ data }) => {
      if (task !== worker) return;
      stopSearch();
      if (data.error) {
        set("inspect", data.error);
        return;
      }
      seek(data.time);
      pick(bone, data.index);
    };
    task.onerror = () => {
      if (task !== worker) return;
      stopSearch();
      set("inspect", "Could not search this clip.");
    };
    task.postMessage({ model, settings: s, bone });
  }
  function draw(now) {
    const v = exp.frame(time);
    const max = Math.max(1e-7, +$("max").value || 0.1);
    const amp = parseFloat($("amp").value);
    scene.render(exp, v[0], max, amp, $("ghost").checked ? +$("opacity").value / 100 : 0, selected, isBone);
    $("caption").classList.toggle("amplified", amp > 1);
    set("limit", fmt(max));
    set("caption", clipName(model.clips[s.clip].name) + (amp > 1 ? " · " + amp + "× amplified" : ""));
    $("time").value = String(time);
    set("clock", time.toFixed(3) + " s");
    if (dirty || now - lastMetrics > 200) {
      lastMetrics = now;
      inspect();
      $("metrics").innerHTML = v
        .map((a, k) => {
          const t = stats(a),
            row = Object.values(t);
          return "<tr><td>" + names[k] + "</td>" + row.map((a) => "<td>" + fmt(a) + "</td>").join("") + "</tr>";
        })
        .join("");
    }
    dirty = false;
  }
  let last = performance.now();
  function frame(now) {
    if (playing) time = (time + Math.min(0.1, (now - last) / 1000) * parseFloat($("speed").value)) % exp.duration;
    last = now;
    if (playing || dirty || scene.changed()) draw(now);
    animationFrame = requestAnimationFrame(frame);
  }
  function bind() {
    $("opacity").oninput = () => {
      set("opacityValue", $("opacity").value + "%");
      $("ghost").checked = true;
      dirty = true;
    };
    $("play").onclick = () => play(!playing);
    play(playing);
    $("time").oninput = () => {
      const t = +$("time").value;
      seek(t === exp.duration ? t : Math.round(t * s.fps) / s.fps);
    };
    $("prev").onclick = () => seek(time - 1 / s.fps);
    $("next").onclick = () => seek(time + 1 / s.fps);
    $("reset").onclick = () => scene.fit(exp);
    $("clip").onchange = () => {
      settings();
      scene.fit(exp);
    };
    for (const id of ["codec", "bits", "fps"]) $(id).onchange = settings;
    for (const id of ["max", "amp", "ghost"])
      $(id).onchange = () => {
        if (id === "max" && !(+$("max").value >= 1e-7)) $("max").value = "0.1";

        dirty = true;
      };
    $("bone").onchange = () => pick(true, index("bone") - 1);
    $("worstBone").onclick = () => {
      stopSearch();
      play(false);
      pick(true, peak(exp.frame(time)[1]));
    };
    $("worstVertex").onclick = () => {
      stopSearch();
      play(false);
      pick(false, peak(exp.frame(time)[0]));
    };
    $("worstBoneClip").onclick = () => searchClip(true);
    $("worstVertexClip").onclick = () => searchClip(false);
  }
  let animationFrame = 0;
  const fileInput = $("glbFile");
  const openButton = $("openGlb");
  const status = $("glbStatus");

  function closeModel() {
    stopSearch();
    cancelAnimationFrame(animationFrame);
    scene?.dispose();
    scene = model = exp = parent = undefined;
    time = 0;
    selected = -1;
    $("cover").hidden = false;
    $("showFrames").hidden = true;
    $("controls").disabled = true;
    $("ghost").disabled = $("opacity").disabled = true;
    $("ghost").checked = false;
    set("titleModel", "Recorded frames");
    set("glbStatus", "");
    configure(false);
  }

  $("showFrames").onclick = closeModel;
  openButton.onclick = () => fileInput.click();
  fileInput.onchange = async () => {
    const file = fileInput.files[0];
    if (!file) return;
    fileInput.value = "";
    openButton.disabled = $("showFrames").disabled = true;
    status.classList.remove("error");
    set("glbStatus", "Opening " + file.name + "…");
    try {
      if (!/\.glb$/i.test(file.name)) throw Error("Choose a .glb file. Extract ZIP archives first.");
      const next = await parse(await file.arrayBuffer());
      const initial = next.sourceHash === hash ? defaults.clip : 0;
      // Validate the first pose before replacing a working session.
      const preview = experiment(next, { ...defaults, clip: initial });
      preview.frame(0);
      if (!preview.a.xyz.every(Number.isFinite)) throw Error("Invalid vertex positions.");
      const oldCanvas = $("scene");
      const canvas = oldCanvas.cloneNode(false);
      const nextScene = viewport(canvas, next, pick);
      closeModel();
      oldCanvas.replaceWith(canvas);
      model = next;
      scene = nextScene;
      parent = parents(model);
      list(
        "clip",
        model.clips.map((c) => clipName(c.name)),
        initial
      );
      list("bone", ["Select joint", ...model.joints.map((i) => model.nodes[i].name)]);
      select("codec").selectedIndex = 0;
      list("bits", budgets, budgets.indexOf(defaults.bits));
      settings();
      scene.fit(exp);
      set("titleModel", file.name);
      $("cover").hidden = true;
      $("showFrames").hidden = false;
      $("controls").disabled = false;
      $("ghost").disabled = $("opacity").disabled = false;
      if (model.skipped) set("glbStatus", "Skipped " + model.skipped + " incompatible animation clip(s).");
      bind();
      last = performance.now();
      animationFrame = requestAnimationFrame(frame);
    } catch (error) {
      status.classList.add("error");
      set(
        "glbStatus",
        error instanceof SyntaxError || error instanceof TypeError || error instanceof RangeError
          ? "Cannot read this GLB. Check the file and its animation data."
          : error.message
      );
    } finally {
      openButton.disabled = $("showFrames").disabled = false;
    }
  };
  function configure(advanced) {
    $("expert").hidden = !advanced;
    $("advanced").setAttribute("aria-pressed", String(advanced));
    $("simple").setAttribute("aria-pressed", String(!advanced));
    if (!advanced) {
      $("max").value = "0.22";
      select("amp").selectedIndex = 0;

      dirty = true;
    }
  }
  $("simple").onclick = () => configure(false);
  $("advanced").onclick = () => configure(true);
  configure(false);

  const recordSources = new Map(recordings.map((r) => [r.name, new URL(r.name + ".png", $("recordImage").src).href]));
  let shot = "peak",
    methodId = "smallestRecord",
    budgetId = "bits24";
  function showRecording() {
    const direct = methodId === "directRecord";
    const key = shot + (direct ? "-direct" : "-uniform") + (budgetId === "bits32" ? "-32" : "");
    const record = recordings.find((r) => r.name === key);
    const img = document.getElementById("recordImage");
    img.src = recordSources.get(key);
    img.alt = "Wyvern at " + fmt(record.time) + " s, " + methods[Number(direct)] + ", " + $(budgetId).textContent;
    set("recordStats", "Maximum vertex error · " + fmt(record.peak) + " scene units");
    for (const button of document.querySelectorAll("#cover .switch button"))
      button.setAttribute("aria-pressed", String([shot, methodId, budgetId].includes(button.id)));
  }
  for (const button of document.querySelectorAll("#cover .switch button")) {
    button.onclick = () => {
      if (button.parentElement?.id === "recordTime") shot = button.id;
      else if (button.parentElement?.id === "recordMethod") methodId = button.id;
      else budgetId = button.id;
      showRecording();
    };
  }
  showRecording();
})();
