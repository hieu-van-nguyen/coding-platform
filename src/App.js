import './App.css';
import AuthWrapper from './components/AuthWrapper';
import ProblemList from './components/ProblemList';
import ProblemDetail from './components/ProblemDetail';
import { useState } from 'react';

function App() {
  const [selectedProblem, setSelectedProblem] = useState(null);

  return (
    <div>
      <AuthWrapper>
        {selectedProblem ? (
          <ProblemDetail
            problem={selectedProblem}
            onBack={() => setSelectedProblem(null)}
          />
        ) : (
          <ProblemList onProblemClick={setSelectedProblem} />
        )}
      </AuthWrapper>
    </div>
  );
}

export default App;
