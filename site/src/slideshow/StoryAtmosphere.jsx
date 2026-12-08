import ProceduralBackground from "../visuals/ProceduralBackground.jsx";
export default function StoryAtmosphere({ scene, palette, seed }) {
  return <ProceduralBackground scene={scene} palette={palette} seed={seed} />;
}
