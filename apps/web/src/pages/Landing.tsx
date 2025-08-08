import { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

export function Landing() {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  async function handleScrape() {
    setLoading(true);
    try {
      const { data } = await axios.post(`${import.meta.env.VITE_API_URL}/api/scrape`, { url });
      navigate("/studio", { state: { images: data.images } });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-2xl mx-auto p-6 space-y-4">
      <h1 className="text-2xl font-semibold">pitch.place</h1>
      <p>Paste a listing URL with photos of unfitted space, or upload a ZIP of images.</p>

      <input
        className="w-full border p-2 rounded"
        placeholder="https://example.com/listing/123"
        value={url}
        onChange={(e) => setUrl(e.target.value)}
      />
      <div className="flex items-center gap-3">
        <button onClick={handleScrape} disabled={!url || loading} className="px-4 py-2 rounded border">
          {loading ? "Scraping…" : "Scrape images"}
        </button>
        <label className="px-4 py-2 rounded border cursor-pointer">
          Upload ZIP
          <input type="file" accept=".zip" className="hidden" onChange={(e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            // TODO: implement upload-to-backend, then navigate with returned image URLs
            alert("ZIP upload stubbed – wire to /api/upload next.");
          }} />
        </label>
      </div>
    </div>
  );
}
