import "./App.css";
import { Ice } from "./views/ice";
import { Admin } from "./views/admin";

function App() {
  // firebase.json already rewrites every path to index.html, so a plain
  // pathname check is enough - no router dependency needed.
  const isAdmin = window.location.pathname.replace(/\/+$/, "") === "/admin";
  return <>{isAdmin ? <Admin /> : <Ice />}</>;
}

export default App;
