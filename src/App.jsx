import { useState } from 'react';
import Landing from './components/Landing';
import Room from './components/Room';
import { FiHexagon } from 'react-icons/fi';

function App() {
  const [currentRoom, setCurrentRoom] = useState(null);

  const handleJoinRoom = (roomId) => {
    setCurrentRoom(roomId);
  };

  const handleLeaveRoom = () => {
    setCurrentRoom(null);
  };

  return (
    <div className="app-container">
      <header>
        <div className="logo">
          <FiHexagon className="logo-icon" />
          <span>NEON<span className="neon-text-cyan">CHAT</span></span>
        </div>
      </header>

      <main style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
        {!currentRoom ? (
          <Landing onJoinRoom={handleJoinRoom} />
        ) : (
          <Room roomId={currentRoom} onLeave={handleLeaveRoom} />
        )}
      </main>
    </div>
  );
}

export default App;
