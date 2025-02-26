"use client";

import React, { useState } from "react";
import axios from "axios";

const PredictionTester = () => {
  const [predictions, setPredictions] = useState([]);
  const [error, setError] = useState("");

  const handlePredict = async () => {
    console.log("[DEBUG] Predict button clicked. Calling /test_predictions endpoint...");
    try {
      const response = await axios.get("http://127.0.0.1:5000/test_predictions", { withCredentials: true });
      console.log("[DEBUG] Received response:", response.data);
      setPredictions(response.data.predictions);
      setError("");
    } catch (err) {
      console.error("Prediction error:", err);
      setError("Failed to fetch predictions.");
    }
  };
  
  return (
    <div>
      <h1>Test Prediction Model</h1>
    <button onClick={handlePredict} style={{ backgroundColor: "red", color: "white" }}>Predict</button>
      {error && <p style={{ color: "red" }}>{error}</p>}
      <ul>
        {predictions.map((p, index) => (
          <li key={index} style={{ color: "white" }}>
            <strong>Item:</strong> {p.item_name} | <strong>Last Purchased:</strong> {p.last_purchased} | <strong>Predicted Next Purchase:</strong> {p.predicted_next_purchase}
          </li>
        ))}
      </ul>
    </div>
  );
};

export default PredictionTester;
