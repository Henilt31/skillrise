import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ThemeProvider } from "./context/ThemeContext";
import { PackProvider } from "./context/PackContext";
import Layout from "./components/Layout";
import Dashboard from "./pages/Dashboard";
import TopicDetail from "./pages/TopicDetail";
import Quiz from "./pages/Quiz";
import Category from "./pages/Category";
import Bookmarks from "./pages/Bookmarks";
import ContinueLearning from "./pages/ContinueLearning";
import Settings from "./pages/Settings";

export default function App() {
  return (
    <ThemeProvider>
      <PackProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<Layout />}>
              <Route path="/" element={<Dashboard />} />
              <Route path="/topic/:slug" element={<TopicDetail />} />
              <Route path="/quiz/:slug" element={<Quiz />} />
              <Route path="/category/:name" element={<Category />} />
              <Route path="/bookmarks" element={<Bookmarks />} />
              <Route path="/continue-learning" element={<ContinueLearning />} />
              <Route path="/settings" element={<Settings />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </PackProvider>
    </ThemeProvider>
  );
}
