import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AudioProvider } from './audio/AudioContext';
import Navbar from './components/Navbar';
import Loader from './components/Loader';
import Home from './pages/Home';
import Explore from './pages/Explore';
import PlanetDetails from './pages/PlanetDetails';
import About from './pages/About';

export default function App() {
  return (
    <AudioProvider>
      <BrowserRouter>
        <Loader />
        <Navbar />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/explore" element={<Explore />} />
          <Route path="/planet/:id" element={<PlanetDetails />} />
          <Route path="/about" element={<About />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </BrowserRouter>
    </AudioProvider>
  );
}
