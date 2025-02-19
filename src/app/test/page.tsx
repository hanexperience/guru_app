"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000";

export default function TestPredictions() {
  const [predictions, setPredictions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  const runPredictions = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API_URL}/test_predictions`, {
        method: "GET",
        credentials: "include",
      });
      if (!res.ok) {
        const err = await res.text();
        throw new Error(err);
      }
      const data = await res.json();
      setPredictions(data.predictions);
    } catch (err: any) {
      setError(err.message || "An error occurred.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen p-8 bg-gray-100">
      <h1 className="text-3xl font-bold mb-4">Test Predictions</h1>
      <p className="mb-4">Click the button below to run predictions on your existing grocery items.</p>
      <button
        onClick={runPredictions}
        className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
      >
        {loading ? "Running Predictions..." : "Run Predictions"}
      </button>
      {error && <p className="mt-4 text-red-600">{error}</p>}
      {predictions.length > 0 && (
        <div className="mt-8">
          <h2 className="text-2xl font-semibold mb-2">Prediction Results</h2>
          <table className="min-w-full bg-white border">
            <thead>
              <tr>
                <th className="border p-2">Item Name</th>
                <th className="border p-2">Last Purchased</th>
                <th className="border p-2">Predicted Next Purchase</th>
              </tr>
            </thead>
            <tbody>
              {predictions.map((p, index) => (
                <tr key={index}>
                  <td className="border p-2">{p.item_name}</td>
                  <td className="border p-2">{p.last_purchased}</td>
                  <td className="border p-2">{p.predicted_next_purchase}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
