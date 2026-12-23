import { createContext, useCallback, useContext, useState } from 'react';
import { spaceAudio } from './spaceAudioEngine';

const SpaceAudioContext = createContext(null);

export function AudioProvider({ children }) {
  const [soundOn, setSoundOn] = useState(false);
  const [masterVolume, setMasterVolState] = useState(0.75);
  const [ambientVolume, setAmbientVolState] = useState(0.7);
  const [planetVolume, setPlanetVolState] = useState(0.8);
  const [activeBodyId, setActiveBodyState] = useState('intro');

  const toggleSound = useCallback(async () => {
    if (!soundOn) {
      try {
        await spaceAudio.start();
        setSoundOn(true);
      } catch {
        setSoundOn(false);
      }
    } else {
      spaceAudio.stop();
      setSoundOn(false);
    }
  }, [soundOn]);

  const setActiveBodyId = useCallback((id) => {
    const next = id || 'overview';
    setActiveBodyState(next);
    spaceAudio.setBody(next);
  }, []);

  const setMasterVolume = useCallback((val) => {
    setMasterVolState(val);
    spaceAudio.setMasterVolume(val);
  }, []);

  const setAmbientVolume = useCallback((val) => {
    setAmbientVolState(val);
    spaceAudio.setAmbientVolume(val);
  }, []);

  const setPlanetVolume = useCallback((val) => {
    setPlanetVolState(val);
    spaceAudio.setPlanetVolume(val);
  }, []);

  return (
    <SpaceAudioContext.Provider
      value={{
        soundOn,
        toggleSound,
        masterVolume,
        setMasterVolume,
        ambientVolume,
        setAmbientVolume,
        planetVolume,
        setPlanetVolume,
        activeBodyId,
        setActiveBodyId,
        activeLabel: spaceAudio.getActiveLabel(),
      }}
    >
      {children}
    </SpaceAudioContext.Provider>
  );
}

export function useSpaceAudio() {
  const ctx = useContext(SpaceAudioContext);
  if (!ctx) {
    return {
      soundOn: false,
      toggleSound: () => {},
      masterVolume: 0.75,
      setMasterVolume: () => {},
      ambientVolume: 0.7,
      setAmbientVolume: () => {},
      planetVolume: 0.8,
      setPlanetVolume: () => {},
      activeBodyId: 'intro',
      setActiveBodyId: () => {},
      activeLabel: 'Deep Space — Cosmic Ambience',
    };
  }
  return ctx;
}
