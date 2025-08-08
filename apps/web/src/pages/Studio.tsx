import { useLocation } from "react-router-dom";
import { useState } from "react";
import axios from "axios";

type ImageOut = { url: string; label?: string };

export function Studio() {
  const loc = useLocation() as any;
  const [prompt, setPrompt] = useState("Modern open plan with 12 hot desks, 1 meeting pod, warm wood tones");
  const [selected, setSelected] = useState<string | null>(null);
  const [outputs, setOutputs] = useState<ImageOut[]>([]);
  const [size, setSize] = useState("1280x768");
  const [n, setN] = useState(2);
  const [fidelity, setFidelity] = useState<"low"|"medium"|"high">("high");
  const images: string[] = loc.state?.images ?? [];

  async function handleGenerate() {
    if (!selected) return;
    const { data } = await axios.post(`${import.meta.env.VITE_API_URL}/api/generate`, {
      imageUrl: selected,
      prompt: prompt,
      size: size,
      n: n,
      input_fidelity: fidelity
    });
    setOutputs(data.outputs);
  }

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-6">
      <div className="space-y-2">
        <h2 className="text-xl font-semibold">Fit-out Studio</h2>
        <textarea
          className="w-full border p-2 rounded"
          rows={3}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
        />
        <button className="border px-4 py-2 rounded" onClick={handleGenerate} disabled={!selected}>
          Generate variants
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {images.map((src: string) => (
          <button
            key={src}
            className={`border rounded overflow-hidden ${selected === src ? "ring-2 ring-black" : ""}`}
            onClick={() => setSelected(src)}
            title="Use this as the base image"
          >
            <img src={src} className="w-full h-40 object-cover" />
          </button>
        ))}
      </div>

      {outputs.length > 0 && (
        <>
          <h3 className="text-lg font-medium">Results</h3>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {outputs.map((o, i) => (
              <figure key={i} className="border rounded p-2">
                <img src={o.url} className="w-full h-56 object-cover" />
                <figcaption className="text-sm mt-1">{o.label}</figcaption>
              </figure>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
