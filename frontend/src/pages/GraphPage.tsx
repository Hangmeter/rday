import React from 'react';
import GraphVisualization from '../components/GraphVisualization';

const GraphPage: React.FC = () => {
  return (
    <div style={{ height: 'calc(100vh - 200px)' }}>
      <GraphVisualization />
    </div>
  );
};

export default GraphPage;
