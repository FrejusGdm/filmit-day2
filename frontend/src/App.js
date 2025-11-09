import { useEffect } from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import axios from "axios";
import { LoginPage } from "./components/LoginPage";
import { SignUpPage } from "./components/SignUpPage";
import { LandingPage } from "./components/LandingPage";
import { WorkspaceEnhanced } from "./components/WorkspaceEnhanced";
import { DirectorHome } from "./components/DirectorHome";
import { ContentStudio } from "./components/ContentStudio";
import { DirectorProjects } from "./components/DirectorProjects";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { AuthProvider } from "./context/AuthContext";
import { Toaster } from "./components/ui/sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Home = () => {
  const helloWorldApi = async () => {
    try {
      const response = await axios.get(`${API}/`);
      console.log(response.data.message);
    } catch (e) {
      console.error(e, `errored out requesting / api`);
    }
  };

  useEffect(() => {
    helloWorldApi();
  }, []);

  return <LandingPage />;
};

function App() {
  return (
    <div className="App">
      <Toaster position="top-right" richColors />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/workspace" element={<WorkspaceEnhanced />} />
          <Route path="/director" element={<DirectorHome />} />
          <Route path="/director/studio/:projectId" element={<ContentStudio />} />
          <Route path="/director/projects" element={<DirectorProjects />} />
        </Routes>
      </BrowserRouter>
    </div>
  );
}

export default App;