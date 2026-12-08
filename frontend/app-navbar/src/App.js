import React from 'react';
import './App.css';

function App() {
  return (
    <div className="App">
      <nav className="navbar">
        <ul>
          <li><a href="http://localhost:8000" target="_blank" rel="noopener noreferrer">Django SQL</a></li>
          <li><a href="http://localhost:8001" target="_blank" rel="noopener noreferrer">Django NoSQL</a></li>
          <li><a href="http://localhost:5100" target="_blank" rel="noopener noreferrer">Flask Chat</a></li>
          <li><a href="http://localhost:5000" target="_blank" rel="noopener noreferrer">Detección de Objetos</a></li>
        </ul>
      </nav>

      <h1>Bienvenido a la Interfaz de Menú</h1>
    </div>
  );
}

export default App;
