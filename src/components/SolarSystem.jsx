import { PLANETS } from '../data/planets';
import Planet from './Planet';
import SpaceBackground from './SpaceBackground';
import Sun from './Sun';

export default function SolarSystem({
  showOrbits = true,
  showLabels = false,
  paused = false,
  orbitSpeedMultiplier = 1,
  onSelectPlanet,
  planetPositionsRef,
  isMobile = false,
  selectedId = null,
}) {
  return (
    <group>
      <SpaceBackground isMobile={isMobile} showAsteroidBelt paused={paused} />
      <Sun onSelect={onSelectPlanet} showLabel={showLabels} isMobile={isMobile} />
      {PLANETS.map((planet) => (
        <Planet
          key={planet.id}
          planet={planet}
          showOrbit={showOrbits}
          showLabel={showLabels}
          paused={paused}
          orbitSpeedMultiplier={orbitSpeedMultiplier}
          onSelect={onSelectPlanet}
          planetPositionsRef={planetPositionsRef}
          isSelected={selectedId === planet.id}
          isMobile={isMobile}
        />
      ))}
    </group>
  );
}
