import React, { useEffect, useState, useRef } from 'react';
import { Stage, Layer, Line, Rect, Circle } from 'react-konva';
import { io } from 'socket.io-client';
import './App.css';

const socket = io('http://localhost:3001');

function App() {
  const [user, setUser] = useState(null);
  const [users, setUsers] = useState([]);
  const [lines, setLines] = useState([]);
  const [tool, setTool] = useState('pen');
  const [history, setHistory] = useState([]);
  const [remoteCursors, setRemoteCursors] = useState({});
  const isDrawing = useRef(false);
  const boardId = "test-board-123";

  useEffect(() => {
    fetch('http://localhost:3001/api/auth/session', { credentials: 'include' })
      .then(res => res.ok ? res.json() : null)
      .then(data => {
        if (data) {
          setUser(data.user);
          socket.emit('joinRoom', { boardId, user: data.user });
        }
      });

    socket.on('roomUsers', ({ users }) => setUsers(users));
    socket.on('drawUpdate', (obj) => setLines(prev => [...prev, obj]));
    socket.on('objectAdded', (obj) => setLines(prev => [...prev, obj]));
    socket.on('updateAllObjects', (objs) => setLines(objs || []));
    socket.on('cursorUpdate', ({ userId, x, y }) => {
      setRemoteCursors(prev => ({ ...prev, [userId]: { x, y } }));
    });

    return () => { socket.off(); };
  }, []);

  const handleMouseDown = (e) => {
    isDrawing.current = true;
    const pos = e.target.getStage().getPointerPosition();
    const newObj = tool === 'pen' 
      ? { type: 'line', points: [pos.x, pos.y], color: '#38bdf8' }
      : { type: 'rect', x: pos.x, y: pos.y, width: 0, height: 0, fill: '#818cf8' };
    setLines([...lines, newObj]);
    setHistory([]);
  };

  const handleMouseMove = (e) => {
    const stage = e.target.getStage();
    const point = stage.getPointerPosition();
    socket.emit('cursorMove', { boardId, x: point.x, y: point.y });
    if (!isDrawing.current) return;
    let newLines = [...lines];
    let last = newLines[newLines.length - 1];
    if (tool === 'pen') last.points = last.points.concat([point.x, point.y]);
    else { last.width = point.x - last.x; last.height = point.y - last.y; }
    setLines(newLines);
  };

  const handleMouseUp = () => {
    isDrawing.current = false;
    const last = lines[lines.length - 1];
    if (last) socket.emit(last.type === 'rect' ? 'addObject' : 'draw', { boardId, data: last });
  };

  const handleUndo = () => {
    if (lines.length === 0) return;
    setHistory([...history, lines[lines.length - 1]]);
    const newLines = lines.slice(0, -1);
    setLines(newLines);
    socket.emit('syncState', { boardId, objects: newLines });
  };

  const handleRedo = () => {
    if (history.length === 0) return;
    const restored = history[history.length - 1];
    setHistory(history.slice(0, -1));
    const newLines = [...lines, restored];
    setLines(newLines);
    socket.emit('syncState', { boardId, objects: newLines });
  };

  const saveBoard = () => {
    fetch(`http://localhost:3001/api/boards/${boardId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ objects: lines }),
      credentials: 'include'
    }).then(() => alert("Board Progress Saved!"));
  };

  const loadBoard = () => {
    fetch(`http://localhost:3001/api/boards/${boardId}`, { credentials: 'include' })
      .then(res => res.json())
      .then(data => {
        setLines(data.objects || []);
        socket.emit('syncState', { boardId, objects: data.objects });
      });
  };

  window.getCanvasAsJSON = () => JSON.stringify(lines);

  if (!user) return (
    <div className="login-container">
      <div className="login-card">
        <h1>Whiteboard Pro</h1>
        <p>Collaborate in real-time with your team.</p>
        <button className="github-btn" onClick={() => window.location.href = 'http://localhost:3001/api/auth/github'}>
          Login with GitHub
        </button>
      </div>
    </div>
  );

  return (
    <div className="app-container">
      <header className="app-header">
        <div className="logo-section">
          <h2>Whiteboard: <span>{boardId}</span></h2>
        </div>
        <div className="toolbar">
          <button className={tool === 'pen' ? 'active' : ''} onClick={() => setTool('pen')}>Pen</button>
          <button data-testid="tool-rectangle" className={tool === 'rect' ? 'active' : ''} onClick={() => setTool('rect')}>Rectangle</button>
          <div className="divider" />
          <button data-testid="undo-button" onClick={handleUndo}>Undo</button>
          <button data-testid="redo-button" onClick={handleRedo}>Redo</button>
          <div className="divider" />
          <button className="save-btn" onClick={saveBoard}>Save</button>
          <button onClick={loadBoard}>Load</button>
        </div>
        <div className="user-profile">
          <button className="logout-btn" onClick={() => window.location.href = 'http://localhost:3001/api/auth/logout'}>Logout</button>
        </div>
      </header>

      <main className="main-content">
        <aside data-testid="user-list" className="user-sidebar">
          <h3>Collaborators ({users.length})</h3>
          <div className="user-list-items">
            {users.map(u => (
              <div key={u.id} className="user-tag">
                <span className="user-dot"></span> {u.name}
              </div>
            ))}
          </div>
        </aside>

        <section className="canvas-section">
          <Stage 
            width={window.innerWidth - 260} 
            height={window.innerHeight - 100} 
            onMouseDown={handleMouseDown} 
            onMousemove={handleMouseMove} 
            onMouseup={handleMouseUp}
            className="konva-stage"
          >
            <Layer>
              {lines.map((item, i) => (
                item?.type === 'line' 
                  ? <Line key={i} points={item.points} stroke={item.color} strokeWidth={4} tension={0.5} lineCap="round" />
                  : <Rect key={i} x={item.x} y={item.y} width={item.width} height={item.height} fill={item.fill} cornerRadius={4} />
              ))}
              {Object.keys(remoteCursors).map(id => (
                <Circle key={id} x={remoteCursors[id].x} y={remoteCursors[id].y} radius={6} fill="#fbbf24" stroke="white" strokeWidth={2} data-testid="remote-cursor" />
              ))}
            </Layer>
          </Stage>
        </section>
      </main>
    </div>
  );
}

export default App;