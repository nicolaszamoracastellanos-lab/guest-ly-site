import { Overlay } from './ui/Overlay';
import { Stage } from './stage/Stage';

export default function App() {
  return (
    <>
      <Stage />
      <div className="overlay-root">
        <Overlay />
      </div>
    </>
  );
}
