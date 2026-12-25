
import { useEffect, useState } from "react";
import { testBackend } from "./services/api";

function App() {
  const [message, setMessage] = useState("Connecting to backend...");

  useEffect(() => {
    testBackend()
      .then((data) => {
        console.log("Backend response:", data);
        setMessage("Backend responded successfully!");
      })
      .catch((error) => {
        console.error(error);
        setMessage("Could not connect to backend.");
      });
  }, []);

  return (
    <div>
      <h1>GPT Clone</h1>
      <p>{message}</p>
    </div>
  );
}

export default App;
