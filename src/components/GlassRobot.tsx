import { useState } from 'react';

interface Robot {
  id: string;
  name: string;
  description: string;
  locked: boolean;
  active: boolean;
}

export default function GlassRobot() {
  const [robots, setRobots] = useState<Robot[]>([
    { id: 'r1', name: 'Alpha', description: 'First robot', locked: false, active: true },
    { id: 'r2', name: 'Beta', description: 'Second robot', locked: true, active: false },
  ]);

  const toggleLock = (id: string) => {
    setRobots(prev => {
      return prev.map(robot =>
        prev.find(r => r.id === id)?.locked ? { ...robot, locked: false } : { ...robot, locked: true }
      );
    });
  };

  const toggleActive = (id: string) => {
    setRobots(prev => {
      return prev.map(robot =>
        prev.find(r => r.id === id)?.active ? { ...robot, active: false } : { ...robot, active: true }
      );
    });
  };

  return (
    <div className="grid grid-cols-2 gap-4 p-4">
      {robots.map(robot => (
        <div key={robot.id} className="border rounded p-4 shadow">
          <h3>{robot.name}</h3>
          <p>{robot.description}</p>
          <p>Locked: {robot.locked ? 'Yes' : 'No'} | Active: {robot.active ? 'Yes' : 'No'}</p>
          <button onClick={() => toggleLock(robot.id)}>Toggle Lock</button>
          <button onClick={() => toggleActive(robot.id)}>Toggle Active</button>
        </div>
      ))}
    </div>
  );
}