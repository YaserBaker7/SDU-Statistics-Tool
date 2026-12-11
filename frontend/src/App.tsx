import React, { useEffect, useState } from 'react';
import { apiGet } from './api/client';
import { HomePicker } from './components/HomePicker';
import { Layout, SolverId } from './components/Layout';
import { AnovaSolver } from './solvers/AnovaSolver';
import { BayesSolver } from './solvers/BayesSolver';
import { ContinuousRVSolver } from './solvers/ContinuousRVSolver';
import { DescriptiveSolver } from './solvers/DescriptiveSolver';
import { DiscreteRVSolver } from './solvers/DiscreteRVSolver';
import { LinearComboCLTSolver } from './solvers/LinearComboCLTSolver';
import { MultipleRegressionSolver } from './solvers/MultipleRegressionSolver';
import { OneProportionSolver } from './solvers/OneProportionSolver';
import { OneSampleSolver } from './solvers/OneSampleSolver';
import { ProbabilitySolver } from './solvers/ProbabilitySolver';
import { SimpleRegressionSolver } from './solvers/SimpleRegressionSolver';
import { TwoProportionsSolver } from './solvers/TwoProportionsSolver';
import { TwoSampleSolver } from './solvers/TwoSampleSolver';
import { PrecisionMode } from './utils/format';

export function App() {
  const [active, setActive] = useState<SolverId>('home');
  const [precision, setPrecision] = useState<PrecisionMode>(3);
  const [backendOnline, setBackendOnline] = useState<boolean>(true);

  useEffect(() => {
    const check = () => {
      apiGet('/api/health')
        .then(() => setBackendOnline(true))
        .catch(() => setBackendOnline(false));
    };
    check();
    const id = setInterval(check, 10000);
    return () => clearInterval(id);
  }, []);

  const renderActive = () => {
    switch (active) {
      case 'home':
        return <HomePicker onSelect={setActive} />;
      case 'descriptive':
        return <DescriptiveSolver precision={precision} />;
      case 'probability':
        return <ProbabilitySolver precision={precision} />;
      case 'bayes':
        return <BayesSolver precision={precision} />;
      case 'discrete':
        return <DiscreteRVSolver precision={precision} />;
      case 'continuous':
        return <ContinuousRVSolver precision={precision} />;
      case 'clt':
        return <LinearComboCLTSolver precision={precision} />;
      case 'one-sample':
        return <OneSampleSolver precision={precision} />;
      case 'two-sample':
        return <TwoSampleSolver precision={precision} />;
      case 'anova':
        return <AnovaSolver precision={precision} />;
      case 'simple-reg':
        return <SimpleRegressionSolver precision={precision} />;
      case 'multi-reg':
        return <MultipleRegressionSolver precision={precision} />;
      case 'one-prop':
        return <OneProportionSolver precision={precision} />;
      case 'two-prop':
        return <TwoProportionsSolver precision={precision} />;
    }
  };

  return (
    <Layout
      active={active}
      onSelect={setActive}
      precision={precision}
      onPrecisionChange={setPrecision}
      backendOnline={backendOnline}
    >
      {renderActive()}
    </Layout>
  );
}

export default App;
